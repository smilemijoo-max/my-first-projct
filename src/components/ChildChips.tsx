import { useChildren } from '../lib/hooks';
import { useChildFilter } from '../lib/filter';

export function ChildChips({ allLabel = '모두' }: { allLabel?: string }) {
  const children = useChildren();
  const { child, setChild } = useChildFilter();
  return (
    <div className="chips" role="group" aria-label="아이 선택">
      <button className="chip" aria-pressed={child === 'all'} onClick={() => setChild('all')}>
        {allLabel}
      </button>
      {children.map((c) => (
        <button key={c.id} className="chip" aria-pressed={child === c.id} onClick={() => setChild(c.id)}>
          <span className="dot" style={{ background: c.color }} />
          {c.name}
        </button>
      ))}
    </div>
  );
}
