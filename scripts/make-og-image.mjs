/* 링크 미리보기 그림(og-image.png, 1200×630)을 다시 만든다 — `node scripts/make-og-image.mjs`
 *
 * 카카오톡 · 메신저가 play.metah.dev 링크를 펼칠 때, 그리고 카카오 공유 카드(src/app/share.js)가
 * 쓰는 그림이다. 미리보기 봇은 페이지를 실행하지 않으므로 그림 파일이 따로 있어야 한다 —
 * 게임 안에는 이미지 파일이 하나도 없지만(전부 절차 생성) 이 한 장만 예외다.
 *
 * 만드는 법: 실제 게임을 데모로 돌려 전장을 찍고(그래서 그림이 게임과 어긋나지 않는다),
 * 왼쪽에 제목 판을 붙인다. 먼저 `npm run build` 와 `npm run serve` 를 켜 둘 것.
 * Playwright 가 필요하다 (저장소 의존성이 아니다 — 쓸 때만 전역으로).
 */
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.env.OG_BASE || `http://localhost:${process.env.PORT || 8642}/`;

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  /* ① 전장 — 데모 봇이 용사를 몇 명 깔고 몬스터가 길에 들어온 순간 */
  const game = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  await game.goto(`${BASE}?demo=gosu&mute&lang=ko&decor=on`, { waitUntil: 'load' });
  await game.addStyleTag({ content: '#demoBar,#toasts,#bossWarnBanner,#bossBanner,#bossBar,#comboChip,#champChip,#waveInfo,#coachChip,#placeBar,#revealCard,#wavePreview,#waveBtn{display:none!important}' });
  /* 데모 봇은 몬스터를 금방 잡아서 길이 붐비는 순간이 짧다 — 2분 동안 지켜보며
   * 몬스터가 가장 많던 순간을 남긴다 (5마리 넘게 보이면 바로 멈춘다). */
  let shot = null, most = -1;
  for (const until = Date.now() + 120000; Date.now() < until && most < 5;) {
    await game.waitForTimeout(300);
    const n = await game.evaluate(() => (window.__game && __game.state.phase === 'wave') ? __game.state.enemies.length : -1);
    if (n > most) { most = n; shot = await game.locator('#scene3d').screenshot({ type: 'png' }); }
  }
  if (!shot) throw new Error('no battle frame');

  /* ② 제목 판 + 전장 */
  const card = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const img = `data:image/png;base64,${shot.toString('base64')}`;
  await card.setContent(`<!DOCTYPE html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&display=swap">
<style>
  body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:Jua,sans-serif;background:#1c2b4a}
  .shot{position:absolute;inset:0 0 0 360px;background:url(${img}) center/cover}
  .fade{position:absolute;inset:0;background:linear-gradient(90deg,#1c2b4a 0,#1c2b4a 330px,rgba(28,43,74,.85) 420px,rgba(28,43,74,0) 640px)}
  .txt{position:absolute;left:56px;top:0;bottom:0;width:560px;display:flex;flex-direction:column;justify-content:center;color:#fff}
  .castle{font-size:84px;line-height:1}
  h1{margin:18px 0 6px;font-size:76px;font-weight:400;color:#ffd93d;letter-spacing:-1px;text-shadow:0 4px 0 #0005}
  p{margin:6px 0;font-size:36px;color:#e8f1ff}
  .tag{margin-top:26px;display:inline-block;align-self:flex-start;padding:10px 22px;border-radius:999px;background:#ffd93d;color:#1c2b4a;font-size:30px}
</style></head><body>
<div class="shot"></div><div class="fade"></div>
<div class="txt"><div class="castle">🏰</div><h1>용사 수학 디펜스</h1>
<p>수학을 풀면 용사가 강해져요</p><p>초등 3~6학년 · 설치 없이 무료</p>
<span class="tag">play.metah.dev</span></div></body></html>`, { waitUntil: 'networkidle' });
  await card.evaluate(() => document.fonts.ready);
  await card.screenshot({ path: path.join(ROOT, 'og-image.png'), type: 'png' });
  console.log('og-image.png 를 만들었습니다');   // i18n-ok — 개발 도구 메시지
} finally {
  await browser.close();
}
