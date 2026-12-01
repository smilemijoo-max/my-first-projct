import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, deleteEntry } from '../db/db';
import { typeMeta } from '../db/schema';
import { useChildren } from '../lib/hooks';
import { formatDate } from '../lib/date';
import { ChildBadges, detailLine } from '../components/EntryCard';
import { Polaroid } from '../components/Polaroid';
import { Lightbox } from '../components/Lightbox';
import { Star } from '../components/Doodles';

export default function EntryDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const nav = useNavigate();
  const kids = useChildren();
  const entry = useLiveQuery(() => db.entries.get(id ?? ''), [id], null);
  const [open, setOpen] = useState<number | null>(null);
  const [askDel, setAskDel] = useState(false);

  if (entry === null) return null;
  if (!entry)
    return (
      <div className="card empty" style={{ marginTop: 24 }}>
        <p>기록을 찾을 수 없어요.</p>
        <Link to="/timeline" className="btn">타임라인으로</Link>
      </div>
    );

  const m = typeMeta(entry.type);
  const line = detailLine(entry);

  return (
    <div className="narrow">
      <header className="page-head">
        <button className="btn small ghost" onClick={() => (window.history.length > 1 ? nav(-1) : nav('/timeline'))}>← 뒤로</button>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to={`/new?edit=${entry.id}`} className="btn small">고치기</Link>
          <button className="btn small danger" onClick={() => setAskDel(true)}>
            지우기
          </button>
        </div>
      </header>

      {askDel && (
        <div className="card confirm-box" role="alertdialog" aria-label="기록 지우기 확인">
          <p>이 기록을 지울까요? 지우면 되돌릴 수 없어요.</p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn small primary"
              onClick={async () => {
                await deleteEntry(entry.id);
                nav('/timeline', { replace: true });
              }}
            >
              네, 지울게요
            </button>
            <button className="btn small" onClick={() => setAskDel(false)}>그대로 두기</button>
          </div>
        </div>
      )}

      {params.get('saved') && (
        <motion.div className="saved-toast" initial={{ scale: 0.6, opacity: 0, rotate: -6 }} animate={{ scale: 1, opacity: 1, rotate: -2 }}>
          <Star size={26} /> 소중한 순간을 저장했어요!
        </motion.div>
      )}

      <article className="card detail" style={{ borderTop: `10px solid ${m.color}` }}>
        <div className="entry-top">
          <span className="type-pill" style={{ background: m.color }}>{m.emoji} {m.label}</span>
          <ChildBadges ids={entry.childIds} kids={kids} />
        </div>
        <p className="muted" style={{ margin: '0 0 8px' }}>{formatDate(entry.date)}</p>
        {entry.type === 'quote' ? (
          <blockquote className="quote-bubble" style={{ fontSize: 26 }}>“{entry.body}”</blockquote>
        ) : (
          <>
            {entry.title && <h2 style={{ fontSize: 28 }}>{entry.title}</h2>}
            {line && <div className="entry-line" style={{ fontSize: 19 }}>{line}</div>}
            {entry.body && <p style={{ whiteSpace: 'pre-wrap', fontSize: 17 }}>{entry.body}</p>}
          </>
        )}
        {entry.data?.quote?.context && <p className="muted">— {entry.data.quote.context}</p>}
        {entry.tags.length > 0 && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
            {entry.tags.map((t) => <span key={t} className="tag">#{t}</span>)}
          </div>
        )}
      </article>

      {entry.photos.length > 0 && (
        <div className="detail-photos">
          {entry.photos.map((p, i) => (
            <Polaroid key={i} blob={p} seed={entry.id + i} onClick={() => setOpen(i)} caption={i === 0 ? entry.title : undefined} />
          ))}
        </div>
      )}
      <Lightbox photos={entry.photos} index={open} onClose={() => setOpen(null)} caption={entry.title} />
    </div>
  );
}
