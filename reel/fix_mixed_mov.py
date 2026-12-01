#!/usr/bin/env python3
"""Repair an iPhone-edited MOV whose single video track mixes AVC and HEVC
sample descriptions (ffmpeg only decodes the first one).

Splits samples by sample description, decodes each run separately, then
rebuilds the presentation timeline from the edit list at a constant frame
rate, writing a clean 720x1280 (default) H.264 MP4 (video only: the source audio is not used in the reel).

usage: fix_mixed_mov.py input.mov output.mp4 [--fps 30] [--w 720 --h 1280]
"""
import argparse, os, struct, subprocess, tempfile, bisect
import numpy as np
import cv2


# ---------- minimal ISO-BMFF parser ----------
def boxes(buf, start, end):
    p = start
    while p + 8 <= end:
        size, typ = struct.unpack(">I4s", buf[p:p + 8])
        hdr = 8
        if size == 1:
            size = struct.unpack(">Q", buf[p + 8:p + 16])[0]; hdr = 16
        elif size == 0:
            size = end - p
        yield typ.decode("latin1"), p + hdr, p + size
        p += size


def find(buf, start, end, path):
    for typ, s, e in boxes(buf, start, end):
        if typ == path[0]:
            return (s, e) if len(path) == 1 else find(buf, s, e, path[1:])
    return None


def parse_video_track(buf):
    moov = find(buf, 0, len(buf), ["moov"])
    mvhd = find(buf, *moov, ["mvhd"])
    v = buf[mvhd[0]]
    movie_ts = struct.unpack(">I", buf[mvhd[0] + (20 if v == 1 else 12):][:4])[0]
    for typ, s, e in boxes(buf, *moov):
        if typ != "trak":
            continue
        hdlr = find(buf, s, e, ["mdia", "hdlr"])
        if buf[hdlr[0] + 8:hdlr[0] + 12] != b"vide":
            continue
        mdhd = find(buf, s, e, ["mdia", "mdhd"])
        v = buf[mdhd[0]]
        media_ts = struct.unpack(">I", buf[mdhd[0] + (20 if v == 1 else 12):][:4])[0]
        stbl = find(buf, s, e, ["mdia", "minf", "stbl"])
        elst = find(buf, s, e, ["edts", "elst"])
        return movie_ts, media_ts, stbl, elst
    raise SystemExit("no video track")


def parse_stsd(buf, s, e):
    """Return list of (codec, annexb_param_sets_bytes)."""
    n = struct.unpack(">I", buf[s + 4:s + 8])[0]
    out = []
    for typ, es, ee in boxes(buf, s + 8, e):
        # visual sample entry: 78 bytes before child boxes
        cfg = None
        for ct, cs, ce in boxes(buf, es + 78, ee):
            if ct in ("avcC", "hvcC"):
                cfg = (ct, buf[cs:ce])
        ps = b""
        if cfg[0] == "avcC":
            d = cfg[1]; p = 5
            nsps = d[p] & 0x1F; p += 1
            for _ in range(nsps):
                l = struct.unpack(">H", d[p:p + 2])[0]; ps += b"\0\0\0\1" + d[p + 2:p + 2 + l]; p += 2 + l
            npps = d[p]; p += 1
            for _ in range(npps):
                l = struct.unpack(">H", d[p:p + 2])[0]; ps += b"\0\0\0\1" + d[p + 2:p + 2 + l]; p += 2 + l
            out.append(("h264", ps))
        else:
            d = cfg[1]; p = 22
            narr = d[p]; p += 1
            for _ in range(narr):
                p += 1
                cnt = struct.unpack(">H", d[p:p + 2])[0]; p += 2
                for _ in range(cnt):
                    l = struct.unpack(">H", d[p:p + 2])[0]; ps += b"\0\0\0\1" + d[p + 2:p + 2 + l]; p += 2 + l
            out.append(("hevc", ps))
    assert len(out) == n
    return out


def u32s(buf, s, n, stride=1, off=0):
    a = np.frombuffer(buf, ">u4", count=n * stride, offset=s)
    return a.reshape(n, stride)


def sample_table(buf, stbl):
    t = {typ: (s, e) for typ, s, e in boxes(buf, *stbl)}
    descs = parse_stsd(buf, *t["stsd"])
    s, _ = t["stsz"]
    fixed, n = struct.unpack(">II", buf[s + 4:s + 12])
    sizes = np.full(n, fixed) if fixed else u32s(buf, s + 12, n)[:, 0].astype(np.int64)
    s, _ = t["stts"]; cnt = struct.unpack(">I", buf[s + 4:s + 8])[0]
    st = u32s(buf, s + 8, cnt, 2).astype(np.int64)
    deltas = np.repeat(st[:, 1], st[:, 0])
    dts = np.concatenate([[0], np.cumsum(deltas)[:-1]])
    cts = dts.copy()
    if "ctts" in t:
        s, _ = t["ctts"]; ver = buf[s]; cnt = struct.unpack(">I", buf[s + 4:s + 8])[0]
        raw = np.frombuffer(buf, ">i4" if ver else ">u4", count=cnt * 2, offset=s + 8).reshape(cnt, 2)
        cts = dts + np.repeat(raw[:, 1].astype(np.int64), raw[:, 0].astype(np.int64))
    if "stco" in t:
        s, _ = t["stco"]; cnt = struct.unpack(">I", buf[s + 4:s + 8])[0]
        chunk_off = u32s(buf, s + 8, cnt)[:, 0].astype(np.int64)
    else:
        s, _ = t["co64"]; cnt = struct.unpack(">I", buf[s + 4:s + 8])[0]
        chunk_off = np.frombuffer(buf, ">u8", count=cnt, offset=s + 8).astype(np.int64)
    s, _ = t["stsc"]; cnt = struct.unpack(">I", buf[s + 4:s + 8])[0]
    stsc = u32s(buf, s + 8, cnt, 3).astype(np.int64)
    offs = np.zeros(n, np.int64); desc = np.zeros(n, np.int64)
    si = 0
    for ci in range(len(chunk_off)):
        k = np.searchsorted(stsc[:, 0], ci + 1, side="right") - 1
        spc, di = stsc[k, 1], stsc[k, 2]
        o = chunk_off[ci]
        for _ in range(spc):
            offs[si] = o; desc[si] = di - 1; o += sizes[si]; si += 1
    return descs, offs, sizes, cts, desc


def parse_elst(buf, elst):
    s, _ = elst
    ver = buf[s]; n = struct.unpack(">I", buf[s + 4:s + 8])[0]
    out, p = [], s + 8
    for _ in range(n):
        if ver:
            dur, mt = struct.unpack(">Qq", buf[p:p + 16]); p += 16
        else:
            dur, mt = struct.unpack(">Ii", buf[p:p + 8]); p += 8
        p += 4  # media rate
        out.append((dur, mt))
    return out


def to_annexb(sample):
    out, p = bytearray(), 0
    while p + 4 <= len(sample):
        l = struct.unpack(">I", sample[p:p + 4])[0]
        out += b"\0\0\0\1" + sample[p + 4:p + 4 + l]; p += 4 + l
    return bytes(out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("inp"); ap.add_argument("out")
    ap.add_argument("--fps", type=float, default=30)
    ap.add_argument("--w", type=int, default=720); ap.add_argument("--h", type=int, default=1280)
    a = ap.parse_args()
    buf = open(a.inp, "rb").read()
    movie_ts, media_ts, stbl, elst = parse_video_track(buf)
    descs, offs, sizes, cts, desc = sample_table(buf, stbl)
    edits = parse_elst(buf, elst) if elst else [(int(cts.max()), 0)]

    # decode each sample description as its own elementary stream
    W, H = a.w, a.h
    frames_t, frames = [], []   # media time -> frame (W x H BGR, uint8)
    tmp = tempfile.mkdtemp()
    for di, (codec, ps) in enumerate(descs):
        idx = np.where(desc == di)[0]
        if not len(idx):
            continue
        path = os.path.join(tmp, f"d{di}.{codec}")
        with open(path, "wb") as f:
            f.write(ps)
            for i in idx:
                f.write(to_annexb(buf[offs[i]:offs[i] + sizes[i]]))
        fdir = os.path.join(tmp, f"d{di}"); os.makedirs(fdir)
        subprocess.run(
            ["ffmpeg", "-v", "error", "-f", codec, "-i", path, "-fps_mode", "passthrough",
             "-vf", f"scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2",
             "-q:v", "2", os.path.join(fdir, "%06d.jpg")], check=False)
        files = sorted(os.listdir(fdir)); nf = len(files)
        times = np.sort(cts[idx])
        print(f"desc {di} {codec}: {len(idx)} samples -> {nf} decoded frames")
        # decoder emits in presentation order; align to sorted cts
        if nf < len(times):
            times = times[len(times) - nf:]
        for k in range(nf):
            frames_t.append(int(times[k])); frames.append(os.path.join(fdir, files[k]))
    order = np.argsort(frames_t)
    frames_t = [frames_t[i] for i in order]; frames = [frames[i] for i in order]

    total = sum(d for d, _ in edits) / movie_ts
    nout = int(round(total * a.fps))
    enc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}",
         "-r", str(a.fps), "-i", "-", "-c:v", "libx264",
         "-crf", "17", "-preset", "medium", "-pix_fmt", "yuv420p", "-movflags", "+faststart", a.out], stdin=subprocess.PIPE)
    starts = np.concatenate([[0], np.cumsum([d for d, _ in edits])]) / movie_ts
    last_path, last = None, None
    for n in range(nout):
        t = n / a.fps
        e = min(np.searchsorted(starts, t, side="right") - 1, len(edits) - 1)
        mt = edits[e][1]
        if mt < 0:  # empty edit
            enc.stdin.write(np.zeros((H, W, 3), np.uint8).tobytes()); continue
        m = mt + (t - starts[e]) * media_ts
        j = max(bisect.bisect_right(frames_t, m) - 1, 0)
        if frames[j] != last_path:
            last_path, last = frames[j], cv2.imread(frames[j]).tobytes()
        enc.stdin.write(last)
    enc.stdin.close(); enc.wait()
    print("wrote", a.out, f"{total:.2f}s")


if __name__ == "__main__":
    main()
