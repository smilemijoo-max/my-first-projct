// dist-single 빌드 결과를 HTML 파일 하나로 합친다.
// 사용: node scripts/single-file.mjs [첫화면사진.jpg] [출력.html]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'dist-single';
const [heroPath, out = join(dir, '성장일기.html')] = process.argv.slice(2);
let html = readFileSync(join(dir, 'index.html'), 'utf8');
const assets = readdirSync(join(dir, 'assets'));

for (const f of assets.filter((f) => f.endsWith('.css'))) {
  const css = readFileSync(join(dir, 'assets', f), 'utf8');
  html = html.replace(new RegExp(`<link[^>]*href="\\./assets/${f}"[^>]*>`), () => `<style>${css}</style>`);
}
for (const f of assets.filter((f) => f.endsWith('.js'))) {
  const js = readFileSync(join(dir, 'assets', f), 'utf8').replaceAll('</script', '<\\/script');
  html = html.replace(new RegExp(`<script[^>]*src="\\./assets/${f}"[^>]*></script>`), () => '');
  html = html.replace('</body>', () => `<script type="module">${js}</script>\n</body>`);
}
// 아이콘도 파일 안에 넣기
const icon = readFileSync(join(dir, 'icons', 'icon.svg')).toString('base64');
html = html.replace(/<link rel="icon"[^>]*>/, `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${icon}" />`);
html = html.replace(/<link rel="apple-touch-icon"[^>]*>\n?/, '');
if (heroPath) {
  const hero = readFileSync(heroPath).toString('base64');
  html = html.replace('</head>', () => `<script>window.__HERO__="data:image/jpeg;base64,${hero}"</script>\n</head>`);
}
writeFileSync(out, html);
console.log(`만들었어요: ${out} (${(html.length / 1024).toFixed(0)}KB)`);
