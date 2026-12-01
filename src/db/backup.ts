import { db, setMeta } from './db';
import { saveFile } from '../lib/save';
import type { Child, Entry, Meta } from './schema';

interface BackupFile {
  app: 'raon-chanwoo-diary';
  version: 1;
  exportedAt: string;
  children: Child[];
  entries: (Omit<Entry, 'photos'> & { photos: string[] })[];
  meta?: { key: string; value: number | string; blob?: boolean }[];
}

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

import { dataUrlToBlob } from '../lib/dataurl';

export async function exportBackup() {
  const children = await db.children.toArray();
  const entries = await db.entries.toArray();
  const meta = await db.meta.toArray();
  const out: BackupFile = {
    app: 'raon-chanwoo-diary',
    version: 1,
    exportedAt: new Date().toISOString(),
    children,
    entries: await Promise.all(entries.map(async (e) => ({ ...e, photos: await Promise.all(e.photos.map(blobToDataUrl)) }))),
    meta: await Promise.all(
      meta.map(async (m) => (m.value instanceof Blob ? { key: m.key, value: await blobToDataUrl(m.value), blob: true } : { key: m.key, value: m.value as number | string })),
    ),
  };
  const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
  const date = new Date().toISOString().slice(0, 10);
  const name = `성장일기-백업-${date}.json`;
  const r = await saveFile(blob, { name, asciiName: `growth-diary-backup-${date}.json`, description: '성장일기 백업', ext: '.json', mime: 'application/json' });
  if (r === 'cancelled') return -1;
  await setMeta('lastBackup', Date.now());
  return entries.length;
}

export async function importBackup(file: File): Promise<number> {
  const parsed = JSON.parse(await file.text()) as BackupFile;
  if (parsed.app !== 'raon-chanwoo-diary' || !Array.isArray(parsed.entries)) {
    throw new Error('성장일기 백업 파일이 아니에요.');
  }
  const entries: Entry[] = await Promise.all(
    parsed.entries.map(async (e) => ({ ...e, photos: await Promise.all(e.photos.map(dataUrlToBlob)) })),
  );
  const meta: Meta[] = await Promise.all(
    (parsed.meta ?? []).map(async (m) => ({ key: m.key, value: m.blob ? await dataUrlToBlob(String(m.value)) : m.value })),
  );
  await db.transaction('rw', [db.children, db.entries, db.meta], async () => {
    await db.children.bulkPut(parsed.children);
    await db.entries.bulkPut(entries);
    if (meta.length) await db.meta.bulkPut(meta);
  });
  return entries.length;
}
