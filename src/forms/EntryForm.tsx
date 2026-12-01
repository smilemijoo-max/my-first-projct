import { useState, type FormEvent } from 'react';
import type { Child, Entry, EntryData, EntryType } from '../db/schema';
import { ACADEMIC_KINDS, ARTWORK_KINDS, SPORT_UNITS, STRENGTH_CATEGORIES, typeMeta } from '../db/schema';
import { PhotoPicker } from '../components/PhotoPicker';
import { todayStr } from '../lib/date';

export type Draft = Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>;

export function emptyDraft(type: EntryType, kids: Child[], child: string): Draft {
  const childIds = child !== 'all' ? [child] : kids.length === 1 ? [kids[0].id] : [];
  const data: EntryData = {};
  if (type === 'sport') {
    const k = kids.find((c) => c.id === childIds[0]);
    data.sport = { sport: k?.sport ?? '', unit: k?.sport === '축구' ? '골' : '초' };
  }
  if (type === 'academic') data.academic = { kind: '성적' };
  if (type === 'strength') data.strength = { category: '' };
  if (type === 'artwork') data.artwork = { kind: '그림' };
  if (type === 'quote') data.quote = {};
  return { type, childIds, date: todayStr(), title: '', body: '', photos: [], tags: [], data };
}

function Pills({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="chips wrap">
      {options.map((o) => (
        <button key={o} type="button" className="chip" aria-pressed={value === o} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

export function EntryForm({ initial, kids, onSubmit, submitLabel }: { initial: Draft; kids: Child[]; onSubmit: (d: Draft) => Promise<void>; submitLabel: string }) {
  const [d, setD] = useState<Draft>(initial);
  const [err, setErr] = useState('');
  const [saving, setSaving] = useState(false);
  const m = typeMeta(d.type);
  const set = (patch: Partial<Draft>) => setD((v) => ({ ...v, ...patch }));
  const setData = (patch: Partial<EntryData>) => setD((v) => ({ ...v, data: { ...v.data, ...patch } }));
  const sport = d.data?.sport;
  const acad = d.data?.academic;

  const toggleChild = (id: string) => {
    const next = d.childIds.includes(id) ? d.childIds.filter((x) => x !== id) : [...d.childIds, id];
    const patch: Partial<Draft> = { childIds: next };
    // 운동 기록: 아이를 고르면 대표 운동을 자동으로 채움
    if (d.type === 'sport' && next.length === 1 && !sport?.sport) {
      const k = kids.find((c) => c.id === next[0]);
      if (k?.sport) patch.data = { ...d.data, sport: { ...sport, sport: k.sport, unit: k.sport === '축구' ? '골' : '초' } };
    }
    set(patch);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (d.childIds.length === 0) return setErr('누구의 기록인지 골라주세요.');
    if (d.type === 'quote' && !d.body?.trim()) return setErr('아이가 한 말을 적어주세요.');
    if (d.type === 'photo' && d.photos.length === 0) return setErr('사진을 한 장 이상 올려주세요.');
    if (d.type === 'strength' && !d.data?.strength?.category) return setErr('어떤 강점인지 골라주세요.');
    if (d.type === 'sport' && !sport?.sport?.trim()) return setErr('운동 종목을 적어주세요.');
    if (!d.title?.trim() && !d.body?.trim() && d.photos.length === 0 && d.type !== 'sport') return setErr('내용을 조금이라도 적어주세요.');
    setErr('');
    setSaving(true);
    try {
      await onSubmit({ ...d, title: d.title?.trim(), body: d.body?.trim() });
    } catch (ex) {
      setErr(`저장하지 못했어요: ${(ex as Error).message}`);
      setSaving(false);
    }
  };

  const titlePh: Record<EntryType, string> = {
    daily: '예: 처음으로 혼자 버스 탄 날',
    quote: '',
    strength: '예: 동생 숙제를 끝까지 도와줌',
    sport: '예: 자유형 50m 개인 최고 기록!',
    academic: '예: 수학 단원평가',
    artwork: '예: 우리 가족 피자 파티 그림',
    photo: '예: 프랑코 만카에서 피자 데이',
  };

  return (
    <form onSubmit={submit} className="entry-form card">
      <div className="field">
        <span className="label">누구의 기록인가요?</span>
        <div className="chips wrap">
          {kids.map((k) => (
            <button key={k.id} type="button" className="chip big" aria-pressed={d.childIds.includes(k.id)} onClick={() => toggleChild(k.id)}>
              <span className="dot" style={{ background: k.color }} />
              {k.name}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <label htmlFor="f-date">날짜</label>
        <input id="f-date" type="date" className="input" value={d.date} max={todayStr()} onChange={(e) => set({ date: e.target.value })} required />
      </div>

      {d.type === 'strength' && (
        <div className="field">
          <span className="label">어떤 강점인가요?</span>
          <Pills options={STRENGTH_CATEGORIES} value={d.data?.strength?.category ?? ''} onChange={(v) => setData({ strength: { category: v } })} />
          <input className="input" placeholder="직접 입력 (예: 정리정돈)" value={STRENGTH_CATEGORIES.includes(d.data?.strength?.category ?? '') ? '' : d.data?.strength?.category ?? ''} onChange={(e) => setData({ strength: { category: e.target.value } })} />
        </div>
      )}

      {d.type === 'sport' && (
        <>
          <div className="row">
            <div className="field">
              <label htmlFor="f-sport">종목</label>
              <input id="f-sport" className="input" list="sport-list" placeholder="수영" value={sport?.sport ?? ''} onChange={(e) => setData({ sport: { ...sport!, sport: e.target.value } })} />
              <datalist id="sport-list">
                {['수영', '축구', '태권도', '줄넘기', '달리기', '농구', '자전거', '스케이트'].map((s) => <option key={s} value={s} />)}
              </datalist>
            </div>
            <div className="field">
              <label htmlFor="f-event">세부 종목·경기</label>
              <input id="f-event" className="input" placeholder={sport?.sport === '축구' ? '리그 경기' : '자유형 50m'} value={sport?.event ?? ''} onChange={(e) => setData({ sport: { ...sport!, event: e.target.value } })} />
            </div>
          </div>
          <div className="row">
            <div className="field">
              <label htmlFor="f-value">기록 (숫자)</label>
              <input id="f-value" className="input" type="number" inputMode="decimal" step="any" placeholder="52.3" value={sport?.value ?? ''} onChange={(e) => setData({ sport: { ...sport!, value: e.target.value === '' ? undefined : Number(e.target.value) } })} />
            </div>
            <div className="field">
              <label htmlFor="f-unit">단위</label>
              <select id="f-unit" className="select" value={sport?.unit ?? ''} onChange={(e) => setData({ sport: { ...sport!, unit: e.target.value } })}>
                {SPORT_UNITS.map((u) => <option key={u}>{u}</option>)}
              </select>
            </div>
          </div>
        </>
      )}

      {d.type === 'academic' && (
        <>
          <div className="field">
            <span className="label">종류</span>
            <Pills options={ACADEMIC_KINDS} value={acad?.kind ?? ''} onChange={(v) => setData({ academic: { ...acad!, kind: v } })} />
          </div>
          <div className="row">
            <div className="field">
              <label htmlFor="f-term">학년·학기</label>
              <input id="f-term" className="input" placeholder="3학년 1학기" value={acad?.term ?? ''} onChange={(e) => setData({ academic: { ...acad!, term: e.target.value } })} />
            </div>
            <div className="field">
              <label htmlFor="f-subject">과목</label>
              <input id="f-subject" className="input" placeholder="수학" value={acad?.subject ?? ''} onChange={(e) => setData({ academic: { ...acad!, subject: e.target.value } })} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="f-score">점수·결과</label>
            <input id="f-score" className="input" placeholder="95점 / 잘함 / 최우수상" value={acad?.score ?? ''} onChange={(e) => setData({ academic: { ...acad!, score: e.target.value } })} />
          </div>
        </>
      )}

      {d.type === 'artwork' && (
        <div className="field">
          <span className="label">종류</span>
          <Pills options={ARTWORK_KINDS} value={d.data?.artwork?.kind ?? ''} onChange={(v) => setData({ artwork: { kind: v } })} />
        </div>
      )}

      {d.type !== 'quote' && (
        <div className="field">
          <label htmlFor="f-title">제목</label>
          <input id="f-title" className="input" placeholder={titlePh[d.type]} value={d.title ?? ''} onChange={(e) => set({ title: e.target.value })} />
        </div>
      )}

      <div className="field">
        <label htmlFor="f-body">{d.type === 'quote' ? '아이가 한 말 💬' : '이야기'}</label>
        <textarea
          id="f-body"
          className={`textarea${d.type === 'quote' ? ' quote-input' : ''}`}
          placeholder={d.type === 'quote' ? '“엄마, 구름이 솜사탕처럼 녹고 있어!”' : m.hint}
          value={d.body ?? ''}
          onChange={(e) => set({ body: e.target.value })}
        />
      </div>

      {d.type === 'quote' && (
        <div className="field">
          <label htmlFor="f-ctx">어떤 상황이었나요?</label>
          <input id="f-ctx" className="input" placeholder="저녁 먹다가, 잠들기 전에…" value={d.data?.quote?.context ?? ''} onChange={(e) => setData({ quote: { context: e.target.value } })} />
        </div>
      )}

      <PhotoPicker photos={d.photos} onChange={(photos) => set({ photos })} />

      <div className="field">
        <label htmlFor="f-tags">태그 (쉼표로 구분)</label>
        <input id="f-tags" className="input" placeholder="여행, 런던, 피자" value={d.tags.join(', ')} onChange={(e) => set({ tags: e.target.value.split(',').map((t) => t.trim()).filter(Boolean) })} />
      </div>

      {err && <p className="form-err" role="alert">{err}</p>}
      <button className="btn primary" type="submit" disabled={saving} style={{ width: '100%', padding: '14px', fontSize: 19 }}>
        {saving ? '저장 중…' : submitLabel}
      </button>
    </form>
  );
}
