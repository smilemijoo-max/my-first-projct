import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../db/db';
import type { Child, Entry } from '../db/schema';

export function useChildren(): Child[] {
  return useLiveQuery(() => db.children.orderBy('order').toArray(), [], []) ?? [];
}

/** 최신순 전체 기록 */
export function useEntries(): Entry[] | undefined {
  return useLiveQuery(async () => {
    const all = await db.entries.orderBy('date').reverse().toArray();
    return all.sort((a, b) => (a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1));
  }, []);
}

/** 첫 화면 사진: 앱에서 고른 사진 → 없으면 배포에 포함된 hero.jpg → 없으면 null */
export function useHero() {
  const meta = useLiveQuery(() => db.meta.bulkGet(['heroPhoto', 'heroFocus']), [], undefined);
  const photo = meta?.[0]?.value instanceof Blob ? (meta[0].value as Blob) : undefined;
  const focus = typeof meta?.[1]?.value === 'number' ? (meta[1].value as number) : 44;
  const blobUrl = useBlobUrl(photo);
  const [fallback, setFallback] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    // 한 파일짜리 버전은 사진을 파일 안에 넣어둠 (window.__HERO__)
    const src = (window as { __HERO__?: string }).__HERO__ ?? `${import.meta.env.BASE_URL}hero.jpg`;
    const img = new Image();
    img.onload = () => setFallback(src);
    img.onerror = () => setFallback(null);
    img.src = src;
  }, []);
  const loading = meta === undefined || (!photo && fallback === undefined);
  return { url: blobUrl ?? (photo ? undefined : fallback ?? undefined), focus, custom: !!photo, loading };
}

export function useBlobUrl(blob?: Blob): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) return setUrl(undefined);
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}

export function useLocalState<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(() => {
    try {
      const s = localStorage.getItem(key);
      return s ? (JSON.parse(s) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch {
      /* 저장 불가 환경 무시 */
    }
  }, [key, v]);
  return [v, setV] as const;
}
