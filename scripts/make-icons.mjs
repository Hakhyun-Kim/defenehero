/* 홈 화면 아이콘 만들기 — `node scripts/make-icons.mjs`
 *
 * 원본은 icons/icon.svg 하나다. 손으로 그린 PNG 를 따로 두면 언젠가 둘이 어긋나므로
 * PNG 는 전부 이 스크립트가 SVG 에서 찍어 내고, 결과물을 커밋한다
 * (GitHub Pages 는 빌드 없이 저장소를 그대로 서빙한다).
 *
 * 왜 PNG 가 필요한가: 안드로이드 크롬은 manifest 에 192·512 PNG 가 있어야 설치를 띄우고,
 * iOS 사파리는 apple-touch-icon 에 SVG 를 받지 않는다.
 *
 * maskable 은 알맹이를 줄여 찍는다 — 안드로이드가 기기마다 원·물방울로 잘라 내는데
 * 안전한 곳은 가운데 지름 80% 원뿐이라, 그대로 찍으면 성 모서리가 잘린다.
 * 하늘·언덕은 가장자리까지 꽉 채워 두어야 잘려도 빈 테두리가 안 보인다.
 *
 * Playwright(Chromium)로 찍는다 — 개발 도구라 package.json 의존성에는 넣지 않는다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const svg = fs.readFileSync(path.join(ROOT, 'icons/icon.svg'), 'utf8');
const maskable = svg.replace('<g id="art">',
  '<g id="art" transform="translate(256 262) scale(0.84) translate(-256 -256)">');

const jobs = [
  { out: 'icons/icon-192.png', size: 192, src: svg },
  { out: 'icons/icon-512.png', size: 512, src: svg },
  { out: 'icons/maskable-512.png', size: 512, src: maskable },
  /* iOS 는 투명 부분을 검게 칠하고 모서리는 스스로 둥글린다 — 꽉 찬 정사각형으로 준다 */
  { out: 'icons/apple-touch-icon.png', size: 180, src: svg },
];

const browser = await chromium.launch();
try {
  for (const { out, size, src } of jobs) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    const html = `<html><body style="margin:0">${src.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`;
    await page.setContent(html);
    await page.screenshot({ path: path.join(ROOT, out), omitBackground: false });
    await page.close();
    console.log('wrote', out);
  }
} finally {
  await browser.close();
}
