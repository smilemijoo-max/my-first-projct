import type { Child, Entry } from '../db/schema';
import { detailLine } from './EntryCard';
import { typeMeta } from '../db/schema';

function summary(e: Entry, kids: Child[]) {
  const names = kids.filter((k) => e.childIds.includes(k.id)).map((k) => k.name).join('·');
  const text = e.type === 'quote' ? `“${e.body}”` : e.title || detailLine(e) || e.body || '';
  // 누가 한 말/기록인지 헷갈리지 않게 종류를 앞에 붙인다
  return `${typeMeta(e.type).short} · ${names} ${text}`.trim();
}

/** 레퍼런스의 상단 띠 배너. 문구는 설정에서 바꾼다. */
export function Marquee({ messages, entries, kids, showRecent }: { messages: string[]; entries: Entry[]; kids: Child[]; showRecent: boolean }) {
  const items = [...messages.filter(Boolean), ...(showRecent ? entries.slice(0, 6).map((e) => summary(e, kids)) : [])];
  if (items.length === 0) return null;
  // 문구가 적어도 화면을 채우도록 반복
  const filled = Array.from({ length: Math.max(1, Math.ceil(6 / items.length)) }, () => items).flat();
  const row = (
    <div className="marquee-row" aria-hidden>
      {filled.map((t, i) => (
        <span key={i}>
          {t.length > 56 ? `${t.slice(0, 56)}…` : t}
          <i>•</i>
        </span>
      ))}
    </div>
  );
  return (
    <div className="marquee" role="marquee" aria-label={items.join(', ')}>
      <div className="marquee-track">
        {row}
        {row}
      </div>
    </div>
  );
}
