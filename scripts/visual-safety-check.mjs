/* 화면 안전 회귀 검사 — 화면 전체 번쩍임이 초당 3회를 넘지 않는다 (WCAG 2.3.1).
 *
 *  1) 번쩍임 문(createFlashGate)이 실제로 빈도를 묶는다
 *  2) 화면 전체 오버레이를 켜는 코드는 전부 그 문을 지난다
 *  3) 화면 전체를 덮는 "반복" 애니메이션은 주기가 PULSE_MIN_PERIOD 이상이다
 *  4) 카메라 흔들림은 addShake 한 곳(상한 + 차분한 화면 가드)으로만 들어간다
 *  5) 차분한 화면(body.calm)이 반복 깜빡임을 전부 멈춘다
 *
 * 2~5 는 소스를 읽는 정적 검사다. 브라우저를 띄우지 않고 "누가 가드 없이 번쩍임을
 * 하나 더 넣었다"를 잡는 것이 목적이다. (constellation-defense 의 같은 이름 검사에서 가져옴) */
import fs from 'node:fs';
import {
  FLASH_MIN_INTERVAL, PULSE_MIN_PERIOD, SHAKE_CAP, createFlashGate, wantsCalm,
} from '../src/app/visual-safety.js';

const read = (p) => fs.readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const css = read('css/style.css').replace(/\/\*[\s\S]*?\*\//g, '');   // 주석 속 중괄호·선택자에 속지 않게
const ui = read('src/ui.js');
const renderer = read('src/gfx/renderer.js');
const fx = read('src/gfx/fx.js');

let failures = 0;
const check = (ok, msg) => {
  if (ok) console.log(`✅ ${msg}`);
  else { failures++; console.error(`❌ ${msg}`); }
};

/* 1) 문 — 60fps 로 5초 동안 매 프레임 두드려도 초당 3회를 넘지 않는다 */
{
  const gate = createFlashGate();
  const passed = [];
  for (let t = 0; t < 5000; t += 1000 / 60) if (gate.allow(t)) passed.push(t);
  let worst = 0;
  for (const t of passed) worst = Math.max(worst, passed.filter((u) => u >= t && u < t + 1000).length);
  check(worst <= 3, `번쩍임 문: 어느 1초 구간에도 ${worst}회 이하 (한도 3회)`);
  check(FLASH_MIN_INTERVAL >= 334, `번쩍임 최소 간격 ${FLASH_MIN_INTERVAL}ms ≥ 334ms`);
  check(createFlashGate().allow(0), '번쩍임 문: 첫 번쩍임은 통과한다');
}

/* 2) 화면 전체 오버레이(.on 을 붙여 번쩍이는 것)는 문을 지나야 한다 */
const FLASH_OVERLAYS = ['hitFlash', 'rarityFlash'];
for (const id of FLASH_OVERLAYS) {
  const methods = [...ui.matchAll(/\n  (\w+)\([^)]*\) \{\n([\s\S]*?)\n  \}/g)]
    .filter(([, , body]) => new RegExp(`this\\.el\\.${id}\\b`).test(body) && /classList\.add\('on'\)/.test(body));
  check(methods.length > 0 && methods.every(([, , body]) => /_flashAllowed\(\)/.test(body)),
    `#${id} 를 켜는 코드는 번쩍임 문을 지난다 (${methods.map((m) => m[1]).join(', ') || '없음'})`);
}

/* 3) 화면 전체를 덮는 요소의 반복 애니메이션 주기 */
const FULL_SURFACE = /(?:^|[\s>])(?:body|\.stage|#scene3d|#hitFlash|#rarityFlash|#lowHpVignette|#bossVignette)(?:[.:\[][^\s>]*)?$/;
let pulses = 0;
for (const [, sel, decl] of css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)) {
  const selectors = sel.split(',').map((s) => s.trim()).filter(Boolean);
  if (!selectors.some((s) => FULL_SURFACE.test(s))) continue;
  const anim = /animation\s*:\s*([^;]+)/.exec(decl)?.[1] || '';
  if (!/infinite/.test(anim)) continue;
  pulses++;
  const seconds = /([\d.]+)(m?s)\b/.exec(anim);
  const period = seconds ? Number(seconds[1]) / (seconds[2] === 'ms' ? 1000 : 1) : 0;
  check(period >= PULSE_MIN_PERIOD, `화면 전체 반복 깜빡임 주기 ${period}s ≥ ${PULSE_MIN_PERIOD}s — ${selectors.join(', ')}`);
}
check(pulses > 0, `화면 전체 반복 애니메이션 ${pulses}개를 찾아 검사했다`);
check(![...css.matchAll(/([^{}@]+)\{([^{}]*)\}/g)].some(([, sel, decl]) =>
  /^(?:body|\.stage|#scene3d)(?:[.:\[]\S*)?$/.test(sel.trim()) && /\b(?:animation|filter)\s*:/.test(decl)),
  '전장 자체(body · .stage · #scene3d)에는 animation/filter 를 걸지 않는다');

/* 4) 흔들림 */
const shakeWrites = [...(renderer + fx).matchAll(/this\.shake\s*=\s*([^;]+);/g)].map((m) => m[1]);
check(shakeWrites.every((v) => /^0$|Math\.max\(0, this\.shake - |this\.calm \? 0 : Math\.min\(SHAKE_CAP/.test(v.trim())),
  `카메라 흔들림은 addShake(상한 ${SHAKE_CAP} · 차분한 화면 가드)로만 커진다`);
check(SHAKE_CAP <= 0.8, `흔들림 상한 ${SHAKE_CAP} ≤ 0.8`);

/* 5) 차분한 화면 */
for (const sel of ['#lowHpVignette.on', '.stage.boss-great #bossVignette', '.stage.warning #bossVignette']) {
  const re = new RegExp(`body\\.calm ${sel.replace(/[.#]/g, '\\$&')}[^{}]*\\{[^{}]*animation:\\s*none`);
  check(re.test(css), `차분한 화면에서 ${sel} 깜빡임이 멈춘다`);
}
check(/_flashAllowed\(\) \{\s*if \(this\.calm\) return false;/.test(ui), '차분한 화면에서는 화면 전체 번쩍임이 없다');
const params = (q) => new URLSearchParams(q);
const media = (on) => () => ({ matches: on });
check(wantsCalm(params('calm=1'), media(false)) && !wantsCalm(params('calm=0'), media(true))
  && wantsCalm(params(''), media(true)) && !wantsCalm(params(''), media(false)),
  '차분한 화면 판정: ?calm 이 기기 설정보다 우선한다');

if (failures) { console.error(`\n❌ 화면 안전 검사 실패 ${failures}건`); process.exit(1); }
console.log('\n✅ 화면 안전 검사 통과');
