import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { ChildFilterProvider } from './lib/filter';
import { memoryMode } from './db/db';
import { BottomNav } from './components/BottomNav';
import Home from './pages/Home';
import Timeline from './pages/Timeline';
import NewEntry from './pages/NewEntry';
import EntryDetail from './pages/EntryDetail';
const Growth = lazy(() => import('./pages/Growth'));
import Gallery from './pages/Gallery';
import Settings from './pages/Settings';
import Share from './pages/Share';

/** 컴퓨터용 단축키: N = 기록하기 (글을 쓰는 중에는 작동하지 않음) */
function useShortcuts() {
  const nav = useNavigate();
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.metaKey || e.ctrlKey || e.altKey || t.closest('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'n' || e.key === 'N' || e.key === 'ㅜ') {
        e.preventDefault();
        nav('/new');
      }
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [nav]);
}

function Animated() {
  useShortcuts();
  const loc = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [loc.pathname]);
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.main
        key={loc.pathname}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -8 }}
        transition={{ duration: 0.18 }}
      >
        <Routes location={loc}>
          <Route path="/" element={<Home />} />
          <Route path="/timeline" element={<Timeline />} />
          <Route path="/new" element={<NewEntry />} />
          <Route path="/entry/:id" element={<EntryDetail />} />
          <Route path="/growth" element={<Suspense fallback={null}><Growth /></Suspense>} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/share" element={<Share />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <HashRouter>
      <ChildFilterProvider>
        {memoryMode && (
          <div className="memory-banner" role="status">
            미리보기 모드예요. 이 화면에서는 브라우저 저장소를 쓸 수 없어서 새로고침하면 기록이 사라져요.
          </div>
        )}
        <div className="app">
          <Animated />
        </div>
        <BottomNav />
      </ChildFilterProvider>
    </HashRouter>
  );
}
