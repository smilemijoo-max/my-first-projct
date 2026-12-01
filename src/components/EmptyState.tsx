import { Link } from 'react-router-dom';
import { seedDemo } from '../db/demo';
import { Pizza } from './Doodles';

export function EmptyState({ text, cta = '첫 기록 남기기', to = '/new', demo = false }: { text: string; cta?: string; to?: string; demo?: boolean }) {
  return (
    <div className="card empty">
      <Pizza size={72} style={{ margin: '0 auto' }} />
      <p className="muted">{text}</p>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
        <Link to={to} className="btn primary">
          ✏️ {cta}
        </Link>
        {demo && (
          <button className="btn" onClick={() => seedDemo()}>
            예시 기록으로 둘러보기
          </button>
        )}
      </div>
    </div>
  );
}
