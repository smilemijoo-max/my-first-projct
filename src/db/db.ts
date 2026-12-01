import Dexie, { type Table } from 'dexie';
import { DEFAULT_CHILDREN, type Child, type Entry, type Meta } from './schema';

class DiaryDB extends Dexie {
  children!: Table<Child, string>;
  entries!: Table<Entry, string>;
  meta!: Table<Meta, string>;

  constructor() {
    super('raon-chanwoo-diary');
    this.version(1).stores({
      children: 'id, order',
      entries: 'id, date, type, *childIds, createdAt',
    });
    // v2: 첫 화면 사진 등 앱 설정
    this.version(2).stores({ meta: 'key' });
    this.on('populate', (tx) => {
      tx.table('children').bulkAdd(DEFAULT_CHILDREN);
    });
  }
}

export const db = new DiaryDB();

export const setMeta = (key: string, value: Meta['value']) => db.meta.put({ key, value });
export const deleteMeta = (key: string) => db.meta.delete(key);

export const newId = () =>
  (crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);

export async function saveEntry(e: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'> & Partial<Pick<Entry, 'id' | 'createdAt'>>) {
  const now = Date.now();
  const entry: Entry = { ...e, id: e.id ?? newId(), createdAt: e.createdAt ?? now, updatedAt: now };
  await db.entries.put(entry);
  return entry.id;
}

export const deleteEntry = (id: string) => db.entries.delete(id);

/** 브라우저가 저장공간을 임의로 지우지 않도록 요청 */
export async function requestPersist(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
