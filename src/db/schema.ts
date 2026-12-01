/** 앱 설정. heroPhoto: Blob, heroFocus: 0~100 (사진 세로 위치) */
export interface Meta {
  key: string;
  value: Blob | number | string;
}

export type EntryType = 'daily' | 'quote' | 'strength' | 'sport' | 'academic' | 'artwork' | 'photo';

export interface Child {
  id: string;
  name: string;
  birthDate?: string; // YYYY-MM-DD
  grade?: string; // 예: 초등 3학년
  color: string;
  sport?: string; // 대표 운동
  order: number;
}

export interface SportData {
  sport: string; // 수영, 축구 …
  event?: string; // 자유형 50m, 리그 경기 …
  value?: number; // 기록값
  unit?: string; // 초, 골, 개, m …
}

export interface AcademicData {
  kind: string; // 성적, 상장, 선생님 말씀, 독서, 기타
  term?: string; // 3학년 1학기
  subject?: string;
  score?: string;
}

export interface EntryData {
  sport?: SportData;
  academic?: AcademicData;
  strength?: { category: string };
  quote?: { context?: string };
  artwork?: { kind: string };
}

export interface Entry {
  id: string;
  childIds: string[];
  date: string; // YYYY-MM-DD
  type: EntryType;
  title?: string;
  body?: string;
  photos: Blob[];
  tags: string[];
  data?: EntryData;
  createdAt: number;
  updatedAt: number;
}

export interface TypeMeta {
  type: EntryType;
  label: string;
  short: string;
  emoji: string;
  color: string;
  hint: string;
}

export const TYPES: TypeMeta[] = [
  { type: 'daily', label: '오늘 있었던 일', short: '하루', emoji: '🌤️', color: '#FFC94A', hint: '오늘 아이에게 어떤 일이 있었나요?' },
  { type: 'quote', label: '아이가 한 말', short: '한마디', emoji: '💬', color: '#8EC9F0', hint: '잊고 싶지 않은 말이나 대화를 적어요' },
  { type: 'strength', label: '강점 발견', short: '강점', emoji: '⭐', color: '#FF9F6B', hint: '아이의 멋진 모습을 발견했나요?' },
  { type: 'sport', label: '운동 기록', short: '운동', emoji: '🏅', color: '#7CC36A', hint: '수영, 축구 등 운동 성장 기록' },
  { type: 'academic', label: '학업 기록', short: '학업', emoji: '📚', color: '#B79CF2', hint: '성적, 상장, 선생님 말씀, 독서' },
  { type: 'artwork', label: '작품·일기', short: '작품', emoji: '🎨', color: '#F27BA6', hint: '그림, 만들기, 일기, 글쓰기' },
  { type: 'photo', label: '성장 사진', short: '사진', emoji: '📸', color: '#E8402F', hint: '오늘의 모습을 사진으로 남겨요' },
];

export const typeMeta = (t: EntryType) => TYPES.find((m) => m.type === t)!;

export const STRENGTH_CATEGORIES = ['끈기', '배려', '용기', '창의력', '호기심', '책임감', '유머', '리더십', '집중력', '공감', '도전', '성실'];
export const ACADEMIC_KINDS = ['성적', '상장', '선생님 말씀', '독서', '숙제·프로젝트', '기타'];
export const ARTWORK_KINDS = ['그림', '만들기', '일기', '글쓰기', '음악', '기타'];
export const SPORT_UNITS = ['초', '분', 'm', '골', '도움', '개', '회', '점'];

export const CHILD_COLORS = ['#FF8A73', '#5CC8B0', '#FFC94A', '#8EC9F0', '#B79CF2', '#F27BA6', '#7CC36A'];

export const DEFAULT_CHILDREN: Child[] = [
  { id: 'raon', name: '라온', color: '#FF8A73', sport: '수영', order: 0 },
  { id: 'chanwoo', name: '찬우', color: '#5CC8B0', sport: '축구', order: 1 },
];
