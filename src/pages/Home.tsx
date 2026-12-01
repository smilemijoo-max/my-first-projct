import { AnimatePresence, motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { useEffect, useMemo, useState } from 'react';
import { TYPES } from '../db/schema';
import { useChildren, useEntries, useHero } from '../lib/hooks';
import { useChildFilter } from '../lib/filter';
import { ChildChips } from '../components/ChildChips';
import { EntryCard } from '../components/EntryCard';
import { EmptyState } from '../components/EmptyState';
import { ScrollReveal } from '../components/ScrollReveal';
import { Marquee } from '../components/Marquee';
import { formatDate, todayStr } from '../lib/date';
import { useTexts } from '../lib/texts';
import './Home.css';

function RotatingWord({ words }: { words: string[] }) {
  const WORDS = words.length ? words : [''];
  const reduce = useReducedMotion();
  const [i, setI] = useState(0);
  useEffect(() => {
    if (reduce) return;
    const t = setInterval(() => setI((v) => (v + 1) % WORDS.length), 2200);
    return () => clearInterval(t);
  }, [reduce, WORDS.length]);
  return (
    <span className="rotator">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={`${i}-${WORDS[i % WORDS.length]}`}
          initial={{ y: '0.6em', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '-0.6em', opacity: 0 }}
          transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
        >
          {WORDS[i % WORDS.length]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

export default function Home() {
  const kids = useChildren();
  const entries = useEntries();
  const hero = useHero();
  const texts = useTexts();
  const { child } = useChildFilter();
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const photoScale = useTransform(scrollY, [0, 700], [1.06, reduce ? 1.06 : 1.18]);
  const markY = useTransform(scrollY, [0, 700], [0, reduce ? 0 : -120]);

  const filtered = useMemo(
    () => (entries ?? []).filter((e) => child === 'all' || e.childIds.includes(child)),
    [entries, child],
  );
  const today = todayStr();
  const quotes = filtered.filter((e) => e.type === 'quote');
  const quote = quotes.length ? quotes[Number(today.replaceAll('-', '')) % quotes.length] : undefined;
  const onThisDay = filtered.filter((e) => e.date.slice(5) === today.slice(5) && e.date.slice(0, 4) !== today.slice(0, 4));
  const recent = filtered.slice(0, 6);
  const todayCount = filtered.filter((e) => e.date === today).length;
  const monthCount = filtered.filter((e) => e.date.slice(0, 7) === today.slice(0, 7)).length;

  const lastBackup = useLiveQuery(async () => (await db.meta.get('lastBackup'))?.value as number | undefined, [], -1);
  const backupDays = typeof lastBackup === 'number' && lastBackup > 0 ? Math.floor((Date.now() - lastBackup) / 86400000) : null;
  const needBackup = lastBackup !== -1 && (entries?.length ?? 0) >= 5 && (backupDays === null || backupDays >= 14);

  const names = kids.map((k) => k.name);
  // 큰 글자: 설정에서 쓴 문구(띄어쓰기로 줄 나눔), 없으면 아이 이름
  const markWords = texts.wordmark.trim() ? texts.wordmark.trim().split(/\s+/) : names;
  const wide = Math.max(markWords.join('').length, 2);
  const narrow = Math.max(...markWords.map((n) => n.length), 2);

  return (
    <div className="home">
      <Marquee messages={texts.marquee} showRecent={texts.marqueeRecent} entries={entries ?? []} kids={kids} />

      <section className="hero-x" aria-label="첫 화면">
        {hero.url ? (
          <motion.img
            className="hero-photo"
            src={hero.url}
            alt={`${names.join(', ')}의 사진`}
            style={{ scale: photoScale, objectPosition: `50% ${hero.focus}%` }}
          />
        ) : (
          <div className="hero-photo hero-placeholder" />
        )}
        <div className="hero-shade" />

        <div className="hero-mtop">
          <span className="glass-chip">{formatDate(today)}</span>
          <Link to="/settings" className="glass-chip icon" aria-label="설정">
            <svg width="18" height="18" viewBox="0 0 28 28" aria-hidden>
              <path d="M14 10a4 4 0 100 8 4 4 0 000-8zM14 3v3M14 22v3M3 14h3M22 14h3M6.2 6.2l2.1 2.1M19.7 19.7l2.1 2.1M6.2 21.8l2.1-2.1M19.7 8.3l2.1-2.1" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </Link>
        </div>

        <motion.h1
          className="wordmark"
          style={{ y: markY, ['--n-wide' as string]: wide, ['--n-narrow' as string]: narrow }}
          initial={reduce ? false : { opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.2, 0.7, 0.2, 1] }}
        >
          {markWords.map((n, i) => (
            <span key={i}>{n}</span>
          ))}
        </motion.h1>

        {!hero.url && !hero.loading && (
          <Link to="/settings" className="hero-empty">
            아이들 사진으로 첫 화면 꾸미기 →
          </Link>
        )}

        <div className="hero-bottom">
          <motion.p
            className="hero-tagline"
            initial={reduce ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.25 }}
          >
            {texts.tagline1}
            {texts.tagline1 && <br />}
            {texts.tagline2} <RotatingWord words={texts.words} />
          </motion.p>
          <Link to="/new" className="pill-btn">
            {texts.button || '기록하기'}
          </Link>
        </div>
      </section>

      <div className="home-body">
        <div className="today-band">
          <div>
            <b>{todayCount}</b>
            <span>오늘 기록</span>
          </div>
          <div>
            <b>{monthCount}</b>
            <span>이번 달</span>
          </div>
          <div>
            <b>{filtered.length}</b>
            <span>모든 순간</span>
          </div>
        </div>

        {needBackup && (
          <Link to="/settings" className="backup-nudge">
            <b>{backupDays === null ? '아직 백업한 적이 없어요' : `마지막 백업이 ${backupDays}일 전이에요`}</b>
            <span>기록은 이 브라우저에만 있어요. 설정에서 백업 파일을 저장해 두세요 →</span>
          </Link>
        )}

        <ChildChips />

        <section className="section">
          <div className="sec-head">
            <h2>빠르게 기록하기</h2>
            <span className="kbd-hint">키보드 <kbd>N</kbd></span>
          </div>
          <div className="quick-grid">
            {TYPES.map((t) => (
              <motion.div key={t.type} whileTap={{ scale: 0.95 }}>
                <Link to={`/new?type=${t.type}`} className="quick">
                  <span className="quick-icon" style={{ background: t.color }}>
                    {t.emoji}
                  </span>
                  <span>{t.short}</span>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        {quote && (
          <ScrollReveal>
            <section className="section">
              <div className="sec-head">
                <h2>오늘의 한마디</h2>
              </div>
              <Link to={`/entry/${quote.id}`} className="quote-hero">
                <p>“{quote.body}”</p>
                <span>
                  {kids.filter((k) => quote.childIds.includes(k.id)).map((k) => k.name).join(', ')} · {formatDate(quote.date)}
                </span>
              </Link>
            </section>
          </ScrollReveal>
        )}

        {onThisDay.length > 0 && (
          <ScrollReveal>
            <section className="section">
              <div className="sec-head">
                <h2>지난해 오늘</h2>
              </div>
              <div className="masonry">
                {onThisDay.slice(0, 4).map((e) => (
                  <EntryCard key={e.id} entry={e} kids={kids} />
                ))}
              </div>
            </section>
          </ScrollReveal>
        )}

        <section className="section">
          <div className="sec-head">
            <h2>최근 기록</h2>
            {recent.length > 0 && <Link to="/timeline">전체 보기 →</Link>}
          </div>
          {entries === undefined ? null : recent.length === 0 ? (
            <EmptyState text="아직 기록이 없어요. 오늘 있었던 일부터 남기거나, 예시 기록으로 먼저 둘러보세요." demo />
          ) : (
            <div className="masonry">
              {recent.map((e, i) => (
                <ScrollReveal key={e.id} delay={Math.min(i, 3) * 0.04}>
                  <EntryCard entry={e} kids={kids} />
                </ScrollReveal>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
