import Dexie, { type DexieOptions, type Table } from 'dexie';
import { DEFAULT_CHILDREN, type Child, type Entry, type Meta } from './schema';

class DiaryDB extends Dexie {
  children!: Table<Child, string>;
  entries!: Table<Entry, string>;
  meta!: Table<Meta, string>;

  constructor(options?: DexieOptions) {
    super('raon-chanwoo-diary', options);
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

/**
 * 앱이 그리기 전에 initDb()로 정해진다.
 * 브라우저 저장소가 막힌 곳(일부 미리보기 창, 파일로 연 Safari 등)에서는
 * 메모리 저장소로 바꿔서 앱이 멈추지 않게 한다. 이때는 새로고침하면 기록이 사라진다.
 */
export let db: DiaryDB;
export let memoryMode = false;

export async function initDb() {
  try {
    const real = new DiaryDB();
    await Promise.race([real.open(), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))]);
    db = real;
  } catch (err) {
    console.warn('브라우저 저장소를 쓸 수 없어 미리보기 모드로 열어요:', err);
    const { indexedDB, IDBKeyRange } = await import('fake-indexeddb');
    db = new DiaryDB({ indexedDB, IDBKeyRange });
    await db.open();
    memoryMode = true;
  }
  return db;
}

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
