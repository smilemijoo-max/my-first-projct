import { useRef, useState } from 'react';
import { resizeImage } from '../db/image';
import { useBlobUrl } from '../lib/hooks';

function PickedThumb({ blob, onRemove }: { blob: Blob; onRemove: () => void }) {
  const url = useBlobUrl(blob);
  return (
    <div className="picked">
      {url && <img src={url} alt="" />}
      <button type="button" onClick={onRemove} aria-label="사진 빼기">✕</button>
    </div>
  );
}

export function PhotoPicker({ photos, onChange }: { photos: Blob[]; onChange: (p: Blob[]) => void }) {
  const camRef = useRef<HTMLInputElement>(null);
  const albumRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const resized = await Promise.all(Array.from(files).map((f) => resizeImage(f)));
    onChange([...photos, ...resized]);
    setBusy(false);
  };

  return (
    <div className="field">
      <span className="label">사진</span>
      <div className="picker-row">
        {photos.map((p, i) => (
          <PickedThumb key={i} blob={p} onRemove={() => onChange(photos.filter((_, j) => j !== i))} />
        ))}
        <button type="button" className="picker-add" onClick={() => camRef.current?.click()}>
          📷<span>카메라</span>
        </button>
        <button type="button" className="picker-add" onClick={() => albumRef.current?.click()}>
          🖼️<span>앨범</span>
        </button>
      </div>
      {busy && <span className="muted">사진 정리하는 중…</span>}
      <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
      <input ref={albumRef} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
    </div>
  );
}
