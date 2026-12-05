/* =====================================================
 * 폰 화면 점검 — `npm run mobile:check`
 *
 * UI·게임을 고치면 커밋 전에 돌린다 (CLAUDE.md "모바일 필수"). 실제 브라우저(Chromium)를
 * 폰처럼(터치 · 모바일 뷰포트 · 안드로이드/아이폰 UA) 띄워서, 아이들이 쓰는 작은 화면에서
 * 실제로 "보이고 눌리는지"를 본다. 사람이 스크린샷을 눈으로 볼 수 있게 mobile-shots/ 에 남긴다.
 *
 * 잡으려는 것 (전부 실제로 있었던 일이다):
 *   · 가로 넘침 — 요소 하나만 화면 밖으로 나가도 폰 브라우저는 페이지 전체를 그 폭에 맞춰
 *     축소한다. 360px 세로에서 제목 줄이 389px 로 넘쳐 화면 전체가 20% 작아졌었다.
 *   · 가려진 버튼 — 보이는데 안 눌리는 버튼. 가로 배치에서 웨이브 시작 버튼 위에 배치 안내 바가
 *     덮여 있어서 손가락이 바를 눌렀다. 그래서 크기만 보지 않고 버튼 한가운데를 실제로 누른다.
 *   · 손가락보다 작은 버튼 — 주요 버튼은 32px 이상.
 *
 * Playwright 는 개발 도구라 package.json 의존성에 넣지 않는다 (CI 에는 브라우저가 없다).
 * 없으면 설치 방법을 알려 주고 끝낸다.
 * ===================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'mobile-shots');
const require = createRequire(import.meta.url);

let chromium, devices;
try { ({ chromium, devices } = require('playwright')); }
catch {
  console.error('playwright 가 없습니다 — npm i -D playwright && npx playwright install chromium');   // i18n-ok — 개발 도구 메시지
  process.exit(2);
}

const ANDROID_UA = 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36';
/* 세로 360x640 은 지침의 최소 화면, 390x844 는 요즘 흔한 폰. 가로는 둘을 눕힌 것 */
const SIZES = [[360, 640], [640, 360], [390, 844], [844, 390]];
const LANGS = ['ko', 'en'];
const MIN_TAP = 32;

let fails = 0;
const ok = (name, cond, detail = '') => {
  if (!cond) fails++;
  console.log(`${cond ? '✅' : '❌'} ${name}${!cond && detail ? ` — ${detail}` : ''}`);
};

/* 앱을 띄울 서버 — 개발 서버를 그대로 쓴다. 다른 세션과 안 겹치게 빈 포트를 고른다 */
const port = 9300 + Math.floor(Math.random() * 500);
const server = spawn(process.execPath, [path.join(ROOT, 'scripts/serve.mjs')], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));
const BASE = `http://localhost:${port}/?mute&nosw&rafshim`;

fs.mkdirSync(SHOTS, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

/* 브라우저 안에서 — 화면 밖으로 나간 요소와, 버튼 한가운데를 누르면 무엇이 받는지 */
function probe(ids) {
  const W = innerWidth, H = innerHeight;
  const over = [];
  for (const e of document.querySelectorAll('body *')) {
    const b = e.getBoundingClientRect();
    if (b.width > 0 && b.right > W + 1 && !e.closest('.hidden') && getComputedStyle(e).position !== 'fixed') {
      over.push(`${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}${e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : ''} (${Math.round(b.right)}px)`);
    }
  }
  const btn = {};
  for (const id of ids) {
    const e = document.getElementById(id);
    if (!e || e.closest('.hidden')) { btn[id] = null; continue; }
    const b = e.getBoundingClientRect();
    const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
    const inView = b.width > 0 && b.left >= -1 && b.right <= W + 1 && b.top >= -1 && b.bottom <= H + 1;
    const hit = inView ? document.elementFromPoint(cx, cy) : null;
    btn[id] = { w: Math.round(b.width), h: Math.round(b.height), inView, covered: hit && !e.contains(hit) ? (hit.id || hit.className || hit.tagName) : '' };
  }
  return { docW: document.documentElement.scrollWidth, W, over: over.slice(0, 6), btn };
}

async function closeStory(p) {
  for (let i = 0; i < 12 && await p.$('#storyModal:not(.hidden)'); i++) {
    await p.tap('#storyNext').catch(() => {});
    await p.waitForTimeout(150);
  }
}

try {
  for (const lang of LANGS) for (const [w, h] of SIZES) {
    const tag = `${lang} ${w}x${h}`;
    const ctx = await browser.newContext({
      viewport: { width: w, height: h }, hasTouch: true, isMobile: true, userAgent: ANDROID_UA,
      locale: lang === 'ko' ? 'ko-KR' : 'en-US', deviceScaleFactor: 1,
    });
    const p = await ctx.newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.goto(BASE);
    await p.waitForTimeout(1800);
    await closeStory(p);

    const a = await p.evaluate(probe, ['waveBtn', 'summonBtn', 'optBtn']);
    ok(`${tag} 가로 넘침 없음`, a.docW <= a.W && !a.over.length, `문서 폭 ${a.docW}px / ${a.W}px: ${a.over.join(', ')}`);
    for (const [id, r] of Object.entries(a.btn)) {
      ok(`${tag} #${id} 보이고 눌림`, r && r.inView && !r.covered && r.w >= MIN_TAP && r.h >= MIN_TAP,
        r ? `${r.w}x${r.h} 화면안=${r.inView} 덮개=${r.covered}` : '숨겨짐');
    }
    await p.screenshot({ path: path.join(SHOTS, `${lang}-${w}x${h}-start.png`) });

    /* 손가락으로 소환 → 벤치가 늘어야 한다 */
    const before = await p.evaluate(() => __game.state.bench.length);
    await p.tap('#summonBtn');
    await p.waitForTimeout(300);
    ok(`${tag} 소환 버튼 탭 → 벤치 +1`, await p.evaluate(() => __game.state.bench.length) === before + 1);

    /* 설정 모달 — 열리고, 넘치지 않고, 닫힌다 */
    await p.tap('#optBtn');
    await p.waitForTimeout(300);
    const o = await p.evaluate(probe, ['optClose']);
    ok(`${tag} 설정 창 넘침 없음`, o.docW <= o.W && !o.over.length, o.over.join(', '));
    await p.screenshot({ path: path.join(SHOTS, `${lang}-${w}x${h}-settings.png`) });
    await p.$eval('#optClose', (e) => e.scrollIntoView({ block: 'center' }));
    await p.tap('#optClose');
    ok(`${tag} 설정 창 닫힘`, await p.$eval('#optModal', (e) => e.classList.contains('hidden')));

    /* 웨이브 시작 — 탭으로 전투가 시작돼야 한다 */
    await p.tap('#waveBtn');
    await p.waitForTimeout(400);
    ok(`${tag} 웨이브 시작 버튼 탭 → 전투`, await p.evaluate(() => __game.state.phase) === 'wave');
    await p.waitForTimeout(1500);
    const c = await p.evaluate(probe, []);
    ok(`${tag} 전투 중 넘침 없음`, c.docW <= c.W && !c.over.length, c.over.join(', '));
    await p.screenshot({ path: path.join(SHOTS, `${lang}-${w}x${h}-wave.png`) });

    ok(`${tag} 스크립트 오류 없음`, !errs.length, errs.slice(0, 2).join(' | '));
    await ctx.close();
  }

  /* 아이폰 사파리 — "홈 화면에 추가" 안내가 열리고 닫힌다 (사파리는 설치 창을 코드로 못 띄운다) */
  {
    const ctx = await browser.newContext({ ...devices['iPhone SE'], locale: 'ko-KR', deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    await p.goto(BASE);
    await p.waitForTimeout(1800);
    await closeStory(p);
    ok('iPhone SE 설치 버튼 보임', !(await p.$eval('#installBtn', (e) => e.classList.contains('hidden'))));
    await p.tap('#optBtn');
    await p.$eval('#installBtn', (e) => e.scrollIntoView({ block: 'center' }));
    await p.tap('#installBtn');
    await p.waitForTimeout(300);
    ok('iPhone SE 홈 화면 안내 열림', !(await p.$eval('#installModal', (e) => e.classList.contains('hidden'))));
    await p.screenshot({ path: path.join(SHOTS, 'ios-install.png') });
    await p.tap('#installClose');
    ok('iPhone SE 홈 화면 안내 닫힘', await p.$eval('#installModal', (e) => e.classList.contains('hidden')));
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}

console.log(`\n스크린샷: ${path.relative(ROOT, SHOTS)}/`);   // i18n-ok — 개발 도구 메시지
if (fails) { console.log(`❌ ${fails}개 실패`); process.exit(1); }   // i18n-ok
console.log('✅ 폰 화면 점검 통과');   // i18n-ok
