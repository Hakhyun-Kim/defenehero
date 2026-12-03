/* 기기 저장소 검사 — localStorage 는 사용자가 고칠 수 있는 입력이다.
 *
 * 저장 파일(deserialize)은 값 하나하나 clamp 하는데, 기기 저장소 쪽(별조각·축복·도감·
 * 수학 기록·업적)은 검사가 없었다. 값이 깨져 있어도 게임이 켜지고, 기록이 왕복하는지 본다.
 * (constellation-defense 의 storage-check 에서 가져온 생각) */
import assert from 'node:assert/strict';

class MemoryStorage {
  constructor(values = {}) { this.values = new Map(Object.entries(values)); }
  getItem(name) { return this.values.has(name) ? this.values.get(name) : null; }
  setItem(name, value) { this.values.set(name, String(value)); }
  removeItem(name) { this.values.delete(name); }
}

let passed = 0;
const test = (name, fn) => { fn(); passed++; console.log(`✅ storage: ${name}`); };

/* store.js 는 import 시점에 누적 기록을 읽으므로, 깨진 값을 먼저 심고 불러온다 */
globalThis.localStorage = new MemoryStorage({
  mathdef_meta: '{not json',
  mathdef_autosave: '<<<',
  mathdef_champ: 'null',
  mathdef_shards: 'abc',
  mathdef_victories: '-3',
  mathdef_best_normal: 'NaN',
  mathdef_codex: '{"heroes":null,"kills":"many"}',
  mathdef_mathlog: '{"total":"x","correct":-5,"types":[1,2]}',
  mathdef_achievements: '[1,2,3]',
});
const S = await import('../src/app/store.js');
const E = await import('../src/engine.js');
const { store } = S;

test('깨진 JSON 은 빈 값으로 읽힌다', () => {
  assert.deepEqual(store.meta, {});
  assert.equal(store.autosave, null);
  assert.deepEqual(store.champCfg, {});
});
test('숫자가 아닌 값 · 음수는 0 으로 읽힌다', () => {
  assert.equal(store.shards, 0);
  assert.equal(store.victories, 0);
  assert.equal(store.best('normal'), 0);
  assert.equal(store.best('없는난이도'), 0);
});
test('깨진 축복으로도 새 판이 만들어진다', () => {
  const state = E.createGame({ difficulty: 'normal', metaLevels: store.meta });
  assert.ok(state.castleMax > 0 && state.gold >= 0);
});
test('모양이 깨진 누적 기록은 빈 기록으로 시작한다', () => {
  assert.deepEqual(S.codex, { heroes: {}, kills: {} });
  assert.deepEqual(S.mathLog, { total: 0, correct: 0, clean: 0, types: {} });
  assert.deepEqual(S.earned, {});
});
test('깨진 기록 위에도 새 기록이 쌓인다', () => {
  S.codexAddHero('knight', 1);
  S.codexAddKill('goblin');
  S.mathAdd(4, '분수', true, true);
  S.mathAdd(4, '분수', false, false);
  assert.equal(S.codex.heroes['knight:1'], 1);
  assert.equal(S.codex.kills.goblin, 1);
  assert.deepEqual(S.mathLog.types['4|분수'], { t: 2, c: 1, cl: 1 });
  assert.equal(S.mathLog.total, 2);
});
test('flushRecords 는 바뀐 게 있을 때만 쓰고, 쓴 값은 다시 읽힌다', () => {
  S.flushRecords();
  const saved = JSON.parse(localStorage.getItem('mathdef_mathlog'));
  assert.equal(saved.total, 2);
  localStorage.setItem('mathdef_mathlog', 'sentinel');
  S.flushRecords();                                   // 더러운 게 없으니 건드리지 않는다
  assert.equal(localStorage.getItem('mathdef_mathlog'), 'sentinel');
  S.markDirty();
  S.flushRecords();
  assert.equal(JSON.parse(localStorage.getItem('mathdef_codex')).kills.goblin, 1);
});
test('설정값은 왕복한다', () => {
  store.shards = 12; store.meta = { castleHp: 2 }; store.diff = 'hard';
  store.setBest('hard', 17); store.gfx = 'lite'; store.decorOff = true; store.storyOff = true;
  store.champCfg = { name: '별이', look: { hat: 'a' } }; store.victories = 3; store.trialClears = 1;
  assert.equal(store.shards, 12);
  assert.deepEqual(store.meta, { castleHp: 2 });
  assert.equal(store.diff, 'hard');
  assert.equal(store.best('hard'), 17);
  assert.equal(store.gfx, 'lite');
  assert.ok(store.decorOff && store.storyOff);
  assert.equal(store.champCfg.name, '별이');
  assert.equal(store.victories, 3);
  assert.equal(store.trialClears, 1);
});
test('자동 저장은 엔진 스냅샷이 왕복하고, null 이면 지워진다', () => {
  const state = E.createGame({ difficulty: 'easy' });
  state.bench.push(E.makeHero(state, 'knight', 0));
  store.autosave = E.serialize(state);
  const back = E.deserialize(store.autosave);
  assert.ok(back && back.bench.length === 1 && back.phase === 'prep');
  store.autosave = null;
  assert.equal(localStorage.getItem('mathdef_autosave'), null);
  assert.equal(store.autosave, null);
});

console.log(`\n✅ 저장소 검사 통과 (${passed}건)`);
