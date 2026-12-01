import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { TYPES } from '../db/schema';
import { useChildren, useEntries } from '../lib/hooks';
import { useChildFilter } from '../lib/filter';
import { ChildChips } from '../components/ChildChips';
import { EntryCard } from '../components/EntryCard';
import { EmptyState } from '../components/EmptyState';
import { ScrollReveal } from '../components/ScrollReveal';
import { Ball, Heart, Pizza, Sparkle, Squiggle, Star, Straw, Sun, Underline, Wave } from '../components/Doodles';
import { ageText, formatDate, todayStr } from '../lib/date';
import './Home.css';

export default function Home() {
  const kids = useChildren();
  const entries = useEntries();
  const { child } = useChildFilter();
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  const y1 = useTransform(scrollY, [0, 400], [0, reduce ? 0 : -90]);
  const y2 = useTransform(scrollY, [0, 400], [0, reduce ? 0 : 60]);
  const rot = useTransform(scrollY, [0, 400], [0, reduce ? 0 : 50]);

  const filtered = useMemo(
    () => (entries ?? []).filter((e) => child === 'all' || e.childIds.includes(child)),
    [entries, child],
  );
  const today = todayStr();
  const quotes = filtered.filter((e) => e.type === 'quote');
  // 날마다 바뀌는 '오늘의 한마디'
  const quote = quotes.length ? quotes[Number(today.replaceAll('-', '')) % quotes.length] : undefined;
  const onThisDay = filtered.filter((e) => e.date.slice(5) === today.slice(5) && e.date.slice(0, 4) !== today.slice(0, 4));
  const recent = filtered.slice(0, 6);
  const todayCount = filtered.filter((e) => e.date === today).length;
  const shownKids = child === 'all' ? kids : kids.filter((k) => k.id === child);

  return (
    <div>
      <header className="hero">
        <motion.div className="hero-doodle d1" style={{ y: y1, rotate: rot }}><Sun size={74} /></motion.div>
        <motion.div className="hero-doodle d2" style={{ y: y2 }}><Pizza size={62} /></motion.div>
        <motion.div className="hero-doodle d3" style={{ y: y1 }}><Straw size={64} /></motion.div>
        <motion.div className="hero-doodle d4" style={{ y: y2, rotate: rot }}><Star size={30} /></motion.div>
        <motion.div className="hero-doodle d5" style={{ y: y1 }}><Wave size={70} /></motion.div>
        <motion.div className="hero-doodle d6" style={{ y: y2, rotate: rot }}><Ball size={38} /></motion.div>

        <div className="hero-top">
          <span className="hero-date">{formatDate(today)}</span>
          <Link to="/settings" className="btn small ghost" aria-label="설정">⚙️</Link>
        </div>
        <motion.h1
          className="hero-title"
          initial={reduce ? false : { opacity: 0, y: 20, rotate: -3 }}
          animate={{ opacity: 1, y: 0, rotate: -1.5 }}
          transition={{ type: 'spring', stiffness: 120, damping: 12 }}
        >
          오늘의
          <br />
          <span className="hl">
            {shownKids.map((k) => k.name).join('·') || '우리 아이'}
            <Underline />
          </span>
        </motion.h1>
        <p className="hero-sub">
          {todayCount > 0 ? `오늘 ${todayCount}개의 순간을 담았어요 ✨` : '오늘은 어떤 하루였나요?'}
        </p>
        <div className="hero-kids">
          {shownKids.map((k, i) => (
            <motion.div
              key={k.id}
              className="kid-sticker"
              style={{ background: k.color }}
              initial={reduce ? false : { scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: i % 2 ? 4 : -4 }}
              transition={{ type: 'spring', delay: 0.15 + i * 0.1 }}
            >
              <b>{k.name}</b>
              <span>{[ageText(k.birthDate), k.grade, k.sport].filter(Boolean).join(' · ') || '프로필을 채워주세요'}</span>
            </motion.div>
          ))}
        </div>
      </header>

      <ChildChips />

      <ScrollReveal>
        <section className="section">
          <h2 className="section-title">✏️ 빠르게 기록하기</h2>
          <div className="quick-grid">
            {TYPES.map((t, i) => (
              <motion.div key={t.type} whileTap={{ scale: 0.93, rotate: i % 2 ? 3 : -3 }}>
                <Link to={`/new?type=${t.type}`} className="quick" style={{ background: t.color }}>
                  <span className="quick-emoji">{t.emoji}</span>
                  <span>{t.short}</span>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {quote && (
        <ScrollReveal>
          <section className="section">
            <h2 className="section-title"><Heart size={26} /> 오늘의 한마디</h2>
            <Link to={`/entry/${quote.id}`} className="quote-hero card">
              <Sparkle size={22} style={{ position: 'absolute', top: -10, right: 18 }} />
              <p>“{quote.body}”</p>
              <span className="muted">
                {kids.filter((k) => quote.childIds.includes(k.id)).map((k) => k.name).join(', ')} · {formatDate(quote.date)}
              </span>
            </Link>
          </section>
        </ScrollReveal>
      )}

      {onThisDay.length > 0 && (
        <ScrollReveal>
          <section className="section">
            <h2 className="section-title">🕰️ 지난해 오늘</h2>
            <div className="masonry">
              {onThisDay.slice(0, 4).map((e) => (
                <EntryCard key={e.id} entry={e} kids={kids} />
              ))}
            </div>
          </section>
        </ScrollReveal>
      )}

      <section className="section">
        <h2 className="section-title">
          최근 기록 <Squiggle size={60} />
        </h2>
        {entries === undefined ? null : recent.length === 0 ? (
          <EmptyState text="아직 기록이 없어요. 오늘 있었던 일부터 남겨볼까요?" />
        ) : (
          <>
            <div className="masonry">
            {recent.map((e, i) => (
              <ScrollReveal key={e.id} delay={Math.min(i, 3) * 0.04}>
                <EntryCard entry={e} kids={kids} />
              </ScrollReveal>
            ))}
            </div>
            <div style={{ textAlign: 'center' }}>
              <Link to="/timeline" className="btn">전체 타임라인 보기 →</Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
