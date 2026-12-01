import { db, newId } from './db';
import type { Entry } from './schema';
import { dataUrlToBlob } from '../lib/dataurl';

export const DEMO_TAG = '예시';

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 둘러보기용 예시 기록. 모두 '예시' 태그가 붙어 있어서 한 번에 지울 수 있다. */
export async function seedDemo() {
  const kids = await db.children.orderBy('order').toArray();
  const a = kids[0]?.id ?? 'raon';
  const b = kids[1]?.id ?? kids[0]?.id ?? 'chanwoo';
  let photo: Blob | undefined;
  const hero = (window as { __HERO__?: string }).__HERO__;
  try {
    if (hero) photo = dataUrlToBlob(hero);
  } catch {
    photo = undefined; // 사진 없이도 예시는 넣는다
  }

  const now = Date.now();
  const E = (p: Partial<Entry> & Pick<Entry, 'type' | 'childIds' | 'date'>, i: number): Entry => ({
    id: newId(), photos: [], title: '', body: '', ...p, tags: [DEMO_TAG, ...(p.tags ?? [])], createdAt: now - i * 1000, updatedAt: now,
  });
  const list: Entry[] = [
    E({ type: 'quote', childIds: [a], date: daysAgo(0), body: '엄마, 피자는 동그란데 왜 세모로 먹어?', data: { quote: { context: '런던 피자집에서' } } }, 0),
    E({ type: 'daily', childIds: [b], date: daysAgo(0), title: '축구 첫 골!', body: '학교 축구부에서 처음으로 골을 넣었다고 신나서 뛰어왔다. 저녁 내내 그 장면을 다시 보여줬다.' }, 1),
    E({ type: 'strength', childIds: [a], date: daysAgo(1), title: '수영 연습 30바퀴 완주', body: '힘들다고 하면서도 끝까지 해냈다.', data: { strength: { category: '끈기' } } }, 2),
    E({ type: 'strength', childIds: [b], date: daysAgo(2), title: '친구 신발끈을 묶어줌', data: { strength: { category: '배려' } } }, 3),
    E({ type: 'strength', childIds: [b], date: daysAgo(9), title: '처음 보는 친구에게 먼저 말 걸기', data: { strength: { category: '용기' } } }, 4),
    E({ type: 'quote', childIds: [b], date: daysAgo(3), body: '누나는 수영할 때 진짜 물고기 같아!', data: { quote: { context: '수영 대회 보러 가서' } } }, 5),
    E({ type: 'quote', childIds: [a, b], date: daysAgo(12), body: '우리 둘이 합치면 무적이야.', data: { quote: { context: '잠들기 전에' } } }, 6),
    E({ type: 'academic', childIds: [b], date: daysAgo(4), title: '받아쓰기 100점', data: { academic: { kind: '성적', term: '2학년 2학기', subject: '국어', score: '아주 잘함' } } }, 7),
    E({ type: 'academic', childIds: [a], date: daysAgo(20), title: '독서 감상문 상', data: { academic: { kind: '상장', term: '4학년 2학기', subject: '국어', score: '우수상' } } }, 8),
    E({ type: 'artwork', childIds: [a], date: daysAgo(6), title: '우리 가족 피자 파티 그림', body: '크레용으로 피자 위에 가족 얼굴을 그렸다.', data: { artwork: { kind: '그림' } } }, 9),
    ...[[90, 58.2], [60, 55.1], [25, 53.4], [3, 52.3]].map(([d, v], i) =>
      E({ type: 'sport', childIds: [a], date: daysAgo(d), title: i === 3 ? '자유형 50m 개인 최고 기록!' : '', data: { sport: { sport: '수영', event: '자유형 50m', value: v, unit: '초' } } }, 10 + i)),
    ...[[40, 0], [26, 1], [12, 1], [0, 2]].map(([d, v], i) =>
      E({ type: 'sport', childIds: [b], date: daysAgo(d), title: v ? `${v}골` : '첫 경기', data: { sport: { sport: '축구', event: '학교 리그', value: v, unit: '골' } } }, 20 + i)),
  ];
  if (photo) list.push(E({ type: 'photo', childIds: [a, b], date: daysAgo(5), title: '프랑코 만카에서 피자 데이', photos: [photo], tags: ['런던'] }, 30));
  await db.entries.bulkPut(list);
  return list.length;
}

export async function clearDemo() {
  const ids = (await db.entries.toArray()).filter((e) => e.tags.includes(DEMO_TAG)).map((e) => e.id);
  await db.entries.bulkDelete(ids);
  return ids.length;
}

export async function hasDemo() {
  return (await db.entries.toArray()).some((e) => e.tags.includes(DEMO_TAG));
}
