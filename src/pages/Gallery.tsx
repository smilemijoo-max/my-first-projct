import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useChildren, useEntries } from '../lib/hooks';
import { useChildFilter } from '../lib/filter';
import { ChildChips } from '../components/ChildChips';
import { Thumb } from '../components/Polaroid';
import { Lightbox } from '../components/Lightbox';
import { EmptyState } from '../components/EmptyState';
import { formatDate, formatMonth, monthKey } from '../lib/date';

type Kind = 'all' | 'photo' | 'artwork';

export default function Gallery() {
  useChildren();
  const entries = useEntries();
  const { child } = useChildFilter();
  const [kind, setKind] = useState<Kind>('all');
  const [open, setOpen] = useState<number | null>(null);

  const items = useMemo(
    () =>
      (entries ?? [])
        .filter((e) => (child === 'all' || e.childIds.includes(child)) && e.photos.length > 0)
        .filter((e) => kind === 'all' || (kind === 'artwork' ? e.type === 'artwork' : e.type !== 'artwork'))
        .flatMap((e) => e.photos.map((blob, i) => ({ blob, entry: e, key: `${e.id}-${i}` }))),
    [entries, child, kind],
  );

  const byMonth = useMemo(() => {
    const m = new Map<string, { idx: number; item: (typeof items)[number] }[]>();
    items.forEach((item, idx) => {
      const k = monthKey(item.entry.date);
      m.set(k, [...(m.get(k) ?? []), { idx, item }]);
    });
    return [...m];
  }, [items]);

  const current = open !== null ? items[open] : undefined;

  return (
    <div>
      <header className="page-head">
        <h1>보관함</h1>
        <span className="muted">사진 {items.length}장</span>
      </header>
      <ChildChips />
      <div className="chips">
        {([['all', '전체'], ['photo', '📸 사진'], ['artwork', '🎨 작품·일기']] as const).map(([k, l]) => (
          <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{l}</button>
        ))}
      </div>
      {entries !== undefined && items.length === 0 && (
        <div style={{ marginTop: 20 }}>
          <EmptyState text="사진이 있는 기록이 아직 없어요." cta="사진 올리기" to="/new?type=photo" />
        </div>
      )}
      {byMonth.map(([mk, list]) => (
        <section key={mk} className="section">
          <h2 className="section-title" style={{ fontSize: 19 }}>{formatMonth(mk)}</h2>
          <div className="gallery-grid">
            {list.map(({ idx, item }) => (
              <Thumb key={item.key} blob={item.blob} onClick={() => setOpen(idx)} />
            ))}
          </div>
        </section>
      ))}
      <Lightbox
        photos={items.map((i) => i.blob)}
        index={open}
        onClose={() => setOpen(null)}
        caption={current ? `${current.entry.title || formatDate(current.entry.date, false)}` : undefined}
      />
      {current && (
        <Link to={`/entry/${current.entry.id}`} className="btn small lightbox-link" onClick={() => setOpen(null)}>기록 보기 →</Link>
      )}
    </div>
  );
}
