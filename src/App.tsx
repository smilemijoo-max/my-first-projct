import { AnimatePresence, motion } from 'framer-motion';
import { lazy, Suspense, useEffect } from 'react';
import { HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { ChildFilterProvider } from './lib/filter';
import { BottomNav } from './components/BottomNav';
import Home from './pages/Home';
import Timeline from './pages/Timeline';
import NewEntry from './pages/NewEntry';
import EntryDetail from './pages/EntryDetail';
const Growth = lazy(() => import('./pages/Growth'));
import Gallery from './pages/Gallery';
import Settings from './pages/Settings';

function Animated() {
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
        <div className="app">
          <Animated />
        </div>
        <BottomNav />
      </ChildFilterProvider>
    </HashRouter>
  );
}
