import { useBlobUrl } from '../lib/hooks';

/**
 * 사진 액자. full이면 사진을 자르지 않고 원래 비율 그대로 보여준다(상세 화면).
 * 아니면 4:5로 자르되 얼굴이 많은 위쪽을 중심으로 맞춘다(카드).
 */
export function Polaroid({ blob, caption, onClick, full = false }: { blob: Blob; caption?: string; onClick?: () => void; full?: boolean }) {
  const url = useBlobUrl(blob);
  return (
    <figure className={`polaroid${full ? ' full' : ''}`} onClick={onClick}>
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
