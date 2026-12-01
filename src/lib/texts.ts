import { useLiveQuery } from 'dexie-react-hooks';
import { db, setMeta } from '../db/db';

/** 첫 화면에 쓰이는 문구. 설정 → 첫 화면 문구에서 바꿀 수 있다. */
export interface HomeTexts {
  marquee: string[]; // 맨 위 띠에 흐르는 문구
  marqueeRecent: boolean; // 최근 기록도 띠에 보여줄지
  wordmark: string; // 큰 글자 (비우면 아이 이름)
  tagline1: string; // 아래 문장 첫 줄
  tagline2: string; // 둘째 줄 (바뀌는 단어 앞)
  words: string[]; // 바뀌는 단어
  button: string; // 버튼 글자
}

export const DEFAULT_TEXTS: HomeTexts = {
  marquee: ['오늘 있었던 일을 한 줄만 남겨도 충분해요', '아이가 한 말은 금방 잊혀요, 바로 적어두세요', '강점을 발견하면 성장 노트 스티커판에 붙어요'],
  marqueeRecent: false,
  wordmark: '',
  tagline1: '오늘도 한 뼘 더 자란',
  tagline2: '우리의',
  words: ['하루', '한마디', '용기', '꿈', '발자국'],
  button: '기록하기',
};

export function parseTexts(raw: unknown): HomeTexts {
  try {
    const v = typeof raw === 'string' ? (JSON.parse(raw) as Partial<HomeTexts>) : {};
    return { ...DEFAULT_TEXTS, ...v };
  } catch {
    return DEFAULT_TEXTS;
  }
}

export function useTexts(): HomeTexts {
  return useLiveQuery(async () => parseTexts((await db.meta.get('texts'))?.value), [], DEFAULT_TEXTS);
}

export const saveTexts = (t: HomeTexts) => setMeta('texts', JSON.stringify(t));
