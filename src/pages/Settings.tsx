import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { db, deleteMeta, newId, requestPersist, setMeta } from '../db/db';
import { resizeImage } from '../db/image';
import { exportBackup, importBackup } from '../db/backup';
import { clearDemo, seedDemo } from '../db/demo';
import { DEFAULT_TEXTS, saveTexts, useTexts, type HomeTexts } from '../lib/texts';
import { CHILD_COLORS, type Child } from '../db/schema';
import { useChildren, useHero, useLocalState } from '../lib/hooks';

function ChildEditor({ child }: { child: Child }) {
  const [c, setC] = useState(child);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    setC(child);
  }, [child]);
  const save = async () => {
    await db.children.put({ ...c, name: c.name.trim() || child.name });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  };
  return (
    <div className="card" style={{ marginBottom: 16, borderLeft: `10px solid ${c.color}` }}>
      <div className="row">
        <div className="field">
          <label>이름</label>
          <input className="input" value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} />
        </div>
        <div className="field">
          <label>생년월일</label>
          <input className="input" type="date" value={c.birthDate ?? ''} onChange={(e) => setC({ ...c, birthDate: e.target.value || undefined })} />
        </div>
      </div>
      <div className="row">
        <div className="field">
          <label>학년</label>
          <input className="input" placeholder="초등 3학년" value={c.grade ?? ''} onChange={(e) => setC({ ...c, grade: e.target.value })} />
        </div>
        <div className="field">
          <label>대표 운동</label>
          <input className="input" placeholder="수영" value={c.sport ?? ''} onChange={(e) => setC({ ...c, sport: e.target.value })} />
        </div>
      </div>
      <div className="field">
        <span className="label">대표 색</span>
        <div className="chips wrap">
          {CHILD_COLORS.map((col) => (
            <button key={col} type="button" aria-label={col} aria-pressed={c.color === col} className="color-swatch" style={{ background: col }} onClick={() => setC({ ...c, color: col })} />
          ))}
        </div>
      </div>
      <button className="btn green small" onClick={save}>{saved ? '저장됨 ✓' : '저장'}</button>
    </div>
  );
}

function TextsEditor() {
  const saved = useTexts();
  const kids = useChildren();
  const [t, setT] = useState<HomeTexts>(saved);
  const [marquee, setMarquee] = useState(saved.marquee.join('\n'));
  const [words, setWords] = useState(saved.words.join(', '));
  const [done, setDone] = useState('');
  const savedKey = JSON.stringify(saved);
  useEffect(() => {
    setT(saved);
    setMarquee(saved.marquee.join('\n'));
    setWords(saved.words.join(', '));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [savedKey]);

  const save = async (next: HomeTexts) => {
    await saveTexts(next);
    setDone('저장했어요. 첫 화면에 바로 반영돼요.');
    setTimeout(() => setDone(''), 2500);
  };
  const collect = (): HomeTexts => ({
    ...t,
    marquee: marquee.split('\n').map((s) => s.trim()).filter(Boolean),
    words: words.split(',').map((s) => s.trim()).filter(Boolean),
  });

  return (
    <div className="card">
      <div className="field">
        <label htmlFor="tx-marquee">맨 위 띠 문구 (한 줄에 하나씩)</label>
        <textarea id="tx-marquee" className="textarea" value={marquee} onChange={(e) => setMarquee(e.target.value)} placeholder="예: 라온 수영 대회 12월 20일" />
      </div>
      <label className="check">
        <input type="checkbox" checked={t.marqueeRecent} onChange={(e) => setT({ ...t, marqueeRecent: e.target.checked })} />
        최근 기록도 띠에 함께 보여주기 (예: “한마디 · 라온 …”)
      </label>
      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="tx-mark">큰 글자</label>
        <input id="tx-mark" className="input" value={t.wordmark} onChange={(e) => setT({ ...t, wordmark: e.target.value })} placeholder={`비워두면 아이 이름 (${kids.map((k) => k.name).join(' ')})`} />
        <small className="muted">띄어쓰기마다 휴대폰에서는 줄이 바뀌어요. 짧을수록 크게 보여요.</small>
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor="tx-t1">아래 문장 첫 줄</label>
          <input id="tx-t1" className="input" value={t.tagline1} onChange={(e) => setT({ ...t, tagline1: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="tx-t2">둘째 줄 앞부분</label>
          <input id="tx-t2" className="input" value={t.tagline2} onChange={(e) => setT({ ...t, tagline2: e.target.value })} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="tx-words">둘째 줄에서 바뀌는 단어 (쉼표로 구분)</label>
        <input id="tx-words" className="input" value={words} onChange={(e) => setWords(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="tx-btn">버튼 글자</label>
        <input id="tx-btn" className="input" value={t.button} onChange={(e) => setT({ ...t, button: e.target.value })} />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn primary small" onClick={() => save(collect())}>문구 저장</button>
        <button className="btn small" onClick={() => save(DEFAULT_TEXTS)}>처음 문구로 되돌리기</button>
      </div>
      {done && <p role="status" style={{ marginBottom: 0, fontWeight: 700 }}>{done}</p>}
    </div>
  );
}

function HeroEditor() {
  const hero = useHero();
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="card hero-editor">
      <div className="hero-preview">
        {hero.url ? <img src={hero.url} alt="첫 화면 사진" style={{ objectPosition: `50% ${hero.focus}%` }} /> : <span>아직 사진이 없어요</span>}
      </div>
      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="hero-focus">사진 위치 (위 ↔ 아래)</label>
        <input id="hero-focus" type="range" min={0} max={100} value={hero.focus} onChange={(e) => setMeta('heroFocus', Number(e.target.value))} disabled={!hero.url} />
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <button className="btn primary small" onClick={() => ref.current?.click()}>사진 고르기</button>
        {hero.custom && <button className="btn small" onClick={() => deleteMeta('heroPhoto')}>기본으로 되돌리기</button>}
      </div>
      <p className="muted" style={{ fontSize: 13, marginBottom: 0 }}>사진은 이 기기에만 저장되고 백업 파일에 함께 들어가요.</p>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) await setMeta('heroPhoto', await resizeImage(f, 2400, 0.86));
        }}
      />
    </div>
  );
}

export default function Settings() {
  const kids = useChildren();
  const nav = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [demoMsg, setDemoMsg] = useState('');
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [theme, setTheme] = useLocalState<'auto' | 'light' | 'dark'>('theme', 'auto');
  const [usage, setUsage] = useState('');

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => {});
    navigator.storage?.estimate?.().then((e) => e.usage && setUsage(`${(e.usage / 1024 / 1024).toFixed(1)}MB 사용 중`)).catch(() => {});
  }, []);

  useEffect(() => {
    if (theme === 'auto') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <div>
      <header className="page-head">
        <h1>설정</h1>
        <button className="btn small ghost" onClick={() => nav(-1)}>← 뒤로</button>
      </header>

      <section className="section">
        <h2 className="section-title">👧🧒 아이 프로필</h2>
        <div className="settings-kids">
          {kids.map((k) => <ChildEditor key={k.id} child={k} />)}
        </div>
        <button
          className="btn small"
          onClick={() => db.children.add({ id: newId(), name: '새 아이', color: CHILD_COLORS[kids.length % CHILD_COLORS.length], order: kids.length })}
        >
          + 아이 추가
        </button>
      </section>

      <section className="section">
        <h2 className="section-title">가족과 공유</h2>
        <div className="card">
          <p style={{ marginTop: 0 }}>기록과 사진을 골라 할머니, 할아버지께 보낼 수 있는 보기 전용 파일을 만들어요.</p>
          <Link to="/share" className="btn primary small">공유 파일 만들기 →</Link>
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">첫 화면 문구</h2>
        <TextsEditor />
      </section>

      <section className="section">
        <h2 className="section-title">첫 화면 사진</h2>
        <HeroEditor />
      </section>

      <section className="section">
        <h2 className="section-title">예시 기록</h2>
        <div className="card">
          <p style={{ marginTop: 0 }}>예시 기록을 넣어서 각 화면이 어떻게 보이는지 둘러볼 수 있어요. 예시에는 ‘예시’ 태그가 붙어 있어서 내 기록은 그대로 두고 예시만 지울 수 있어요.</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn small" onClick={async () => setDemoMsg(`예시 기록 ${await seedDemo()}개를 넣었어요.`)}>예시 기록 넣기</button>
            <button className="btn small danger" onClick={async () => setDemoMsg(`예시 기록 ${await clearDemo()}개를 지웠어요.`)}>예시 기록만 지우기</button>
          </div>
          {demoMsg && <p role="status" style={{ marginBottom: 0, fontWeight: 700 }}>{demoMsg}</p>}
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">💾 백업</h2>
        <div className="card">
          <p style={{ marginTop: 0 }}>
            기록은 <b>이 휴대폰 브라우저에만</b> 저장돼요. 휴대폰을 바꾸거나 브라우저 데이터를 지우면 사라지니까, 가끔 백업 파일을 저장해 두세요.
          </p>
          <p className="muted" style={{ fontSize: 14 }}>{usage}{persisted !== null && ` · 저장공간 보호 ${persisted ? '켜짐 ✓' : '꺼짐'}`}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              className="btn primary small"
              onClick={async () => {
                setMsg('백업 파일 만드는 중…');
                const n = await exportBackup();
                setMsg(n < 0 ? '' : `기록 ${n}개를 백업했어요.`);
              }}
            >
              백업 파일 저장
            </button>
            <button className="btn small" onClick={() => fileRef.current?.click()}>백업에서 불러오기</button>
            {!persisted && (
              <button className="btn small" onClick={async () => setPersisted(await requestPersist())}>저장공간 보호 요청</button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              try {
                const n = await importBackup(f);
                setMsg(`기록 ${n}개를 불러왔어요.`);
              } catch (err) {
                setMsg(`불러오지 못했어요: ${(err as Error).message}`);
              }
            }}
          />
          {msg && <p role="status" style={{ marginBottom: 0, fontWeight: 700 }}>{msg}</p>}
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">🎨 화면</h2>
        <div className="chips">
          {([['auto', '시스템 따라'], ['light', '밝게'], ['dark', '어둡게']] as const).map(([v, l]) => (
            <button key={v} className="chip" aria-pressed={theme === v} onClick={() => setTheme(v)}>{l}</button>
          ))}
        </div>
      </section>

      <section className="section">
        <h2 className="section-title">📱 홈 화면에 추가</h2>
        <div className="card">
          <p style={{ margin: 0 }}>
            아이폰은 Safari에서 <b>공유 → 홈 화면에 추가</b>, 안드로이드는 Chrome 메뉴에서 <b>홈 화면에 추가</b>를 누르면 앱처럼 쓸 수 있어요.
          </p>
        </div>
      </section>
    </div>
  );
}
