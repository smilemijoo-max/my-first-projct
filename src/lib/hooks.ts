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
