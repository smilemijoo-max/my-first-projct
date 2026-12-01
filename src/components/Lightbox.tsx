import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { useBlobUrl } from '../lib/hooks';

export function Lightbox({ photos, index, onClose, caption }: { photos: Blob[]; index: number | null; onClose: () => void; caption?: string }) {
  const [i, setI] = useState(index ?? 0);
  useEffect(() => {
    setI(index ?? 0);
  }, [index]);
  const url = useBlobUrl(index === null ? undefined : photos[i]);
  useEffect(() => {
    if (index === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setI((v) => Math.min(photos.length - 1, v + 1));
      if (e.key === 'ArrowLeft') setI((v) => Math.max(0, v - 1));
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [index, photos.length, onClose]);

  return (
    <AnimatePresence>
      {index !== null && (
        <motion.div className="lightbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <motion.div
            className="lightbox-frame"
            initial={{ scale: 0.85, rotate: -4 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0.85, rotate: 4 }}
            onClick={(e) => e.stopPropagation()}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) setI((v) => Math.min(photos.length - 1, v + 1));
              if (info.offset.x > 60) setI((v) => Math.max(0, v - 1));
            }}
          >
            {url && <img src={url} alt={caption ?? ''} draggable={false} />}
            <div className="lightbox-bar">
              <span>{caption}</span>
              {photos.length > 1 && <span>{i + 1} / {photos.length}</span>}
            </div>
          </motion.div>
          <button className="lightbox-close btn small" onClick={onClose}>닫기 ✕</button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
