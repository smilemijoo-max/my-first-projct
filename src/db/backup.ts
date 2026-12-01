import { db } from './db';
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

const dataUrlToBlob = async (u: string) => (await fetch(u)).blob();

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
  const name = `성장일기-백업-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([blob], name, { type: 'application/json' });
  // 휴대폰에서는 공유 시트(파일 저장, 카카오톡, 드라이브 등)로 보내기
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return entries.length;
    } catch (err) {
      if ((err as DOMException).name === 'AbortError') return -1;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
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
