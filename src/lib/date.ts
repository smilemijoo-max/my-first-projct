const pad = (n: number) => String(n).padStart(2, '0');

export const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

export function formatDate(s: string, withYear = true) {
  const [y, m, d] = s.split('-').map(Number);
  const wd = WEEK[new Date(y, m - 1, d).getDay()];
  return withYear ? `${y}년 ${m}월 ${d}일 (${wd})` : `${m}월 ${d}일 (${wd})`;
}

export const monthKey = (s: string) => s.slice(0, 7);
export function formatMonth(k: string) {
  const [y, m] = k.split('-').map(Number);
  return `${y}년 ${m}월`;
}

export function ageText(birth?: string) {
  if (!birth) return '';
  const b = new Date(birth);
  const n = new Date();
  let age = n.getFullYear() - b.getFullYear();
  if (n.getMonth() < b.getMonth() || (n.getMonth() === b.getMonth() && n.getDate() < b.getDate())) age--;
  return `만 ${age}세`;
}

export function daysSince(birth?: string) {
  if (!birth) return 0;
  return Math.floor((Date.now() - new Date(birth).getTime()) / 86400000);
}
