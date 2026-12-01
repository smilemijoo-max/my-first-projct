import type { Child, Entry } from '../db/schema';
import { detailLine } from './EntryCard';

const DEFAULTS = [
  '오늘 있었던 일을 한 줄만 남겨도 충분해요',
  '아이가 한 말은 금방 잊혀요, 바로 적어두세요',
  '강점을 발견하면 성장 노트 스티커판에 붙어요',
  '가끔 설정에서 백업 파일을 저장해 두세요',
];

function summary(e: Entry, kids: Child[]) {
  const names = kids.filter((k) => e.childIds.includes(k.id)).map((k) => k.name).join('·');
  const text = e.type === 'quote' ? `“${e.body}”` : e.title || detailLine(e) || e.body || '';
  return `${names} ${text}`.trim();
}

/** 레퍼런스의 상단 띠 배너처럼 최근 기록이 흘러가는 줄 */
export function Marquee({ entries, kids }: { entries: Entry[]; kids: Child[] }) {
  const items = [...entries.slice(0, 8).map((e) => summary(e, kids)), ...DEFAULTS].slice(0, 10);
  const row = (
    <div className="marquee-row" aria-hidden>
      {items.map((t, i) => (
        <span key={i}>
          {t.length > 48 ? `${t.slice(0, 48)}…` : t}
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
