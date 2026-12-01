import { motion } from 'framer-motion';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { TYPES, type EntryType } from '../db/schema';
import { db, saveEntry } from '../db/db';
import { useChildren } from '../lib/hooks';
import { useChildFilter } from '../lib/filter';
import { EntryForm, emptyDraft } from '../forms/EntryForm';
import { Sparkle } from '../components/Doodles';
import './Forms.css';

export default function NewEntry() {
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const kids = useChildren();
  const { child } = useChildFilter();
  const type = params.get('type') as EntryType | null;
  const editId = params.get('edit');
  const editing = useLiveQuery(() => (editId ? db.entries.get(editId) : undefined), [editId]);

  if (editId) {
    if (!editing || kids.length === 0) return <p className="muted" style={{ padding: 20 }}>불러오는 중…</p>;
    const meta = TYPES.find((t) => t.type === editing.type)!;
    return (
      <div className="narrow">
        <header className="page-head">
          <h1>{meta.emoji} 기록 고치기</h1>
          <button className="btn small ghost" onClick={() => nav(-1)}>취소</button>
        </header>
        <EntryForm
          key={editing.id}
          kids={kids}
          initial={editing}
          submitLabel="고친 내용 저장"
          onSubmit={async (d) => {
            await saveEntry({ ...d, id: editing.id, createdAt: editing.createdAt });
            nav(`/entry/${editing.id}`, { replace: true });
          }}
        />
      </div>
    );
  }

  if (!type || !TYPES.some((t) => t.type === type)) {
    return (
      <div>
        <header className="page-head">
          <h1>무엇을 기록할까요? <Sparkle size={22} /></h1>
        </header>
        <div className="type-grid">
          {TYPES.map((t, i) => (
            <motion.button
              key={t.type}
              className="type-tile"
              style={{ background: t.color }}
              initial={{ opacity: 0, y: 20, rotate: i % 2 ? 4 : -4 }}
              animate={{ opacity: 1, y: 0, rotate: i % 2 ? 1 : -1 }}
              transition={{ delay: i * 0.04, type: 'spring', stiffness: 200, damping: 16 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setParams({ type: t.type })}
            >
              <span className="type-emoji">{t.emoji}</span>
              <b>{t.label}</b>
              <small>{t.hint}</small>
            </motion.button>
          ))}
        </div>
      </div>
    );
  }

  const meta = TYPES.find((t) => t.type === type)!;
  if (kids.length === 0) return null;
  return (
    <div className="narrow">
      <header className="page-head">
        <h1>
          {meta.emoji} {meta.label}
        </h1>
        <button className="btn small ghost" onClick={() => setParams({})}>← 종류</button>
      </header>
      <EntryForm
        key={type}
        kids={kids}
        initial={emptyDraft(type, kids, child)}
        submitLabel="기록 저장하기 ✨"
        onSubmit={async (d) => {
          const id = await saveEntry(d);
          nav(`/entry/${id}?saved=1`, { replace: true });
        }}
      />
    </div>
  );
}
