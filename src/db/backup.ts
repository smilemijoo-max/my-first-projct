import { db, setMeta } from './db';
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
  const done = async () => {
    await setMeta('lastBackup', Date.now());
    return entries.length;
  };

  // 1) 크롬·엣지(컴퓨터): '다른 이름으로 저장' 창에서 폴더를 고른다
  const picker = (window as { showSaveFilePicker?: (o: object) => Promise<FileSystemFileHandle> }).showSaveFilePicker;
  if (picker && !/Android|iPhone|iPad/i.test(navigator.userAgent)) {
    try {
      const handle = await picker({ suggestedName: name, types: [{ description: '성장일기 백업', accept: { 'application/json': ['.json'] } }] });
      const w = await handle.createWritable();
      await w.write(blob);
      await w.close();
      return done();
    } catch (err) {
      if ((err as DOMException).name === 'AbortError') return -1;
      // 창을 띄울 수 없는 곳이면 아래 방법으로
    }
  }

  // 2) 휴대폰: 공유 시트(파일 저장, 카카오톡, 드라이브 등)
  const file = new File([blob], name, { type: 'application/json' });
  if (/Android|iPhone|iPad/i.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return done();
    } catch (err) {
      if ((err as DOMException).name === 'AbortError') return -1;
    }
  }

  // 3) 그 밖: 바로 내려받기 (한글 이름이 무시되는 브라우저가 있어 영문 이름)
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `growth-diary-backup-${date}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return done();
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
