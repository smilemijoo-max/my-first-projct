import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/tokens.css';
import './styles/global.css';
import './components/components.css';
import './styles/desktop.css';
import './pages/Timeline.css';
import { requestPersist } from './db/db';

// 저장된 화면 테마 적용
try {
  const t = JSON.parse(localStorage.getItem('theme') ?? '"auto"');
  if (t !== 'auto') document.documentElement.setAttribute('data-theme', t);
} catch {
  /* 무시 */
}

requestPersist();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
