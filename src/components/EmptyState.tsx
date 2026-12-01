import { Link } from 'react-router-dom';
import { Pizza } from './Doodles';

export function EmptyState({ text, cta = '첫 기록 남기기', to = '/new' }: { text: string; cta?: string; to?: string }) {
  return (
    <div className="card empty">
      <Pizza size={72} style={{ margin: '0 auto' }} />
      <p className="muted">{text}</p>
      <Link to={to} className="btn primary">
        ✏️ {cta}
      </Link>
    </div>
  );
}
