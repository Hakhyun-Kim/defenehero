/* 데모 상태 기계 검사 — 브라우저 없이 데모(src/demo.js)를 끝까지 돌려 본다.
 *
 * 데모는 "살아 있는 회귀 테스트"인데, 지금까지는 누가 브라우저로 열어 봐야만 멈춘 걸 알았다.
 * demo.js 는 DOM을 모르고 main이 넘겨 준 api 만 부르므로, 같은 계약을 지키는 가짜 api 를
 * 엔진 위에 얹으면 Node 에서 그대로 돈다. 문제창은 "정답을 넣으면 조합, 틀리면 잠금"만 흉내 낸다
 * (수학 관문 자체의 규칙은 math:check · engine:check 가 본다 — 여기는 데모가 안 멈추는지만).
 *
 *  1) main.js 가 붙여 주는 api 와 demo.js 가 부르는 api 가 어긋나지 않는다 (정적 대조)
 *  2) 고수 데모가 멈추지 않고 웨이브를 넘긴다 — 준비 단계에서 오래 헛도는 일이 없다
 *  3) 초보 데모는 함락 → 새 판 → 다시 진행까지 간다
 *  4) 같은 시드는 같은 판을 만든다 (결정적)
 * (constellation-defense 의 demo-check 에서 가져온 생각) */
import fs from 'node:fs';
import * as D from '../src/data.js';
import * as E from '../src/engine.js';
import * as Bot from '../src/bot.js';
import { demo } from '../src/demo.js';

let failures = 0;
const check = (ok, msg) => {
  if (ok) console.log(`✅ demo: ${msg}`);
  else { failures++; console.error(`❌ demo: ${msg}`); }
};

/* ---------- 1) api 계약 ---------- */
{
  const main = fs.readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const src = fs.readFileSync(new URL('../src/demo.js', import.meta.url), 'utf8');
  const block = /demo\.attach\(\{([\s\S]*?)\n\}\);/.exec(main)?.[1] || '';
  const provided = new Set([...block.matchAll(/^  (\w+)\s*(?:[:(,]|$)/gm)].map((m) => m[1]));
  const called = new Set([...src.matchAll(/\b(?:A|this\.api)\.(\w+)\(/g)].map((m) => m[1]));
  const missing = [...called].filter((k) => !provided.has(k));
  check(called.size >= 15 && missing.length === 0,
    `demo.js 가 부르는 api ${called.size}개를 main.js 가 전부 붙여 준다${missing.length ? ` — 없음: ${missing.join(', ')}` : ''}`);
}

/* ---------- 가짜 api: main.js 의 사람 경로를 엔진 호출로 옮긴 것 ---------- */
function harness(seed, difficulty = 'normal') {
  const h = {
    state: null, story: true, math: null, captions: [], newGames: 0, calls: {}, started: 0, stopped: 0,
  };
  const fresh = () => {
    h.state = E.createGame({ rng: Bot.mulberry32(seed + h.newGames * 101), difficulty });
    h.state.bench.push(E.makeHero(h.state, 'knight', 0));   // 시작 용사 2명 (게임 본체와 동일)
    h.state.bench.push(E.makeHero(h.state, 'archer', 0));
  };
  fresh();
  const api = {
    getState: () => h.state,
    isStoryOpen: () => h.story,
    isRevealOpen: () => false,
    isMathOpen: () => !!h.math,
    isAnswered: () => false,
    getProblem: () => h.math && h.math.prob,
    closeStory: () => { h.story = false; },
    summon: () => E.summon(h.state),
    place: (heroId, pad) => E.placeHero(h.state, heroId, pad),
    openCombine: (action) => { h.math = { action, prob: { answer: 42 } }; },
    typeAnswer(v) {
      const { action } = h.math;
      h.math = null;
      const combo = E.listCombos(h.state).find((c) => E.comboKey(c) === E.comboKey(action));
      if (!combo) return;
      const ok = String(v) === '42';
      E.applyMathResult(h.state, ok);
      if (!ok) { E.lockCombo(h.state, E.comboKey(combo)); return; }
      const r = combo.kind === 'recipe'
        ? E.combineRecipe(h.state, combo.result)
        : E.combineRankUp(h.state, combo.cls, combo.tier);
      if (r.ok) E.refundFirstTry(h.state, r.cost, 4, 1);
    },
    castle: (key) => E.castleUpgrade(h.state, key),
    spell: () => E.castStar(h.state),
    ult: () => E.castUlt(h.state),
    skill: (key) => E.takeSkill(h.state, key),
    feast: () => E.holdFeast(h.state),
    startWave: () => E.startWave(h.state),
    newGame: () => { h.newGames++; fresh(); },
    comboLabel: (c) => (c.kind === 'rankup' ? `${D.CLASSES[c.cls].name}` : `${D.CLASSES[c.result].name}`),
    heroLabel: (hero) => D.CLASSES[hero.cls].name,
    onCaption: (text) => h.captions.push(text),
    onStart: () => { h.started++; },
    onStop: () => { h.stopped++; },
  };
  /* 없는 api 를 부르면 조용히 undefined 가 되지 않고 바로 터지게 */
  h.api = new Proxy(api, {
    get(target, key) {
      if (!(key in target)) throw new Error(`데모가 없는 api 를 불렀다: ${String(key)}`);
      h.calls[key] = (h.calls[key] || 0) + 1;
      return target[key];
    },
  });
  return h;
}

/* 프레임을 돌린다: main 처럼 데모 step → (문제창·이야기가 없을 때) 전투 틱 */
function run(h, profile, { seconds, untilWave = Infinity, untilNewGames = Infinity }) {
  demo.active = false;
  demo.attach(h.api);
  demo.start(profile);
  const dt = 1 / 30;
  let idle = 0, worstIdle = 0, lastSig = '';
  let maxWave = 1;
  for (let t = 0; t < seconds; t += dt) {
    demo.step(dt);
    const s = h.state;
    if (s.phase === 'wave' && !h.math && !h.story) E.tick(s, dt);
    maxWave = Math.max(maxWave, s.wave);
    /* 준비 단계에서 "아무것도 안 바뀌는" 시간을 잰다 — 데모가 멈추면 여기가 끝없이 는다 */
    const sig = `${h.newGames}|${s.phase}|${s.wave}|${s.gold}|${s.bench.length}|${s.field.length}|${!!h.math}|${h.story}`;
    if (s.phase === 'prep' && sig === lastSig) idle += dt; else idle = 0;
    lastSig = sig;
    worstIdle = Math.max(worstIdle, idle);
    if (maxWave >= untilWave || h.newGames >= untilNewGames) break;
  }
  return { maxWave, worstIdle };
}

/* ---------- 2) 고수 ---------- */
{
  const h = harness(13);
  const r = run(h, '고수', { seconds: 60 * 40, untilWave: 8 });
  check(h.started === 1 && h.story === false, '시작하면 onStart 를 부르고 막간 이야기를 넘긴다');
  check(r.maxWave >= 8, `고수 데모가 8웨이브까지 간다 (도달 ${r.maxWave})`);
  check(r.worstIdle < 10, `준비 단계에서 10초 넘게 헛돌지 않는다 (최장 ${r.worstIdle.toFixed(1)}초)`);
  for (const key of ['summon', 'place', 'openCombine', 'typeAnswer', 'startWave', 'skill']) {
    check(h.calls[key] > 0, `사람 경로 ${key} 를 실제로 썼다 (${h.calls[key] || 0}회)`);
  }
  check(h.state.field.length > 0 && h.state.field.every((x) => x.padIndex >= 0), '배치한 용사는 전부 발판 위에 있다');
  check(h.captions.length > 10 && h.captions.every((c) => typeof c === 'string' && c.length > 0), `자막이 비지 않는다 (${h.captions.length}줄)`);
  demo.stop();
  check(h.stopped === 1 && !demo.active, '멈추면 onStop 을 한 번 부른다');
  demo.stop();
  check(h.stopped === 1, '이미 멈춘 데모를 또 멈춰도 onStop 이 다시 불리지 않는다');
}

/* ---------- 3) 초보: 함락 → 새 판 ---------- */
{
  const h = harness(29, 'hard');
  const r = run(h, 'novice', { seconds: 60 * 90, untilNewGames: 1 });
  check(demo.profileName === '초보', '영문 별칭(novice)으로도 프로필을 고른다');
  check(h.newGames >= 1, `초보 데모는 함락된 뒤 새 판을 시작한다 (도달 ${r.maxWave}웨이브)`);
  const before = h.state.wave;
  run(h, '초보', { seconds: 60 * 10, untilWave: before + 2 });
  check(h.state.wave >= before + 2 || h.newGames >= 2, '새 판에서도 계속 진행한다');
  demo.stop();
}

/* ---------- 4) 결정적 ---------- */
{
  const play = () => { const h = harness(7); run(h, '보통', { seconds: 60 * 6 }); demo.stop(); return `${h.state.wave}|${h.state.gold}|${h.state.kills}|${h.captions.length}`; };
  const a = play(), b = play();
  check(a === b, `같은 시드는 같은 판 (${a})`);
}

check(demo.resolveProfile('없는이름') === null && demo.resolveProfile('pro') === '고수', '모르는 프로필은 null, 별칭은 한글 이름으로');

if (failures) { console.error(`\n❌ 데모 검사 실패 ${failures}건`); process.exit(1); }
console.log('\n✅ 데모 검사 통과');
