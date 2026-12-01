import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Entry } from '../db/schema';
import { typeMeta } from '../db/schema';
import { useChildren, useEntries } from '../lib/hooks';
import { useChildFilter } from '../lib/filter';
import { ScrollReveal } from '../components/ScrollReveal';
import { EmptyState } from '../components/EmptyState';
import { Ball, Star, Wave } from '../components/Doodles';
import { ageText, daysSince, formatDate } from '../lib/date';
import './Growth.css';

const LOWER_IS_BETTER = new Set(['초', '분']);

function SportChart({ items, color }: { items: Entry[]; color: string }) {
  const unit = items[0].data!.sport!.unit ?? '';
  const lower = LOWER_IS_BETTER.has(unit);
  const pts = items
    .filter((e) => e.data?.sport?.value !== undefined)
    .map((e) => ({ date: e.date, label: e.date.slice(2).replaceAll('-', '.'), value: e.data!.sport!.value! }))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  if (pts.length === 0) return null;
  const best = pts.reduce((b, p) => (lower ? (p.value < b.value ? p : b) : p.value > b.value ? p : b));
  const first = pts[0];
  const diff = +(best.value - first.value).toFixed(2);

  return (
    <div>
      <div className="sport-stats">
        <div><small>최고 기록</small><b>{best.value}{unit}</b><small>{formatDate(best.date, false)}</small></div>
        <div><small>기록 횟수</small><b>{pts.length}번</b></div>
        {pts.length > 1 && (
          <div><small>처음보다</small><b>{diff === 0 ? '—' : `${diff > 0 ? '+' : ''}${diff}${unit}`}</b><small>{lower ? (diff < 0 ? '빨라졌어요!' : '') : diff > 0 ? '늘었어요!' : ''}</small></div>
        )}
      </div>
      {pts.length > 1 && (
        <div className="chart-box" role="img" aria-label={`기록 추이: ${pts.map((p) => `${p.label} ${p.value}${unit}`).join(', ')}`}>
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={pts} margin={{ top: 12, right: 12, left: -14, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--wood)" strokeDasharray="3 4" />
              <XAxis dataKey="label" tick={{ fill: 'var(--ink-soft)', fontSize: 11 }} tickLine={false} axisLine={{ stroke: 'var(--wood-dark)' }} />
              <YAxis reversed={lower} domain={['auto', 'auto']} tick={{ fill: 'var(--ink-soft)', fontSize: 11 }} tickLine={false} axisLine={false} width={48} />
              <Tooltip
                cursor={{ stroke: 'var(--ink-soft)', strokeDasharray: '3 3' }}
                contentStyle={{ background: 'var(--card)', border: '2px solid var(--line)', borderRadius: 12, fontFamily: 'var(--font-body)' }}
                labelStyle={{ color: 'var(--ink)' }}
                itemStyle={{ color: 'var(--ink)' }}
                formatter={(v) => [`${v}${unit}`, '기록']}
              />
              <Line type="monotone" dataKey="value" stroke={color} strokeWidth={2.5} dot={{ r: 5, fill: color, stroke: 'var(--card)', strokeWidth: 2 }} activeDot={{ r: 7 }} />
            </LineChart>
          </ResponsiveContainer>
          {lower && <p className="muted chart-note">위로 갈수록 빠른 기록이에요</p>}
        </div>
      )}
    </div>
  );
}

export default function Growth() {
  const kids = useChildren();
  const entries = useEntries();
  const { child, setChild } = useChildFilter();
  const kid = kids.find((k) => k.id === child) ?? kids[0];
  const [openCat, setOpenCat] = useState<string | null>(null);

  const mine = useMemo(() => (entries ?? []).filter((e) => kid && e.childIds.includes(kid.id)), [entries, kid]);

  const strengths = useMemo(() => {
    const m = new Map<string, Entry[]>();
    mine.filter((e) => e.type === 'strength').forEach((e) => {
      const c = e.data?.strength?.category || '기타';
      m.set(c, [...(m.get(c) ?? []), e]);
    });
    return [...m].sort((a, b) => b[1].length - a[1].length);
  }, [mine]);

  const sports = useMemo(() => {
    const m = new Map<string, Entry[]>();
    mine.filter((e) => e.type === 'sport' && e.data?.sport).forEach((e) => {
      const s = e.data!.sport!;
      const k = `${s.sport}|${s.event ?? ''}|${s.unit ?? ''}`;
      m.set(k, [...(m.get(k) ?? []), e]);
    });
    return [...m];
  }, [mine]);

  const academics = useMemo(() => {
    const m = new Map<string, Entry[]>();
    mine.filter((e) => e.type === 'academic').forEach((e) => {
      const t = e.data?.academic?.term || '학기 미정';
      m.set(t, [...(m.get(t) ?? []), e]);
    });
    return [...m];
  }, [mine]);

  const quotes = mine.filter((e) => e.type === 'quote');

  if (!kid) return null;
  const stickerColors = ['#FFC94A', '#FF9F6B', '#8EC9F0', '#B79CF2', '#7CC36A', '#F27BA6'];

  return (
    <div>
      <header className="page-head">
        <h1>성장 노트</h1>
      </header>
      <div className="chips" role="tablist">
        {kids.map((k) => (
          <button key={k.id} role="tab" className="chip big" aria-pressed={kid.id === k.id} aria-selected={kid.id === k.id} onClick={() => setChild(k.id)}>
            <span className="dot" style={{ background: k.color }} />
            {k.name}
          </button>
        ))}
      </div>

      <ScrollReveal>
        <div className="profile-card card" style={{ background: kid.color }}>
          <Star size={34} style={{ position: 'absolute', top: -14, right: 20 }} />
          <h2>{kid.name}</h2>
          <p>{[ageText(kid.birthDate), kid.grade, kid.sport && `${kid.sport} 좋아함`].filter(Boolean).join(' · ') || <Link to="/settings">프로필 채우기 →</Link>}</p>
          <div className="stat-row">
            <div><b>{mine.length}</b><small>기록</small></div>
            <div><b>{strengths.reduce((n, s) => n + s[1].length, 0)}</b><small>강점</small></div>
            <div><b>{quotes.length}</b><small>한마디</small></div>
            {kid.birthDate && <div><b>{daysSince(kid.birthDate).toLocaleString()}</b><small>태어난 지 (일)</small></div>}
          </div>
        </div>
      </ScrollReveal>

      {mine.length === 0 && <div className="section"><EmptyState text={`${kid.name}의 첫 기록을 남겨보세요.`} /></div>}

      <div className="growth-grid">
      {strengths.length > 0 && (
        <ScrollReveal>
          <section className="section">
            <h2 className="section-title">⭐ 강점 스티커판</h2>
            <div className="sticker-board card">
              {strengths.map(([cat, list], i) => (
                <button
                  key={cat}
                  className="sticker"
                  aria-pressed={openCat === cat}
                  style={{ background: stickerColors[i % stickerColors.length], rotate: `${(i % 3) * 4 - 4}deg`, fontSize: Math.min(26, 16 + list.length * 2) }}
                  onClick={() => setOpenCat(openCat === cat ? null : cat)}
                >
                  {cat} <span>×{list.length}</span>
                </button>
              ))}
            </div>
            {openCat && (
              <ul className="mini-list">
                {strengths.find((s) => s[0] === openCat)![1].map((e) => (
                  <li key={e.id}><Link to={`/entry/${e.id}`}><span className="muted">{formatDate(e.date, false)}</span> {e.title || e.body}</Link></li>
                ))}
              </ul>
            )}
          </section>
        </ScrollReveal>
      )}

      {sports.length > 0 && (
        <section className="section">
          <h2 className="section-title">
            🏅 운동 성장 {kid.sport === '수영' ? <Wave size={60} /> : kid.sport === '축구' ? <Ball size={30} /> : null}
          </h2>
          {sports.map(([k, list]) => {
            const s = list[0].data!.sport!;
            return (
              <ScrollReveal key={k}>
                <div className="card sport-card">
                  <h3>{s.sport} {s.event && <span className="muted">· {s.event}</span>}</h3>
                  <SportChart items={list} color={kid.color} />
                  <ul className="mini-list">
                    {list.slice(0, 4).map((e) => (
                      <li key={e.id}><Link to={`/entry/${e.id}`}><span className="muted">{formatDate(e.date, false)}</span> {e.data?.sport?.value !== undefined && <b>{e.data.sport.value}{e.data.sport.unit}</b>} {e.title}</Link></li>
                    ))}
                  </ul>
                </div>
              </ScrollReveal>
            );
          })}
        </section>
      )}

      {academics.length > 0 && (
        <section className="section">
          <h2 className="section-title">📚 학업 기록</h2>
          {academics.map(([term, list]) => (
            <ScrollReveal key={term}>
              <div className="card term-card">
                <h3>{term}</h3>
                <ul className="mini-list">
                  {list.map((e) => (
                    <li key={e.id}>
                      <Link to={`/entry/${e.id}`}>
                        <span className="tag">{e.data?.academic?.kind}</span> {e.data?.academic?.subject} {e.title}
                        {e.data?.academic?.score && <b> · {e.data.academic.score}</b>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </ScrollReveal>
          ))}
        </section>
      )}

      {quotes.length > 0 && (
        <section className="section wide">
          <h2 className="section-title">💬 {kid.name}의 말 모음</h2>
          <div className="quote-scroller">
            {quotes.map((e, i) => (
              <Link key={e.id} to={`/entry/${e.id}`} className="quote-mini" style={{ rotate: `${i % 2 ? 1.5 : -1.5}deg`, background: i % 2 ? typeMeta('quote').color : 'var(--card)' }}>
                “{e.body}”<small>{formatDate(e.date)}</small>
              </Link>
            ))}
          </div>
        </section>
      )}
      </div>
    </div>
  );
}
