import { NavLink } from 'react-router-dom';
import { Pizza } from './Doodles';
import './BottomNav.css';

const Icon = ({ d }: { d: string }) => (
  <svg width="26" height="26" viewBox="0 0 28 28" aria-hidden>
    <path d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const items = [
  { to: '/', label: '홈', d: 'M4 13.5L14 5l10 8.5M7 11.5V23h14V11.5M11.5 23v-6h5v6' },
  { to: '/timeline', label: '타임라인', d: 'M8 5v18M8 8h12M8 14h9M8 20h11M5 8h.1M5 14h.1M5 20h.1' },
  { to: '/growth', label: '성장', d: 'M4 23h20M7 19v-5M12 19v-9M17 19v-6M22 19V6M19 8l3-3 3 3' },
  { to: '/gallery', label: '보관함', d: 'M4 6h20v16H4zM4 18l6-6 5 5 3-3 6 6M18.5 10.5h.1' },
];
const settings = { to: '/settings', label: '설정', d: 'M14 10a4 4 0 100 8 4 4 0 000-8zM14 3v3M14 22v3M3 14h3M22 14h3M6.2 6.2l2.1 2.1M19.7 19.7l2.1 2.1M6.2 21.8l2.1-2.1M19.7 8.3l2.1-2.1' };

/** 휴대폰: 하단 탭 / 노트북: 왼쪽 사이드바 (CSS로 전환) */
export function BottomNav() {
  return (
    <>
      <nav className="bottom-nav" aria-label="메인 메뉴">
        {items.slice(0, 2).map((i) => (
          <NavLink key={i.to} to={i.to} end className="nav-item">
            <Icon d={i.d} />
            <span>{i.label}</span>
          </NavLink>
        ))}
        <NavLink to="/new" className="nav-add" aria-label="기록하기">
          <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden>
            <path d="M15 5v20M5 15h20" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
          </svg>
        </NavLink>
        {items.slice(2).map((i) => (
          <NavLink key={i.to} to={i.to} className="nav-item">
            <Icon d={i.d} />
            <span>{i.label}</span>
          </NavLink>
        ))}
      </nav>

      <aside className="side-nav" aria-label="메인 메뉴">
        <NavLink to="/" className="side-logo">
          <Pizza size={44} />
          <span>
            라온·찬우
            <br />
            <small>성장일기</small>
          </span>
        </NavLink>
        <NavLink to="/new" className="btn primary side-add">
          ✏️ 기록하기
        </NavLink>
        {[...items, settings].map((i) => (
          <NavLink key={i.to} to={i.to} end={i.to === '/'} className="side-item">
            <Icon d={i.d} />
            <span>{i.label}</span>
          </NavLink>
        ))}
      </aside>
    </>
  );
}
