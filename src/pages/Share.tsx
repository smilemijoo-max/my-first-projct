import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import { TYPES, type EntryType } from '../db/schema';
import { useChildren, useEntries } from '../lib/hooks';
import { buildShareHtml } from '../lib/shareExport';
import { saveFile } from '../lib/save';
import { dataUrlToBlob } from '../lib/dataurl';
import { DEMO_TAG } from '../db/demo';
import { todayStr } from '../lib/date';
import './Forms.css';

type Range = 'all' | '1m' | '3m' | 'year' | 'custom';
const RANGES: [Range, string][] = [
  ['1m', '최근 1개월'],
  ['3m', '최근 3개월'],
  ['year', '올해'],
  ['all', '전체'],
  ['custom', '직접 고르기'],
];

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export default function Share() {
  const nav = useNavigate();
  const kids = useChildren();
  const entries = useEntries();
  const heroBlob = useLiveQuery(async () => {
    const v = (await db.meta.get('heroPhoto'))?.value;
    if (v instanceof Blob) return v;
    const fallback = (window as { __HERO__?: string }).__HERO__;
    return fallback ? dataUrlToBlob(fallback) : null;
  }, [], null);

  const [who, setWho] = useState<string[]>([]);
  const [range, setRange] = useState<Range>('1m');
  const [from, setFrom] = useState(daysAgo(30));
  const [to, setTo] = useState(todayStr());
  const [types, setTypes] = useState<EntryType[]>(TYPES.map((t) => t.type));
  const [photos, setPhotos] = useState(true);
  const [useCover, setUseCover] = useState(true);
  const [skipDemo, setSkipDemo] = useState(true);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);

  const kidIds = who.length ? who : kids.map((k) => k.id);
  const [start, end] = useMemo((): [string, string] => {
    const today = todayStr();
    if (range === '1m') return [daysAgo(30), today];
    if (range === '3m') return [daysAgo(91), today];
    if (range === 'year') return [`${today.slice(0, 4)}-01-01`, today];
    if (range === 'custom') return [from, to];
    return ['0000-00-00', '9999-12-31'];
  }, [range, from, to]);

  const picked = useMemo(
    () =>
      (entries ?? []).filter(
        (e) =>
          e.childIds.some((id) => kidIds.includes(id)) &&
          types.includes(e.type) &&
          e.date >= start &&
          e.date <= end &&
          !(skipDemo && e.tags.includes(DEMO_TAG)),
      ),
    [entries, kidIds, types, start, end, skipDemo],
  );
  const photoCount = photos ? picked.reduce((n, e) => n + e.photos.length, 0) : 0;
  const pickedKids = kids.filter((k) => kidIds.includes(k.id));
  const defaultTitle = `${pickedKids.map((k) => k.name).join('·')} 성장 앨범`;
  const rangeLabel = range === 'all' ? '전체 기록' : `${start.replaceAll('-', '.')} ~ ${end.replaceAll('-', '.')}`;

  const make = async () => {
    if (picked.length === 0) return setStatus('고른 조건에 맞는 기록이 없어요. 기간이나 아이를 바꿔보세요.');
    setBusy(true);
    setStatus('공유 파일을 만드는 중이에요…');
    try {
      const html = await buildShareHtml(
        picked,
        kids,
        { title: title.trim() || defaultTitle, message, rangeLabel, includePhotos: photos, coverPhoto: useCover && heroBlob ? heroBlob : undefined },
        (d, t) => setStatus(`사진 정리하는 중… ${d}/${t}`),
      );
      const blob = new Blob([html], { type: 'text/html' });
      const date = todayStr();
      const r = await saveFile(blob, {
        name: `${title.trim() || defaultTitle}-${date}.html`,
        asciiName: `growth-album-${date}.html`,
        description: '성장 앨범',
        ext: '.html',
        mime: 'text/html',
        shareText: message.trim() || defaultTitle,
      });
      const mb = (blob.size / 1024 / 1024).toFixed(1);
      setStatus(r === 'cancelled' ? '' : `공유 파일을 만들었어요 (${mb}MB). 카카오톡이나 메일로 보내면 열어볼 수 있어요.`);
    } catch (err) {
      setStatus(`만들지 못했어요: ${(err as Error).message}`);
    }
    setBusy(false);
  };

  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <div className="narrow">
      <header className="page-head">
        <h1>가족과 공유</h1>
        <button className="btn small ghost" onClick={() => nav(-1)}>← 뒤로</button>
      </header>
      <p className="muted" style={{ marginTop: 0 }}>
        고른 기록과 사진을 담은 <b>보기 전용 파일</b>을 만들어요. 받은 사람은 앱 없이 파일을 열어 앨범처럼 볼 수 있고, 내용을 바꿀 수는 없어요.
      </p>

      <div className="card entry-form">
        <div className="field">
          <span className="label">누구의 기록</span>
          <div className="chips wrap">
            <button type="button" className="chip big" aria-pressed={who.length === 0} onClick={() => setWho([])}>모두</button>
            {kids.map((k) => (
              <button key={k.id} type="button" className="chip big" aria-pressed={who.includes(k.id)} onClick={() => setWho(toggle(who, k.id))}>
                <span className="dot" style={{ background: k.color }} />
                {k.name}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span className="label">기간</span>
          <div className="chips wrap">
            {RANGES.map(([v, l]) => (
              <button key={v} type="button" className="chip" aria-pressed={range === v} onClick={() => setRange(v)}>{l}</button>
            ))}
          </div>
          {range === 'custom' && (
            <div className="row">
              <input aria-label="시작일" type="date" className="input" value={from} onChange={(e) => setFrom(e.target.value)} />
              <input aria-label="종료일" type="date" className="input" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          )}
        </div>

        <div className="field">
          <span className="label">기록 종류</span>
          <div className="chips wrap">
            {TYPES.map((t) => (
              <button key={t.type} type="button" className="chip" aria-pressed={types.includes(t.type)} onClick={() => setTypes(toggle(types, t.type))}>
                {t.emoji} {t.short}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label htmlFor="sh-title">제목</label>
          <input id="sh-title" className="input" value={title} placeholder={defaultTitle} onChange={(e) => setTitle(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="sh-msg">보내는 말 (선택)</label>
          <textarea id="sh-msg" className="textarea" value={message} placeholder="어머니, 이번 달 라온이와 찬우 소식이에요." onChange={(e) => setMessage(e.target.value)} />
        </div>

        <div style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
          <label className="check"><input type="checkbox" checked={photos} onChange={(e) => setPhotos(e.target.checked)} />사진 넣기</label>
          {heroBlob && <label className="check"><input type="checkbox" checked={useCover} onChange={(e) => setUseCover(e.target.checked)} />첫 화면 사진을 표지로 쓰기</label>}
          <label className="check"><input type="checkbox" checked={skipDemo} onChange={(e) => setSkipDemo(e.target.checked)} />예시 기록은 빼기</label>
        </div>

        <div className="share-summary">
          기록 <b>{picked.length}</b>개 · 사진 <b>{photoCount}</b>장
        </div>
        {status && <p role="status" style={{ fontWeight: 700 }}>{status}</p>}
        <button className="btn primary" disabled={busy} onClick={make} style={{ width: '100%', padding: 14, fontSize: 18 }}>
          {busy ? '만드는 중…' : '공유 파일 만들기'}
        </button>
      </div>
    </div>
  );
}
