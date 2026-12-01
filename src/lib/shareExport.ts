import type { Child, Entry } from '../db/schema';
import { typeMeta } from '../db/schema';
import { resizeImage } from '../db/image';
import { detailLine } from '../components/EntryCard';
import { formatDate, formatMonth, monthKey } from './date';

/**
 * 가족에게 보낼 '보기 전용' 앨범을 HTML 파일 하나로 만든다.
 * 사진은 작게 줄여서 파일 안에 넣고, 스크립트 없이 열린다(카카오톡 등에서 받아 열기 쉬움).
 */
export interface ShareOptions {
  title: string;
  message: string;
  rangeLabel: string;
  includePhotos: boolean;
  coverPhoto?: Blob;
}

const esc = (s = '') => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const nl = (s = '') => esc(s).replace(/\n/g, '<br>');

const toDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

async function photoUrl(b: Blob, max: number) {
  return toDataUrl(await resizeImage(b, max, 0.78));
}

export async function buildShareHtml(entries: Entry[], kids: Child[], o: ShareOptions, onProgress?: (done: number, total: number) => void) {
  const kidById = new Map(kids.map((k) => [k.id, k]));
  const sorted = [...entries].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt));
  const totalPhotos = o.includePhotos ? sorted.reduce((n, e) => n + e.photos.length, 0) : 0;
  let done = 0;

  const badges = (ids: string[]) =>
    ids
      .map((id) => kidById.get(id))
      .filter(Boolean)
      .map((k) => `<span class="badge" style="background:${k!.color}">${esc(k!.name)}</span>`)
      .join('');

  // 말 모음
  const quotes = sorted.filter((e) => e.type === 'quote' && e.body);
  const quotesHtml = quotes.length
    ? `<section class="sec"><h2>아이들이 한 말</h2><div class="quotes">${quotes
        .map(
          (q) => `<figure class="quote"><blockquote>“${nl(q.body)}”</blockquote><figcaption>${badges(q.childIds)} ${esc(formatDate(q.date))}${
            q.data?.quote?.context ? ` · ${esc(q.data.quote.context)}` : ''
          }</figcaption></figure>`,
        )
        .join('')}</div></section>`
    : '';

  // 운동 기록 요약 (종목별 최고 기록)
  const sportGroups = new Map<string, Entry[]>();
  sorted.filter((e) => e.type === 'sport' && e.data?.sport?.value !== undefined).forEach((e) => {
    const s = e.data!.sport!;
    const key = `${e.childIds.join(',')}|${s.sport}|${s.event ?? ''}|${s.unit ?? ''}`;
    sportGroups.set(key, [...(sportGroups.get(key) ?? []), e]);
  });
  const sportRows = [...sportGroups.values()].map((list) => {
    const s = list[0].data!.sport!;
    const lower = s.unit === '초' || s.unit === '분';
    const vals = list.map((e) => e.data!.sport!.value!);
    const best = lower ? Math.min(...vals) : Math.max(...vals);
    const oldest = [...list].sort((a, b) => (a.date < b.date ? -1 : 1))[0].data!.sport!.value!;
    const diff = +(best - oldest).toFixed(2);
    const change = list.length > 1 && diff !== 0 ? `${diff > 0 ? '+' : ''}${diff}${s.unit ?? ''}` : '';
    return `<tr><td>${badges(list[0].childIds)}</td><td><b>${esc(s.sport)}</b> ${esc(s.event ?? '')}</td><td class="num"><b>${best}${esc(s.unit ?? '')}</b></td><td class="num">${list.length}번</td><td class="num">${esc(change)}</td></tr>`;
  });
  const sportHtml = sportRows.length
    ? `<section class="sec"><h2>운동 기록</h2><div class="table"><table><thead><tr><th>아이</th><th>종목</th><th class="num">최고 기록</th><th class="num">기록 횟수</th><th class="num">처음보다</th></tr></thead><tbody>${sportRows.join('')}</tbody></table></div></section>`
    : '';

  // 월별 기록
  const months = new Map<string, Entry[]>();
  sorted.forEach((e) => months.set(monthKey(e.date), [...(months.get(monthKey(e.date)) ?? []), e]));
  let timeline = '';
  for (const [mk, list] of months) {
    const cards: string[] = [];
    for (const e of list) {
      const m = typeMeta(e.type);
      let photos = '';
      if (o.includePhotos && e.photos.length) {
        const urls: string[] = [];
        for (const p of e.photos) {
          urls.push(await photoUrl(p, 1100));
          onProgress?.(++done, totalPhotos);
        }
        photos = `<div class="photos n${Math.min(urls.length, 3)}">${urls.map((u) => `<img src="${u}" alt="${esc(e.title || '사진')}" loading="lazy">`).join('')}</div>`;
      }
      const line = detailLine(e);
      const body =
        e.type === 'quote'
          ? `<blockquote class="q">“${nl(e.body)}”</blockquote>${e.data?.quote?.context ? `<p class="ctx">${esc(e.data.quote.context)}</p>` : ''}`
          : `${e.title ? `<h3>${esc(e.title)}</h3>` : ''}${line ? `<p class="line">${esc(line)}</p>` : ''}${e.body ? `<p>${nl(e.body)}</p>` : ''}`;
      cards.push(
        `<article class="card"><div class="meta"><span class="type" style="background:${m.color}">${m.emoji} ${esc(m.short)}</span>${badges(e.childIds)}<time>${esc(formatDate(e.date, false))}</time></div>${body}${photos}</article>`,
      );
    }
    timeline += `<section class="month"><h2>${esc(formatMonth(mk))}</h2>${cards.join('')}</section>`;
  }

  const cover = o.coverPhoto ? await photoUrl(o.coverPhoto, 1600) : '';
  const photoCount = totalPhotos;
  const names = kids.filter((k) => sorted.some((e) => e.childIds.includes(k.id))).map((k) => k.name);
  const made = formatDate(new Date().toISOString().slice(0, 10));

  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;900&display=swap">
<style>
:root{--paper:#FBF6EC;--card:#fff;--ink:#1C1917;--soft:#6E625A;--line:#E6DCCB;--accent:#E8402F;--butter:#F9E27D;--night:#1C1917;--cream:#FDF6E6;color-scheme:light}
@media (prefers-color-scheme:dark){:root{--paper:#1F1A17;--card:#2D2622;--ink:#F6EDE2;--soft:#BDAE9F;--line:#4A3F37;color-scheme:dark}}
*{box-sizing:border-box}
body{margin:0;background:var(--paper);color:var(--ink);font-family:'Noto Sans KR','Apple SD Gothic Neo','Malgun Gothic',system-ui,sans-serif;line-height:1.65;letter-spacing:-.015em;word-break:keep-all}
img{max-width:100%;display:block}
.cover{position:relative;min-height:${cover ? '72vh' : 'auto'};display:flex;align-items:flex-end;background:var(--night);color:var(--cream);overflow:hidden}
.cover img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 40%}
.cover::after{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(20,16,14,.75),rgba(20,16,14,0) 60%)}
.cover .in{position:relative;z-index:1;width:100%;max-width:820px;margin:0 auto;padding:${cover ? '0' : '56px'} 20px 40px}
.cover h1{font-size:clamp(40px,9vw,88px);font-weight:900;letter-spacing:-.06em;line-height:1;margin:0 0 12px}
.cover p{margin:0;opacity:.9;font-weight:500}
main{max-width:820px;margin:0 auto;padding:0 20px 64px}
.msg{margin:28px 0 0;padding:20px 22px;background:var(--butter);color:#1C1917;border-radius:20px;font-size:17px;font-weight:500}
.stats{display:grid;grid-template-columns:repeat(3,1fr);border-top:1.5px solid var(--ink);border-bottom:1.5px solid var(--ink);margin:28px 0 8px}
.stats div{padding:12px 4px;display:flex;flex-direction:column}
.stats div+div{border-left:1.5px solid var(--ink);padding-left:14px}
.stats b{font-size:30px;font-weight:900;letter-spacing:-.05em;line-height:1;font-variant-numeric:tabular-nums}
.stats span{font-size:13px;color:var(--soft);margin-top:4px}
h2{font-size:24px;font-weight:900;letter-spacing:-.045em;margin:40px 0 14px}
.quotes{display:grid;gap:12px}
.quote{margin:0;padding:18px 20px;background:var(--card);border:1.5px solid var(--line);border-radius:20px}
.quote blockquote{margin:0 0 8px;font-size:21px;font-weight:900;letter-spacing:-.04em;line-height:1.35}
.quote figcaption{font-size:13px;color:var(--soft)}
.table{overflow-x:auto;border:1.5px solid var(--line);border-radius:16px;background:var(--card)}
table{width:100%;border-collapse:collapse;font-size:15px}
th,td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--line);white-space:nowrap}
th{font-size:13px;color:var(--soft);font-weight:700}
tr:last-child td{border-bottom:0}
.num{text-align:right;font-variant-numeric:tabular-nums}
.month h2{position:sticky;top:0;z-index:2;background:var(--paper);padding:8px 0;margin:18px 0 6px;font-size:20px}
.card{background:var(--card);border:1.5px solid var(--line);border-radius:20px;padding:16px 18px;margin-bottom:14px}
.meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:8px}
.meta time{margin-left:auto;font-size:13px;color:var(--soft)}
.type,.badge{font-size:12.5px;font-weight:700;padding:2px 10px;border-radius:999px;color:#1C1917}
.card h3{margin:0 0 2px;font-size:19px;font-weight:900;letter-spacing:-.035em}
.card p{margin:6px 0 0}
.card .line{color:#3F7A2E;font-weight:700;margin-top:0}
.card .q{margin:4px 0 0;font-size:20px;font-weight:900;letter-spacing:-.04em;line-height:1.35}
.card .ctx{font-size:13px;color:var(--soft)}
.photos{display:grid;gap:8px;margin-top:12px}
.photos.n2{grid-template-columns:1fr 1fr}
.photos.n3{grid-template-columns:1fr 1fr 1fr}
.photos img{width:100%;border-radius:12px;background:var(--line)}
.photos.n2 img,.photos.n3 img{aspect-ratio:1;object-fit:cover;object-position:50% 25%}
.photos.n1 img{max-height:80vh;width:auto;margin:0 auto}
footer{margin-top:48px;font-size:13px;color:var(--soft);text-align:center}
@media print{.month h2{position:static}.card,.quote{break-inside:avoid}body{background:#fff}}
</style>
</head>
<body>
<header class="cover">${cover ? `<img src="${cover}" alt="">` : ''}<div class="in"><h1>${esc(o.title)}</h1><p>${esc(names.join(' · '))} · ${esc(o.rangeLabel)}</p></div></header>
<main>
${o.message.trim() ? `<p class="msg">${nl(o.message)}</p>` : ''}
<div class="stats"><div><b>${sorted.length}</b><span>기록</span></div><div><b>${quotes.length}</b><span>아이들이 한 말</span></div><div><b>${photoCount}</b><span>사진</span></div></div>
${quotesHtml}
${sportHtml}
<h2 style="margin-bottom:0">하루하루</h2>
${timeline}
<footer>${esc(made)}에 성장일기에서 만든 보기 전용 앨범이에요.</footer>
</main>
</body>
</html>`;
}
