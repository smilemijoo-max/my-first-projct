import { useMemo, useState } from 'react';
import { TYPES, type EntryType } from '../db/schema';
import { useChildren, useEntries } from '../lib/hooks';
import { useChildFilter } from '../lib/filter';
import { ChildChips } from '../components/ChildChips';
import { EntryCard } from '../components/EntryCard';
import { EmptyState } from '../components/EmptyState';
import { ScrollReveal } from '../components/ScrollReveal';
import { formatDate, formatMonth, monthKey } from '../lib/date';
import './Timeline.css';

export default function Timeline() {
  const kids = useChildren();
  const entries = useEntries();
  const { child } = useChildFilter();
  const [type, setType] = useState<EntryType | 'all'>('all');
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return (entries ?? []).filter(
      (e) =>
        (child === 'all' || e.childIds.includes(child)) &&
        (type === 'all' || e.type === type) &&
        (!s || [e.title, e.body, ...e.tags, JSON.stringify(e.data ?? {})].join(' ').toLowerCase().includes(s)),
    );
  }, [entries, child, type, q]);

  const groups = useMemo(() => {
    const m = new Map<string, Map<string, typeof list>>();
    for (const e of list) {
      const mk = monthKey(e.date);
      if (!m.has(mk)) m.set(mk, new Map());
      const days = m.get(mk)!;
      if (!days.has(e.date)) days.set(e.date, []);
      days.get(e.date)!.push(e);
    }
    return m;
  }, [list]);

  return (
    <div>
      <header className="page-head">
        <h1>타임라인</h1>
        <span className="muted">{list.length}개</span>
      </header>
      <input className="input search" type="search" placeholder="🔍 기록 찾기 (말, 제목, 태그…)" value={q} onChange={(e) => setQ(e.target.value)} />
      <ChildChips />
      <div className="chips">
        <button className="chip" aria-pressed={type === 'all'} onClick={() => setType('all')}>전체</button>
        {TYPES.map((t) => (
          <button key={t.type} className="chip" aria-pressed={type === t.type} onClick={() => setType(t.type)}>
            {t.emoji} {t.short}
          </button>
        ))}
      </div>

      {entries !== undefined && list.length === 0 && (
        <div style={{ marginTop: 20 }}>
          <EmptyState text={q || type !== 'all' ? '조건에 맞는 기록이 없어요.' : '아직 기록이 없어요.'} />
        </div>
      )}

      {[...groups].map(([mk, days]) => (
        <section key={mk} className="tl-month">
          <h2 className="tl-month-title">{formatMonth(mk)}</h2>
          <div className="tl-line">
            {[...days].map(([day, items]) => (
              <div key={day} className="tl-day">
                <div className="tl-day-label">
                  <span className="tl-dot" />
                  {formatDate(day, false)}
                </div>
                <div className="masonry">
                  {items.map((e) => (
                    <ScrollReveal key={e.id}>
                      <EntryCard entry={e} kids={kids} showDate={false} />
                    </ScrollReveal>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
