/* =====================================================
 * 영어판 검사 — 영어 화면에 한국어가 새지 않는가 (npm run i18n:check)
 *
 *   ① 소스: 화면 글자가 될 한글 문자열은 tr(ko, en) 의 첫 인자 안에만 있다.
 *           tr 의 영어 쪽에 한글이 섞이지 않았다 (복사만 해 놓고 안 고친 흔적).
 *   ② index.html: 고정 글자 조각마다 영어가 있다 (app/i18n-dom.js 의 표).
 *   ③ 이야기: 한국어·영어 표가 같은 열쇠·같은 줄 수·같은 {name} 자리를 가진다.
 *   ④ 데이터: 영어로 켠 Node 에서 밸런스 이름·설명·업적·판 기억·길 압박 글자에 한글이 없다.
 *   ⑤ 수학 문제: 영어로 켠 Node 에서 학년·난이도마다 문제·힌트·유형 이름에 한글이 없다.
 *
 * 데이터 표는 import 순간에 언어가 정해진다 — 그래서 ④⑤는 DEFENEHERO_LANG=en 인
 * 자식 프로세스에서 돈다(같은 프로세스에서 setLocale 로는 이미 늦다).
 * ===================================================== */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { leaksIn, hangulInEnglish } from './i18n-scan.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HANGUL = /[ᄀ-ᇿ㄰-㆏가-힣]/;
let fails = 0;
const ok = (name, cond, detail = '') => {
  console.log(`${cond ? '✅' : '❌'} ${name}${cond || !detail ? '' : `\n   ${detail}`}`);
  if (!cond) fails++;
};

if (process.argv[2] === '--child') { await child(); process.exit(0); }

/* ---------- ① 소스 ---------- */
/* 한국어·영어 표를 나란히 둔 파일은 ③ 과 ② 가 따로 맞춰 본다 */
const PARALLEL = new Set(['src/story.js', 'src/app/i18n-dom.js']);
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(d =>
  d.isDirectory() ? walk(path.join(dir, d.name)) : d.name.endsWith('.js') ? [path.join(dir, d.name)] : []);
const files = walk(path.join(ROOT, 'src')).map(f => path.relative(ROOT, f))
  .filter(f => !f.startsWith('src/analytics.config'));
/* 수학 문제 생성기는 영어 문장을 붙이는 중이다 — 붙기 전까지는 ⑤ 가 ⏳ 로 알린다 */
const PENDING = (f) => !MATH_EN && (f.startsWith('src/mathgen/') || f === 'src/math.js');
const MATH_EN = ((await import('../src/math.js')).LANGS || []).includes('en');
/* 사전(T)의 열쇠는 한국어 그대로 둔다 — 수학 유형 이름처럼 기록 열쇠로도 쓰이는 낱말이다.
 * 생성기를 import 하면 그 사전이 채워지므로, 사전에 영어가 있는 한글은 새는 것이 아니다. */
const { hasTerm } = await import('../src/i18n.js');
const leaks = [], halfDone = [];
for (const f of files) {
  if (PARALLEL.has(f) || PENDING(f)) continue;
  for (const l of leaksIn(path.join(ROOT, f)).filter(x => !hasTerm(x.text))) leaks.push(`${f}:${l.line} ${l.text.trim().slice(0, 50)}`);
  for (const l of hangulInEnglish(path.join(ROOT, f))) halfDone.push(`${f}:${l.line} ${l.text.trim().slice(0, 50)}`);
}
ok(`소스 ${files.length}개 — tr() 밖 한글 문자열 없음`, !leaks.length, leaks.slice(0, 12).join('\n   '));
ok('tr() 의 영어 쪽에 한글 없음', !halfDone.length, halfDone.slice(0, 12).join('\n   '));

/* ---------- ② index.html ---------- */
{
  const { TEXT_EN, HTML_EN, ATTR_EN } = await import('../src/app/i18n-dom.js');
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  /* HTML_EN 이 문단째 바꾸는 요소는 안쪽을 비운다 — 같은 태그 이름의 짝을 세어 닫는 태그를 찾는다 */
  for (const sel of Object.keys(HTML_EN)) {
    const m = sel.match(/^#([\w-]+)$/) || sel.match(/^\.([\w-]+)$/);
    if (!m) continue;          // 복합 선택자(웨이브 칸 등)는 조각 표가 맡는다
    const attr = sel[0] === '#' ? `id="${m[1]}"` : `class="${m[1]}"`;
    const at = html.indexOf(attr);
    ok(`HTML_EN ${sel} 이 index.html 에 있다`, at >= 0);
    if (at < 0) continue;
    const open = html.lastIndexOf('<', at), tag = html.slice(open + 1).match(/^\w+/)[0];
    const start = html.indexOf('>', at) + 1;
    let depth = 1, i = start;
    const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'g'); re.lastIndex = start;
    for (let mm; depth && (mm = re.exec(html));) { depth += mm[1] ? -1 : 1; i = mm.index; }
    html = html.slice(0, start) + html.slice(i);
  }
  const pieces = [...html.matchAll(/>([^<]+)</g)].map(m => m[1].trim()).filter(t => HANGUL.test(t));
  const GRADE = /^\d학년( 문제)?$/;
  const missing = pieces.filter(t => TEXT_EN[t] == null && !GRADE.test(t));
  ok(`index.html 고정 글자 ${pieces.length}조각 — 영어 있음`, !missing.length, missing.slice(0, 12).join(' | '));
  const attrs = [...html.matchAll(/\s(?:title|placeholder|aria-label)="([^"]*)"/g)].map(m => m[1]).filter(t => HANGUL.test(t));
  const missA = attrs.filter(t => ATTR_EN[t] == null);
  ok(`index.html 속성 ${attrs.length}개 — 영어 있음`, !missA.length, missA.join(' | '));
  const enVals = [...Object.values(TEXT_EN), ...Object.values(HTML_EN), ...Object.values(ATTR_EN)].filter(v => HANGUL.test(v));
  ok('i18n-dom 영어 값에 한글 없음', !enVals.length, enVals.join(' | '));
}

/* ---------- ③ 이야기 ---------- */
{
  const { STORY_KO, STORY_EN } = await import('../src/story.js');
  const probs = [];
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [k, ko] of Object.entries(STORY_KO.BEATS)) {
    const en = STORY_EN.BEATS[k];
    if (!en) { probs.push(`BEATS.${k} 영어 없음`); continue; }
    if (en.icon !== ko.icon) probs.push(`BEATS.${k} 아이콘 다름`);
    /* 빈 줄 = 문단 — 문단 모양이 같아야 같은 연출이다 */
    if (!same(ko.lines.map(l => !l), en.lines.map(l => !l))) probs.push(`BEATS.${k} 문단 모양 다름`);
    const ph = (b) => (b.lines.join('\n').match(/\{\w+\}/g) || []).sort().join();
    if (ph(ko) !== ph(en)) probs.push(`BEATS.${k} {자리} 다름`);
  }
  for (const k of Object.keys(STORY_EN.BEATS)) if (!STORY_KO.BEATS[k]) probs.push(`BEATS.${k} 한국어 없음`);
  if (STORY_KO.WAVE_QUIPS.length !== STORY_EN.WAVE_QUIPS.length) probs.push('WAVE_QUIPS 개수 다름');
  const shape = (o) => JSON.stringify(o, (k, v) => typeof v === 'string' ? 's' : v);
  if (shape(STORY_KO.CHAMP_CHAT) !== shape(STORY_EN.CHAMP_CHAT)) probs.push('CHAMP_CHAT 모양 다름');
  if (shape(STORY_KO.FEAST_CHEERS) !== shape(STORY_EN.FEAST_CHEERS)) probs.push('FEAST_CHEERS 모양 다름');
  if (HANGUL.test(JSON.stringify(STORY_EN))) probs.push('영어 이야기에 한글이 있다');
  ok(`이야기 ${Object.keys(STORY_KO.BEATS).length}편 — 한·영 열쇠·문단·자리 일치`, !probs.length, probs.join(' | '));
}

/* ---------- ④⑤ 영어로 켠 자식 프로세스 ---------- */
{
  let out = '';
  try {
    out = execFileSync(process.execPath, [fileURLToPath(import.meta.url), '--child'], {
      env: { ...process.env, DEFENEHERO_LANG: 'en' }, encoding: 'utf8',
    });
  } catch (e) { out = String(e.stdout || '') + String(e.stderr || e); }
  process.stdout.write(out);
  fails += (out.match(/❌/g) || []).length;
}

async function child() {
  const I = await import('../src/i18n.js');
  ok('DEFENEHERO_LANG=en 이면 영어로 켜진다', I.getLocale() === 'en');
  const D = await import('../src/data.js');
  const bad = [];
  const scan = (where, v) => {
    if (typeof v === 'string') { if (HANGUL.test(v)) bad.push(`${where}: ${v.slice(0, 40)}`); return; }
    if (typeof v === 'function' || !v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) {
      if (k === 'recipe' || k === 'unlocks') continue;     // 열쇠 참조
      scan(`${where}.${k}`, x);
    }
  };
  /* 봇 프로필 이름(초보·보통·고수)은 스크립트 인자라 data 에 없다 — data 의 글자는 전부 화면에 나간다 */
  for (const [k, v] of Object.entries(D)) scan(`D.${k}`, v);
  ok('밸런스 데이터(이름·설명·업적·옷장·축복)에 한글 없음', !bad.length, bad.slice(0, 12).join('\n   '));
  ok('기본 별지기 이름이 영어', D.champNameOf('') === 'Luna' && D.champNameOf('루나') === 'Luna' && D.champNameOf('Kim') === 'Kim');

  const MathGen = await import('../src/math.js');
  const mathEn = (MathGen.LANGS || []).includes('en');
  const E = await import('../src/engine.js');
  const st = E.createGame('normal');
  st.runMemory = { lowestCastle: { wave: 7, pct: 32 }, killsByLane: [3, 9, 1], hitsByLane: [0, 2, 0],
    toughest: { name: D.ENEMY_TYPES.troll.name, hp: 1200, wave: 9 }, bestCombo: 12, fastest: { sec: 3.4, label: '분수 나눗셈' } };   // 유형 이름은 기록 열쇠(한국어) — 보여 줄 때 사전으로
  const lines = E.summarizeRun(st);
  ok('판 기억 문장이 영어', lines.length >= 4 && !lines.some(l => HANGUL.test(l)), lines.join(' | '));

  const { combatLanePressure, LANE_NAMES } = await import('../src/app/combat-focus.js');
  const lanes = combatLanePressure(st);
  ok('길 압박 이름·단계가 영어', !HANGUL.test(JSON.stringify(lanes) + LANE_NAMES.join()));

  /* ⑤ 수학 문제 — 생성기마다 따로 돈다 (디스패처는 확률로 섞어서 드문 생성기를 놓친다).
   * 전술 문제는 판이 있어야 나오므로 용사를 세운 판을 만든다. 답은 scripts/math-check.mjs 가 검산한다 */
  if (mathEn) {
    const leak = [];
    const board = E.createGame('normal');
    for (const cls of ['knight', 'archer', 'mage', 'guard']) {
      const h = E.makeHero(board, cls, 1); board.bench.push(h); E.placeHero(board, h.id, board.field.length);
    }
    for (let w = 1; w < 6; w++) { board.wave++; board.pendingWave = E.buildWave(board); }
    const counts = {};
    for (const kind of Object.keys(MathGen.GENERATORS)) {
      for (let g = 1; g <= 6; g++) for (let lv = 1; lv <= 6; lv++) for (let n = 0; n < 40; n++) {
        const p = MathGen.gen(g, lv, { remember: false, kind, ctx: kind === 'tactical' ? board : null });
        if (!p) continue;
        counts[kind] = (counts[kind] || 0) + 1;
        const shown = [p.text, ...(p.hintSteps || [p.hint]), p.hint2, p.reveal, I.T(p.label || '')].filter(Boolean).join(' ');
        if (HANGUL.test(shown)) leak.push(`${g}학년 lv${lv} ${kind}[${p.type || p.label}] ${shown.slice(0, 60)}`);
      }
    }
    const kinds = Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(' · ');
    ok(`수학 문제(1~6학년 × lv1~6 · ${kinds})에 한글 없음`, !leak.length && Object.keys(counts).length === Object.keys(MathGen.GENERATORS).length,
      leak.slice(0, 8).join('\n   ') || `문제가 안 나온 생성기: ${Object.keys(MathGen.GENERATORS).filter(k => !counts[k]).join()}`);
  } else {
    console.log('⏳ 수학 문제 영어 문장은 아직 — 문제 글자는 한국어로 나온다');
  }
}

console.log(fails ? `\n❌ 영어판 문제 ${fails}건` : '\n✅ 영어판 검사 통과');
process.exit(fails ? 1 : 0);
