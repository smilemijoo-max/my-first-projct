import { Link } from 'react-router-dom';
import type { Child, Entry } from '../db/schema';
import { typeMeta } from '../db/schema';
import { formatDate } from '../lib/date';
import { Polaroid, tiltFor } from './Polaroid';

export function detailLine(e: Entry): string | undefined {
  const d = e.data;
  if (e.type === 'sport' && d?.sport) {
    const v = d.sport.value !== undefined ? ` · ${d.sport.value}${d.sport.unit ?? ''}` : '';
    return `${d.sport.sport}${d.sport.event ? ` ${d.sport.event}` : ''}${v}`;
  }
  if (e.type === 'academic' && d?.academic) {
    return [d.academic.kind, d.academic.term, d.academic.subject, d.academic.score].filter(Boolean).join(' · ');
  }
  if (e.type === 'strength' && d?.strength) return `#${d.strength.category}`;
  if (e.type === 'artwork' && d?.artwork) return d.artwork.kind;
  return undefined;
}

export function ChildBadges({ ids, kids }: { ids: string[]; kids: Child[] }) {
  return (
    <span className="badges">
      {ids.map((id) => {
        const c = kids.find((k) => k.id === id);
        if (!c) return null;
        return (
          <span key={id} className="badge" style={{ background: c.color }}>
            {c.name}
          </span>
        );
      })}
    </span>
  );
}

export function EntryCard({ entry, kids, showDate = true }: { entry: Entry; kids: Child[]; showDate?: boolean }) {
  const m = typeMeta(entry.type);
  const line = detailLine(entry);
  const isQuote = entry.type === 'quote';
  return (
    <Link to={`/entry/${entry.id}`} className="entry-card card" style={{ rotate: `${tiltFor(entry.id, 0.8)}deg` }}>
      <div className="entry-top">
        <span className="type-pill" style={{ background: m.color }}>
          {m.emoji} {m.short}
        </span>
        <ChildBadges ids={entry.childIds} kids={kids} />
        {showDate && <span className="entry-date muted">{formatDate(entry.date, false)}</span>}
      </div>
      {isQuote ? (
        <blockquote className="quote-bubble">“{entry.body}”</blockquote>
      ) : (
        <>
          {entry.title && <h3 className="entry-title">{entry.title}</h3>}
          {line && <div className="entry-line">{line}</div>}
          {entry.body && <p className="entry-body">{entry.body}</p>}
        </>
      )}
      {isQuote && entry.data?.quote?.context && <div className="muted entry-ctx">— {entry.data.quote.context}</div>}
      {entry.photos.length > 0 && (
        <div className="entry-photos">
          {entry.photos.slice(0, 3).map((p, i) => (
            <Polaroid key={i} blob={p} seed={entry.id + i} tape={i === 0} />
          ))}
          {entry.photos.length > 3 && <span className="more">+{entry.photos.length - 3}</span>}
        </div>
      )}
    </Link>
  );
}
