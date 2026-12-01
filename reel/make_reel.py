#!/usr/bin/env python3
"""'말하는 나 + 머리 위 카드' 릴스 합성기.

talking 영상(본인 셀카) 위, 머리 바로 위에 둥근 카드를 띄우고
source 영상의 장면을 말(자막) 흐름에 맞춰 바꿔 보여준다.

  python3 make_reel.py --talk me.mp4 --source source_fixed.mp4 --out reel.mp4 \
      [--srt subs.srt | --script script.txt] [--scenes scenes.json] [--plan-only]

- 자막: --srt(타임코드 자막) 또는 --script(한 줄 = 한 문장, 무음 구간으로 자동 배치).
  둘 다 없으면 자막 없이 장면을 일정 간격으로 순서대로 보여준다.
- 장면 매칭: 문장 속 키워드 -> scenes.json의 keywords. 못 찾으면 다음 순서 장면.
"""
import argparse, json, os, re, subprocess, sys, tempfile
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 1080, 1920, 30
HERE = os.path.dirname(os.path.abspath(__file__))
FONT = "/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc"
FONT_KR_INDEX = 1  # KR face inside the .ttc
SAFE_TOP = 230      # 인스타 상단 UI 영역
FACE_MODEL_URL = ("https://storage.googleapis.com/mediapipe-models/face_detector/"
                  "blaze_face_short_range/float16/1/blaze_face_short_range.tflite")


# ---------------- subtitles ----------------
def parse_srt(path):
    txt = open(path, encoding="utf-8-sig").read()
    out = []
    for blk in re.split(r"\n\s*\n", txt.strip()):
        m = re.search(r"(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)", blk)
        if not m:
            continue
        g = list(map(int, m.groups()))
        s = g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000
        e = g[4] * 3600 + g[5] * 60 + g[6] + g[7] / 1000
        text = " ".join(l for l in blk[m.end():].strip().splitlines())
        out.append({"start": s, "end": e, "text": text})
    return out


def speech_segments(path, dur):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-i", path, "-af",
                        "silencedetect=noise=-32dB:d=0.35", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r)]
    segs, cur = [], 0.0
    for s, e in zip(starts, ends + [dur] * (len(starts) - len(ends))):
        if s - cur > 0.3:
            segs.append([cur, s])
        cur = e
    if dur - cur > 0.3:
        segs.append([cur, dur])
    return segs or [[0, dur]]


def script_to_subs(lines, segs):
    """문장(lines)을 발화 구간(segs) 총 길이에 글자수 비례로 배치."""
    total = sum(e - s for s, e in segs)
    weights = np.array([max(len(l.replace(" ", "")), 1) for l in lines], float)
    bounds = np.concatenate([[0], np.cumsum(weights) / weights.sum() * total])

    def speech_to_time(x):  # 누적 발화시간 -> 실제 시간
        acc = 0
        for s, e in segs:
            if x <= acc + (e - s):
                return s + (x - acc)
            acc += e - s
        return segs[-1][1]
    return [{"start": speech_to_time(bounds[i]), "end": speech_to_time(bounds[i + 1]),
             "text": lines[i]} for i in range(len(lines))]


# ---------------- scene plan ----------------
def plan_scenes(subs, scenes, dur, min_len=1.6):
    """자막 구간마다 장면 하나. 키워드 매칭 우선, 없으면 다음 미사용 장면."""
    plan, used, nxt = [], set(), 0
    if not subs:
        n = max(1, int(dur // 3.0))
        edges = np.linspace(0, dur, n + 1)
        return [{"start": edges[i], "end": edges[i + 1], "scene": scenes[i % len(scenes)], "text": ""}
                for i in range(n)]
    # 너무 짧은 자막은 앞 구간과 합쳐 카드가 정신없이 바뀌지 않게
    merged = []
    for s in subs:
        if merged and s["end"] - merged[-1]["start"] < min_len * 1.0 and s["end"] - s["start"] < min_len:
            merged[-1] = dict(merged[-1], end=s["end"], text=merged[-1]["text"] + " " + s["text"])
        else:
            merged.append(dict(s))
    for i, s in enumerate(merged):
        best, score = None, 0
        for sc in scenes:
            k = sum(1 for kw in sc["keywords"] if kw in s["text"])
            k -= 0.5 if sc["id"] in used else 0
            if k > score:
                best, score = sc, k
        if best is None:
            while scenes[nxt % len(scenes)]["id"] in used and len(used) < len(scenes):
                nxt += 1
            best = scenes[nxt % len(scenes)]
            nxt += 1
        used.add(best["id"])
        start = 0 if i == 0 else s["start"]
        end = merged[i + 1]["start"] if i + 1 < len(merged) else dur
        plan.append({"start": start, "end": end, "scene": best, "text": s["text"]})
    return plan


# ---------------- face tracking ----------------
def get_face_detector(model_dir):
    try:
        return _mediapipe_detector(model_dir)
    except Exception as e:  # mediapipe 미설치/라이브러리 없음 -> OpenCV Haar 로 대체
        print("mediapipe 사용 불가, OpenCV 얼굴 검출로 대체:", e)
        casc = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")

        def detect(bgr):
            g = cv2.cvtColor(cv2.resize(bgr, None, fx=0.5, fy=0.5), cv2.COLOR_BGR2GRAY)
            r = casc.detectMultiScale(g, 1.1, 5, minSize=(40, 40))
            if not len(r):
                return None
            x, y, w, h = max(r, key=lambda b: b[2])
            return x * 2, y * 2, w * 2, h * 2
        return detect


def _mediapipe_detector(model_dir):
    import mediapipe as mp
    from mediapipe.tasks import python as mpt
    from mediapipe.tasks.python import vision
    path = os.path.join(model_dir, "blaze_face_short_range.tflite")
    if not os.path.exists(path):
        os.makedirs(model_dir, exist_ok=True)
        subprocess.run(["curl", "-sfL", "-o", path, FACE_MODEL_URL], check=True)
    det = vision.FaceDetector.create_from_options(vision.FaceDetectorOptions(
        base_options=mpt.BaseOptions(model_asset_path=path), min_detection_confidence=0.4))

    def detect(bgr):
        img = mp.Image(image_format=mp.ImageFormat.SRGB, data=cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB))
        r = det.detect(img).detections
        if not r:
            return None
        b = max(r, key=lambda d: d.bounding_box.width).bounding_box
        return b.origin_x, b.origin_y, b.width, b.height
    return detect


def track_heads(talk_path, detect, n):
    """프레임별 (cx, head_top, face_w). 미검출은 보간, 이후 부드럽게."""
    cap = cv2.VideoCapture(talk_path)
    raw, d = [], None
    for i in range(n):
        ok, f = cap.read()
        if not ok:
            break
        if i % 2 == 0 or d is None:  # 2프레임마다 검출 (속도)
            d = detect(f)
        if d is None:
            raw.append(None)
        else:
            x, y, w, h = d
            raw.append((x + w / 2, y - 0.45 * h, w))  # 박스 위 머리카락 여유
    cap.release()
    arr = np.array([r if r else (np.nan,) * 3 for r in raw], float)
    if np.isnan(arr[:, 0]).all():
        sys.exit("얼굴을 찾지 못했어요. 정면 얼굴이 잘 보이는 영상으로 다시 시도해주세요.")
    for c in range(3):
        col = arr[:, c]; ok = ~np.isnan(col)
        arr[:, c] = np.interp(np.arange(len(col)), np.where(ok)[0], col[ok])
    # 양방향 EMA (지연 없는 스무딩)
    def ema(x, a):
        y = x.copy()
        for i in range(1, len(y)):
            y[i] = a * x[i] + (1 - a) * y[i - 1]
        for i in range(len(y) - 2, -1, -1):
            y[i] = a * y[i] + (1 - a) * y[i + 1]
        return y
    for c in range(3):
        arr[:, c] = ema(arr[:, c], 0.12)
    return arr


# ---------------- drawing helpers ----------------
def rounded_mask(w, h, r, ss=4):
    m = Image.new("L", (w * ss, h * ss), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, w * ss - 1, h * ss - 1], r * ss, fill=255)
    return np.asarray(m.resize((w, h), Image.LANCZOS), np.float32) / 255


def build_card_assets(cw, ch, radius, border):
    ow, oh = cw + 2 * border, ch + 2 * border
    outer = rounded_mask(ow, oh, radius + border)
    inner = np.zeros_like(outer)
    inner[border:border + ch, border:border + cw] = rounded_mask(cw, ch, radius)
    pad = 40
    sh = np.zeros((oh + 2 * pad, ow + 2 * pad), np.float32)
    sh[pad + 14:pad + 14 + oh, pad:pad + ow] = outer
    sh = cv2.GaussianBlur(sh, (0, 0), 18) * 0.45
    return outer, inner, sh, pad


def cover_crop(img, w, h):
    ih, iw = img.shape[:2]
    s = max(w / iw, h / ih)
    r = cv2.resize(img, (int(np.ceil(iw * s)), int(np.ceil(ih * s))), interpolation=cv2.INTER_AREA)
    y0, x0 = (r.shape[0] - h) // 2, (r.shape[1] - w) // 2
    return r[y0:y0 + h, x0:x0 + w]


def blend(dst, src, alpha, x, y):
    """alpha(HxW float) 로 src(HxWx3) 를 dst 의 (x,y)에 합성, 화면 밖은 잘라냄."""
    h, w = alpha.shape
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, dst.shape[1]), min(y + h, dst.shape[0])
    if x1 <= x0 or y1 <= y0:
        return
    a = alpha[y0 - y:y1 - y, x0 - x:x1 - x, None]
    s = src if np.isscalar(src) else src[y0 - y:y1 - y, x0 - x:x1 - x]
    roi = dst[y0:y1, x0:x1].astype(np.float32)
    dst[y0:y1, x0:x1] = (roi * (1 - a) + np.float32(s) * a).astype(np.uint8)


class SubRenderer:
    def __init__(self, size=62):
        self.font = ImageFont.truetype(FONT, size, index=FONT_KR_INDEX)
        self.cache = {}

    def wrap(self, text, maxw):
        lines, cur = [], ""
        for word in text.split():
            t = (cur + " " + word).strip()
            if self.font.getlength(t) > maxw and cur:
                lines.append(cur); cur = word
            else:
                cur = t
        return lines + ([cur] if cur else [])

    def render(self, text):
        if text not in self.cache:
            lines = self.wrap(text, W * 0.82)
            lh = int(self.font.size * 1.3)
            img = Image.new("RGBA", (W, lh * len(lines) + 30), (0, 0, 0, 0))
            d = ImageDraw.Draw(img)
            for i, l in enumerate(lines):
                d.text((W / 2, 15 + i * lh), l, font=self.font, fill="white", anchor="ma",
                       stroke_width=7, stroke_fill="black")
            a = np.asarray(img, np.float32)
            self.cache[text] = (a[:, :, 2::-1].copy(), a[:, :, 3] / 255)
        return self.cache[text]


def ease_out_back(t, s=1.7):
    t -= 1
    return t * t * ((s + 1) * t + s) + 1


# ---------------- main ----------------
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--talk", required=True)
    ap.add_argument("--source", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--scenes", default=os.path.join(HERE, "scenes.json"))
    ap.add_argument("--srt"); ap.add_argument("--script")
    ap.add_argument("--card-aspect", type=float, default=0.8, help="가로/세로, 기본 4:5")
    ap.add_argument("--card-scale", type=float, default=2.6, help="얼굴폭 대비 카드폭")
    ap.add_argument("--no-subs", action="store_true")
    ap.add_argument("--sequence", help="장면 순서 고정 (예: 1,3,4,8). 자막 i번째에 i번째 장면")
    ap.add_argument("--plan-only", action="store_true")
    ap.add_argument("--model-dir", default=os.path.join(HERE, ".models"))
    a = ap.parse_args()

    tmp = tempfile.mkdtemp()
    talk = os.path.join(tmp, "talk.mp4")
    # 1080x1920 / 30fps CFR 로 정규화 (세로 회전 메타데이터는 ffmpeg 가 자동 적용)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", a.talk, "-vf",
                    f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},fps={FPS}",
                    "-c:v", "libx264", "-crf", "14", "-preset", "fast", "-c:a", "aac", "-b:a", "192k",
                    talk], check=True)
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                         "-of", "csv=p=0", talk]).decode())
    n = int(dur * FPS)
    scenes = json.load(open(a.scenes, encoding="utf-8"))

    subs = []
    if a.srt:
        subs = parse_srt(a.srt)
    elif a.script:
        lines = [l.strip() for l in open(a.script, encoding="utf-8") if l.strip()]
        subs = script_to_subs(lines, speech_segments(talk, dur))
    plan = plan_scenes(subs, scenes, dur)
    if a.sequence:
        byid = {sc["id"]: sc for sc in scenes}
        seq = [byid[int(x)] for x in a.sequence.split(",")]
        for i, p in enumerate(plan):
            p["scene"] = seq[i % len(seq)]
    print("\n장면 매칭표")
    for p in plan:
        print(f"  {p['start']:6.2f}-{p['end']:6.2f}s  #{p['scene']['id']:<2} {p['scene']['desc'][:24]:<24}  | {p['text']}")
    if a.plan_only:
        return

    print("\n얼굴 추적 중...")
    heads = track_heads(talk, get_face_detector(a.model_dir), n)
    n = len(heads)
    face_w = float(np.median(heads[:, 2]))
    head_top = float(np.median(heads[:, 1]))
    gap = 26
    cw = int(min(W * 0.62, face_w * a.card_scale))
    ch = int(cw / a.card_aspect)
    avail = head_top - gap - SAFE_TOP
    if ch > avail:  # 머리 위 공간에 맞게 축소
        ch = int(max(avail, 380)); cw = int(ch * a.card_aspect)
    radius, border = int(cw * 0.07), 8
    outer, inner, shadow, spad = build_card_assets(cw, ch, radius, border)
    print(f"카드 {cw}x{ch}px, 얼굴폭 {face_w:.0f}px, 머리 위 여유 {avail:.0f}px")

    src = cv2.VideoCapture(a.source)
    sfps = src.get(cv2.CAP_PROP_FPS) or 30
    subr = SubRenderer()
    sub_at = lambda t: next((s["text"] for s in subs if s["start"] <= t < s["end"]), "")

    enc = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24",
                            "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-i", talk,
                            "-map", "0:v", "-map", "1:a?", "-c:v", "libx264", "-crf", "18",
                            "-preset", "medium", "-pix_fmt", "yuv420p", "-c:a", "copy",
                            "-shortest", "-movflags", "+faststart", a.out], stdin=subprocess.PIPE)
    cap = cv2.VideoCapture(talk)
    pi, seg_frame, src_pos, card_img = -1, 0, None, None
    for i in range(n):
        ok, frame = cap.read()
        if not ok:
            break
        t = i / FPS
        k = max(j for j, p in enumerate(plan) if p["start"] <= t + 1e-6) if plan else 0
        sc = plan[k]["scene"]
        if k != pi:  # 장면 전환 -> 소스 탐색
            pi, seg_frame = k, 0
            s0 = sc["start"] + min(0.3, (sc["end"] - sc["start"]) * 0.1)
            src.set(cv2.CAP_PROP_POS_FRAMES, int(s0 * sfps)); src_pos = s0
        ok2, sf = src.read(); src_pos += 1 / sfps
        if not ok2 or src_pos >= sc["end"] - 0.05:  # 장면 끝 -> 처음으로 루프
            src.set(cv2.CAP_PROP_POS_FRAMES, int((sc["start"] + 0.3) * sfps)); src_pos = sc["start"] + 0.3
            ok2, sf = src.read()
        if ok2:
            card_img = cover_crop(sf, cw, ch)

        cx, top, _ = heads[i]
        x = int(np.clip(cx - (cw + 2 * border) / 2, 24, W - cw - 2 * border - 24))
        y = int(max(top - gap - ch - 2 * border, SAFE_TOP - 60))

        # 등장 애니메이션 (팝)
        p = min(seg_frame / 7, 1.0); seg_frame += 1
        s = 0.86 + 0.14 * ease_out_back(p) if p < 1 else 1.0
        fade = min(1.0, p * 1.6)

        ow, oh = cw + 2 * border, ch + 2 * border
        card = np.full((oh, ow, 3), 255, np.uint8)
        card = (card * (1 - inner[:, :, None]) + np.pad(card_img, ((border, border), (border, border), (0, 0)))
                * inner[:, :, None]).astype(np.uint8)
        alpha_o, shad = outer, shadow
        if s != 1.0:
            sw, shh = max(int(ow * s), 2), max(int(oh * s), 2)
            card = cv2.resize(card, (sw, shh), interpolation=cv2.INTER_AREA)
            alpha_o = cv2.resize(outer, (sw, shh))
            shad = cv2.resize(shadow, (int(shadow.shape[1] * s), int(shadow.shape[0] * s)))
            x += (ow - sw) // 2; y += (oh - shh)  # 아래(머리 쪽) 기준으로 커짐
        blend(frame, 0, shad * fade, x - int(spad * s), y - int(spad * s))
        blend(frame, card, alpha_o * fade, x, y)

        if subs and not a.no_subs:
            txt = sub_at(t)
            if txt:
                rgb, al = subr.render(txt)
                blend(frame, rgb, al, 0, int(H * 0.70))
        enc.stdin.write(frame.tobytes())
        if i % 150 == 0:
            print(f"  {i}/{n} frames", flush=True)
    enc.stdin.close(); enc.wait()
    print("완료:", a.out)


if __name__ == "__main__":
    main()
