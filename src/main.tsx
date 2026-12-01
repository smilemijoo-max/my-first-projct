import { Component, StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles/tokens.css';
import './styles/global.css';
import './components/components.css';
import './styles/desktop.css';
import './pages/Timeline.css';
import { initDb, requestPersist } from './db/db';

// 저장된 화면 테마 적용
try {
  const t = JSON.parse(localStorage.getItem('theme') ?? '"auto"');
  if (t !== 'auto') document.documentElement.setAttribute('data-theme', t);
} catch {
  /* 무시 */
}

/** 오류가 나도 흰 화면 대신 무슨 일인지 보여준다 */
class ErrorBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {};
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="app">
        <div className="card" style={{ marginTop: 40 }}>
          <h2 style={{ fontSize: 24, marginBottom: 8 }}>앗, 화면을 그리다 문제가 생겼어요</h2>
          <p>아래 내용을 캡처해서 알려주시면 고칠 수 있어요.</p>
          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 13, background: 'var(--paper-2)', padding: 12, borderRadius: 12 }}>{String(this.state.error?.stack || this.state.error)}</pre>
          <button className="btn primary" onClick={() => location.reload()}>다시 열기</button>
        </div>
      </div>
    );
  }
}

const root = createRoot(document.getElementById('root')!);

(async () => {
  try {
    await initDb();
    requestPersist();
    if (import.meta.env.VITE_DEMO === '1') {
      // 시안: 처음 열면 예시 기록을 채워서 바로 둘러볼 수 있게
      const { db } = await import('./db/db');
      try {
        if ((await db.entries.count()) === 0) await (await import('./db/demo')).seedDemo();
      } catch (err) {
        console.warn('예시 기록을 넣지 못했어요:', err); // 예시가 없어도 홈페이지는 연다
      }
    }
    const { default: App } = await import('./App');
    root.render(
      <StrictMode>
        <ErrorBoundary>
          <App />
        </ErrorBoundary>
      </StrictMode>,
    );
  } catch (err) {
    root.render(
      <div className="app">
        <div className="card" style={{ marginTop: 40 }}>
          <h2 style={{ fontSize: 24 }}>홈페이지를 여는 중 문제가 생겼어요</h2>
          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 13 }}>{String((err as Error)?.stack || err)}</pre>
        </div>
      </div>,
    );
  }
})();
