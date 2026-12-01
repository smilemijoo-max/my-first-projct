import { useBlobUrl } from '../lib/hooks';

export const tiltFor = (seed: string, max = 3) => {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return ((Math.abs(h) % 100) / 100) * max * 2 - max;
};

export function Polaroid({ blob, seed, caption, onClick, tape = true }: { blob: Blob; seed: string; caption?: string; onClick?: () => void; tape?: boolean }) {
  const url = useBlobUrl(blob);
  return (
    <figure className="polaroid" style={{ rotate: `${tiltFor(seed)}deg` }} onClick={onClick}>
      {tape && <span className="tape" />}
      <div className="polaroid-img">{url && <img src={url} alt={caption ?? '기록 사진'} loading="lazy" />}</div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function Thumb({ blob, onClick }: { blob: Blob; onClick?: () => void }) {
  const url = useBlobUrl(blob);
  return (
    <button className="thumb" onClick={onClick} type="button">
      {url && <img src={url} alt="" loading="lazy" />}
    </button>
  );
}
