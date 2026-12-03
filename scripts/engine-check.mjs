/* =====================================================
 * 엔진 불변식 검사
 *
 * 밸런스 봇은 "재미있나"를, 이 검사기는 "규약이 지켜지나"를 본다.
 * 실제로 이런 버그가 있었다: 자리 교환이 벤치로 돌아간 용사에게 padIndex=null 을
 * 넣었는데, 자바스크립트에서 null >= 0 이 true라 그 용사가 "배치됨"으로 분류돼
 * 조합할 때 D.PADS[null] 을 읽고 게임이 죽었다. 값 하나가 규약을 벗어나면
 * 멀쩡해 보이다가 전혀 다른 곳에서 터진다.
 *
 *   node scripts/engine-check.mjs
 * ===================================================== */
import * as D from '../src/data.js';
import * as E from '../src/engine.js';

let failed = 0;
const ok = (name, cond, detail = '') => {
  if (cond) console.log(`✅ ${name}`);
  else { failed++; console.log(`❌ ${name}${detail ? ' — ' + detail : ''}`); }
};
const fresh = (gold = 99999) => {
  const st = E.createGame({ difficulty: 'normal' });
  st.gold = gold;
  return st;
};
const put = (st, cls, tier, pad) => {
  const h = E.makeHero(st, cls, tier);
  st.bench.push(h);
  if (pad != null) E.placeHero(st, h.id, pad);
  return h;
};

/* ---------- ① padIndex 규약: 벤치는 항상 -1, 필드는 항상 유효한 정수 ---------- */
function padIndexSane(st, label) {
  const bad = [];
  for (const h of st.bench) if (h.padIndex !== -1) bad.push(`bench ${h.cls}#${h.id} padIndex=${JSON.stringify(h.padIndex)}`);
  for (const h of st.field) {
    if (!Number.isInteger(h.padIndex) || h.padIndex < 0 || h.padIndex >= D.PADS.length) {
      bad.push(`field ${h.cls}#${h.id} padIndex=${JSON.stringify(h.padIndex)}`);
    }
  }
  ok(`padIndex 규약 (${label})`, bad.length === 0, bad.join(', '));
}

{
  const st = fresh();
  put(st, 'knight', 0, 0);
  put(st, 'archer', 0, 3);
  put(st, 'mage', 0, null);
  padIndexSane(st, '배치 직후');

  E.recallHero(st, st.field[0].id);
  padIndexSane(st, '회수 후');

  E.moveHero(st, st.field[0].id, 7);
  padIndexSane(st, '이동 후');

  const a = st.field[0];
  const b = put(st, 'guard', 0, 5);
  E.swapHeroes(st, a.id, b.id);
  padIndexSane(st, '필드끼리 교환 후');
}

{
  /* 회귀: 벤치 용사를 찬 발판에 놓아 교환한 뒤의 상태 */
  const st = fresh();
  const placed = put(st, 'knight', 0, 0);
  const benched = put(st, 'knight', 0, null);
  E.swapBenchWithPad(st, benched.id, 0);
  padIndexSane(st, '벤치↔필드 교환 후');
  ok('교환: 벤치 용사가 발판으로', E.padOccupant(st, 0)?.id === benched.id);
  ok('교환: 밀려난 용사가 벤치로', st.bench.some(h => h.id === placed.id));
  ok('교환: 인원 수 보존', st.field.length === 1 && st.bench.length === 1);

  /* 이 상태에서 조합이 터지지 않아야 한다 (실제로 여기서 죽었다) */
  let crash = null;
  try {
    E.listCombos(st);
    const r = E.combineRankUp(st, 'knight', 0);
    ok('교환 후 조합 성공', r.ok, JSON.stringify(r));
    ok('교환 후 조합 결과가 유효한 발판에', r.pad === -1 || (Number.isInteger(r.pad) && r.pad >= 0));
  } catch (e) {
    crash = `${e.constructor.name}: ${e.message}`;
  }
  ok('교환 후 조합이 예외를 던지지 않음', crash === null, crash || '');
}

/* ---------- ② 벤치가 가득해도 교환은 된다 ---------- */
{
  const st = fresh();
  const placed = put(st, 'knight', 0, 0);
  while (st.bench.length < D.BENCH_MAX) put(st, 'archer', 0, null);
  const inc = st.bench[0];
  const before = { bench: st.bench.length, field: st.field.length };
  const r = E.swapBenchWithPad(st, inc.id, 0);
  ok('벤치 가득 상태에서도 교환 성공', r.ok);
  ok('교환이 인원 수를 바꾸지 않음', st.bench.length === before.bench && st.field.length === before.field,
    `${before.bench}/${before.field} → ${st.bench.length}/${st.field.length}`);
  ok('밀려난 용사가 벤치에', st.bench.some(h => h.id === placed.id));
  padIndexSane(st, '벤치 만석 교환 후');
}

/* ---------- ③ 쿨다운 승계: 갈아 끼워도 공격이 앞당겨지지 않는다 ---------- */
{
  const st = fresh();
  const on = put(st, 'knight', 0, 2);
  on.cd = 0.77;
  const inc = put(st, 'mage', 0, null);
  const r = E.swapBenchWithPad(st, inc.id, 2);
  ok('교환 시 쿨다운 승계', r.ok && Math.abs(r.placed.cd - 0.77) < 1e-9, `cd=${r.placed && r.placed.cd}`);

  const x = put(st, 'archer', 0, 6);
  const y = put(st, 'guard', 0, 8);
  x.cd = 0.5; y.cd = 0.2;
  E.swapHeroes(st, x.id, y.id);
  ok('필드끼리 교환도 쿨다운 유지', x.cd === 0.5 && y.cd === 0.2);
}

/* ---------- ④ 발판 점유는 언제나 1명 ---------- */
{
  const st = fresh();
  for (let i = 0; i < 6; i++) put(st, 'knight', 0, i);
  for (let i = 0; i < 40; i++) {
    const h = st.field[i % st.field.length];
    E.moveHero(st, h.id, (i * 5) % D.PADS.length);
  }
  const counts = new Map();
  for (const h of st.field) counts.set(h.padIndex, (counts.get(h.padIndex) || 0) + 1);
  ok('한 발판에 두 명이 겹치지 않음', [...counts.values()].every(v => v === 1));
  padIndexSane(st, '이동 40회 후');
}

/* ---------- ⑤ 조합 재료는 벤치+필드를 함께 센다 ---------- */
{
  const st = fresh();
  put(st, 'knight', 0, 0);      // 배치
  put(st, 'knight', 0, null);   // 벤치
  const combos = E.listCombos(st);
  ok('배치+벤치가 한 쌍으로 잡힌다', combos.some(c => c.kind === 'rankup' && c.cls === 'knight'));
}

/* ---------- ⑥ 레시피 재료: 같은 등급 2명끼리만 ----------
 * 실제로 이런 일이 있었다: 전설 검사 + 일반 마법사를 조합하면 "최고 등급" 재료를
 * 소비해서 전설이 갈려 나가고 희귀 마검사가 나왔다 — 조합할수록 약해지고,
 * 플레이어 눈에는 영웅이 사라진 것처럼 보인다. 지금은 등급업과 규칙이 하나다:
 * 같은 등급 2명 = 등급 UP. 등급이 다른 용사는 재료 후보조차 되지 않는다. */
{
  /* 전설 검사(배치) + 일반 검사 + 일반 마법사: 일반끼리 조합돼야 한다 (전설 보호) */
  const st = fresh();
  const legend = put(st, 'knight', 3, 0);
  put(st, 'knight', 0, null);
  put(st, 'mage', 0, null);
  const r = E.combineRecipe(st, 'spellblade');
  ok('같은 등급(일반) 짝으로 조합된다', r.ok && r.hero.tier === 1, JSON.stringify(r));
  ok('전설 용사는 재료로 소비되지 않는다', st.field.some(h => h.id === legend.id));

  /* 전설 검사 + 일반 마법사뿐: 같은 등급 짝이 없다 — 조합이 아예 나오지 않는다 */
  const st2 = fresh();
  put(st2, 'knight', 3, 0);
  put(st2, 'mage', 0, null);
  const combos = E.listCombos(st2);
  ok('등급이 다르면 조합이 제안되지 않는다',
    !combos.some(c => c.kind === 'recipe' && c.result === 'spellblade'));
  const rs = E.recipeStatus(st2, D.RECIPES.find(x => x.result === 'spellblade'));
  ok('그 이유가 gap으로 표시된다', rs.state === 'gap' && rs.low === 'mage', JSON.stringify(rs));
  ok('gap 상태에선 실행도 거부된다', !E.combineRecipe(st2, 'spellblade').ok);

  /* 한 등급 차이(전설+영웅)도 이제 안 된다 — 같은 등급만 */
  const st3 = fresh();
  put(st3, 'knight', 3, 0);
  put(st3, 'mage', 2, null);
  ok('한 등급 차이도 조합 불가', !E.combineRecipe(st3, 'spellblade').ok
    && E.recipeStatus(st3, D.RECIPES.find(x => x.result === 'spellblade')).state === 'gap');

  /* 같은 등급이면 된다 — 영웅 검사 + 영웅 마법사 = 전설 마검사 */
  const st4 = fresh();
  put(st4, 'knight', 2, 0);
  put(st4, 'mage', 2, null);
  const r4 = E.combineRecipe(st4, 'spellblade');
  ok('같은 등급 조합은 그 등급 +1', r4.ok && r4.hero.tier === 3, JSON.stringify(r4));

  /* 여러 등급이 겹치면 가장 높은 결과를 만드는 짝을 고른다 */
  const st5 = fresh();
  put(st5, 'knight', 0, null); put(st5, 'knight', 2, null);
  put(st5, 'mage', 0, null); put(st5, 'mage', 2, null);
  const pair = E.bestRecipePair(st5, D.RECIPES.find(x => x.result === 'spellblade'));
  ok('같은 등급 짝이 여럿이면 높은 쪽 우선', pair && pair.ta === 2 && pair.tb === 2 && pair.resultTier === 3,
    JSON.stringify(pair));
}

/* ---------- ⑦ 무작위 상태에서도: 제안된 조합은 언제나 "같은 등급 → +1" ---------- */
{
  let seed = 12345;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  let bad = 0;
  for (let trial = 0; trial < 300; trial++) {
    const st = fresh();
    const n = 2 + Math.floor(rnd() * 6);
    for (let i = 0; i < n; i++) {
      const cls = D.CLASS_KEYS[Math.floor(rnd() * D.CLASS_KEYS.length)];
      put(st, cls, Math.floor(rnd() * (D.maxTierOf(cls) + 1)), null);
    }
    for (const c of E.listCombos(st)) {
      if (c.kind === 'recipe' && (c.ta !== c.tb || c.resultTier !== c.ta + 1)) bad++;
      if (c.kind === 'rankup' && c.resultTier < c.tier) bad++;
    }
  }
  ok('무작위 300판: 재료 등급 불일치·등급 하락 제안 없음', bad === 0, `${bad}건`);
}

/* ---------- ⑧ 저장/불러오기 왕복 ---------- */
{
  const st = fresh(777);
  st.wave = 9;
  st.castle.fortify = 2;
  st.castle.tower = 1;
  st.castleMax = 160;
  st.castleHp = 120;
  put(st, 'knight', 3, 0);
  put(st, 'spellblade', 2, 5);
  put(st, 'archer', 1, null);
  st.discovered.add('spellblade');
  st.kills = 123;
  st.combos = 7;
  const data = E.serialize(st);
  const back = E.deserialize(JSON.parse(JSON.stringify(data)));   // 파일 왕복과 같다
  ok('불러오기: 복원된다', !!back);
  ok('불러오기: 골드/웨이브/성 유지',
    back.gold === 777 && back.wave === 9 && back.castleHp === 120 && back.castleMax === 160
    && back.castle.fortify === 2 && back.castle.tower === 1);
  ok('불러오기: 용사와 배치 유지',
    back.field.length === 2 && back.bench.length === 1
    && back.field.some(h => h.cls === 'knight' && h.tier === 3 && h.padIndex === 0)
    && back.field.some(h => h.cls === 'spellblade' && h.tier === 2 && h.padIndex === 5)
    && back.bench.some(h => h.cls === 'archer' && h.tier === 1));
  ok('불러오기: 도감/통계 유지', back.discovered.has('spellblade') && back.kills === 123 && back.combos === 7);
  ok('불러오기: 준비 단계에서 시작',
    back.phase === 'prep' && Array.isArray(back.pendingWave) && back.pendingWave.length > 0
    && back.enemies.length === 0 && back.projectiles.length === 0);
  padIndexSane(back, '불러온 뒤');

  ok('망가진 파일은 null', E.deserialize({ hello: 1 }) === null && E.deserialize(null) === null);

  /* 손으로 고친 파일: 겹친 발판·초과 등급·모르는 직업이 게임을 깨면 안 된다 */
  const evil = JSON.parse(JSON.stringify(data));
  evil.field[1].pad = 0;                                   // 발판 겹침
  evil.bench[0].tier = 99;                                 // 등급 초과
  evil.bench.push({ cls: 'no-such-class', tier: 1, pad: 3 });
  const b2 = E.deserialize(evil);
  ok('겹친 발판의 용사는 벤치로 대피', b2.field.length === 1 && b2.bench.length === 2,
    `field=${b2.field.length} bench=${b2.bench.length}`);
  ok('등급은 그 직업의 천장으로 잘린다', [...b2.bench, ...b2.field].every(h => h.tier <= D.maxTierOf(h.cls)));
  padIndexSane(b2, '망가진 파일 복원 후');
}

/* ---------- ⑥ 별지기: 성장 · 스킬 선행 · 부활 · 마법 · 저장 왕복 ---------- */
{
  const st = fresh();
  ok('별지기 초기 상태', st.champ && st.champ.level === 1 && st.champ.hp === st.champ.maxHp && !st.champ.ko);

  E.gainChampXp(st, 10000, []);
  ok('별지기 레벨업과 포인트', st.champ.level > 1 && st.champ.sp >= st.champ.level - 1);

  const locked = E.takeSkill(st, 'blade3');                 // 선행 3포인트 없이 → 거부
  ok('스킬 선행 조건이 막는다', !locked.ok && locked.reason === 'need');
  E.takeSkill(st, 'blade1'); E.takeSkill(st, 'blade1'); E.takeSkill(st, 'blade1');
  ok('선행을 채우면 열린다', E.takeSkill(st, 'blade3').ok);
  ok('랭크 상한', !E.takeSkill(st, 'blade3').ok);           // max 1

  const spBefore = st.champ.sp;
  const data = E.serialize(st);
  const back = E.deserialize(JSON.parse(JSON.stringify(data)));
  ok('별지기 저장 왕복', back.champ.level === st.champ.level
    && (back.champ.skills.blade1 || 0) === 3 && (back.champ.skills.blade3 || 0) === 1
    && back.champ.sp === spBefore && back.champ.hp === back.champ.maxHp);

  /* 손으로 고친 파일: 모르는 스킬은 버리고 랭크는 상한으로 */
  const evil = JSON.parse(JSON.stringify(data));
  evil.champ.skills.hack = 99;
  evil.champ.skills.blade1 = 99;
  evil.champ.level = 9999;
  const b2 = E.deserialize(evil);
  ok('별지기 파일 방어', !('hack' in b2.champ.skills)
    && b2.champ.skills.blade1 === D.CHAMP_SKILLS.blade1.max
    && b2.champ.level <= D.CHAMP_XP.maxLevel);
}
{
  /* KO → 웨이브가 끝나면 부활 + 붙잡힌 적이 남지 않는다 */
  const st = fresh();
  E.startWave(st);
  st.champ.hp = 0;
  st.champ.ko = true;
  st.spawnQueue = [];
  st.enemies = [];
  E.tick(st, 0.05);                                         // endWave 유도
  ok('별지기 부활', st.phase === 'prep' && !st.champ.ko && st.champ.hp === st.champ.maxHp);
}
{
  /* 별똥별: 시전 → 쿨다운 → 재시전 거부, 피해가 실제로 들어간다 */
  const st = fresh();
  E.startWave(st);
  let guard = 0;
  while (!st.enemies.length && guard++ < 4000) E.tick(st, 0.05);
  ok('(전제) 적이 스폰된다', st.enemies.length > 0);
  const total = () => st.enemies.reduce((s, e) => s + e.hp, 0);
  const before = total();
  const r = E.castStar(st);
  ok('별똥별 시전', r.ok && st.champ.spellCd > 0 && st.starCasts === 1);
  ok('별똥별 피해', total() < before || st.enemies.some(e => e.dead));
  const r2 = E.castStar(st);
  ok('별똥별 쿨다운이 막는다', !r2.ok && r2.reason === 'cd');
  /* 은하수: 충전 없이는 거부, 채우면 전 화면 타격.
   * 별똥별이 첫 분대를 전멸시켰을 수 있으니 산 적이 다시 나올 때까지 돌린다 */
  st.champ.ult = 0;
  ok('은하수 충전 부족 거부', !E.castUlt(st).ok);
  guard = 0;
  while (st.phase === 'wave' && !st.enemies.some(e => !e.dead) && guard++ < 4000) E.tick(st, 0.05);
  ok('(전제) 적이 다시 있다', st.phase === 'wave' && st.enemies.some(e => !e.dead));
  st.champ.ult = 1;
  const b4 = total();
  const u = E.castUlt(st);
  /* 시전하면 0에서 다시 시작한다 — 단, 은하수가 잡은 적들이 곧바로 조금 재충전한다 */
  ok('은하수 시전', u.ok && st.champ.ult < 0.5 && st.ultCasts === 1);
  ok('은하수 전체 타격', total() < b4 || st.enemies.some(e => e.dead));
}
{
  /* 준비 단계에는 마법이 잠긴다 (마법은 전투의 손이다) */
  const st = fresh();
  const r = E.castStar(st);
  ok('준비 단계 마법 잠금', !r.ok && r.reason === 'phase');
}

/* ---------- ⑦ 잔치: 랜덤 승급 · 준비마다 한 번 · 저장해도 리롤 불가 ---------- */
{
  const st = fresh();
  put(st, 'knight', 0, 0);
  put(st, 'archer', 1, null);
  const goldBefore = st.gold;
  const r = E.holdFeast(st);
  ok('잔치: 하나가 승급한다', r.ok && r.hero.tier === r.from + 1 && st.feasts === 1);
  ok('잔치: 골드가 나간다', st.gold === goldBefore - r.cost);
  ok('잔치: 배치는 유지된다', st.field.length === 1);
  const r2 = E.holdFeast(st);
  ok('잔치: 준비마다 한 번', !r2.ok && r2.reason === 'done');
  /* 저장 → 불러오기: 같은 웨이브에선 여전히 못 연다 */
  const back = E.deserialize(JSON.parse(JSON.stringify(E.serialize(st))));
  ok('잔치: 불러와도 리롤 불가', !E.holdFeast(back).ok);
  /* 웨이브를 치르면 다시 열린다 */
  E.startWave(st);
  st.spawnQueue = [];
  st.enemies = [];
  E.tick(st, 0.05);
  st.gold = 99999;
  ok('잔치: 다음 준비에 다시 열린다', E.holdFeast(st).ok);
  /* 전원 신화면 잔치를 열 수 없다 */
  const st2 = fresh();
  put(st2, 'knight', 4, null);
  const r3 = E.holdFeast(st2);
  ok('잔치: 전원 신화면 없다', !r3.ok && r3.reason === 'none');
}

/* ---------- ⑧ 서른 번째 아침 · 별의 시련 (회차) ---------- */
{
  /* 30웨이브를 클리어하면 victory 이벤트가 정확히 한 번 나온다 */
  const st = fresh();
  st.wave = 30;
  E.startWave(st);
  st.spawnQueue = [];
  st.enemies = [];
  const evs = E.tick(st, 0.05);
  const vics = evs.filter(e => e.type === 'victory');
  ok('승리: 30웨이브 클리어에 victory 이벤트', vics.length === 1 && vics[0].wave === 30);
  ok('승리: 별조각 보상이 실려 있다', vics.length === 1 && vics[0].shards >= 1);
  ok('승리 후에도 게임은 계속된다', st.phase === 'prep' && st.wave === 31);
  /* 29·31웨이브 클리어에는 없다 */
  const st2 = fresh();
  st2.wave = 29;
  E.startWave(st2); st2.spawnQueue = []; st2.enemies = [];
  const evs2 = E.tick(st2, 0.05);
  ok('승리: 다른 웨이브에는 없다', !evs2.some(e => e.type === 'victory'));
}
{
  /* 별의 시련: 별지기는 이어지고 나머지는 리셋, 적은 세진다 */
  const st = fresh();
  put(st, 'knight', 3, 0);
  st.wave = 31;
  st.champ.level = 12;
  st.champ.sp = 3;
  st.champ.skills = { blade1: 2 };
  st.seenStory = new Set(['w30']);
  const next = E.nextLoop(st);
  ok('시련: 회차가 오른다', next.loop === 1);
  ok('시련: 별지기 성장 유지', next.champ.level === 12 && next.champ.sp === 3 && next.champ.skills.blade1 === 2);
  ok('시련: 용사는 리셋', next.bench.length === 0 && next.field.length === 0);
  ok('시련: 웨이브·성 리셋', next.wave === 1 && next.castleHp === next.castleMax);
  ok('시련: 본 이야기는 다시 안 본다', next.seenStory.has('w30'));
  ok('시련: 은하수는 0부터', next.champ.ult === 0);
  /* 적 체력·골드가 회차 배율만큼 오른다 */
  ok('시련: 체력 배율 단조 증가', D.loopHpMul(1) > D.loopHpMul(0) && D.loopHpMul(2) > D.loopHpMul(1));
  E.startWave(next);
  next.waveT = 999;                       // 스폰 큐를 전부 쏟는다
  const evs = E.tick(next, 0.001);
  const spawned = next.enemies.find(e => e.type === 'goblin');
  const base = D.ENEMY_TYPES.goblin;
  if (spawned) {
    const minHp = Math.round(base.hp * D.hpScale(1) * next.diff.hpMul * D.loopHpMul(1)) - 1;
    ok('시련: 스폰 몬스터가 실제로 세다', spawned.hp >= minHp, );
  } else {
    ok('시련: 스폰 몬스터가 실제로 세다', false, '고블린이 스폰되지 않음');
  }
  /* 저장 → 불러오기가 회차를 기억한다 */
  const back = E.deserialize(JSON.parse(JSON.stringify(E.serialize(next))));
  ok('시련: 저장/불러오기가 회차 유지', back.loop === 1);
}

/* ---------- ⑨ 판매: 모든 등급(0..MAX_TIER)이 유한한 골드를 준다 ----------
 * 신화가 모든 직업에 열렸을 때 SELL_PRICE가 [0..3]뿐이라 신화를 팔면 gold가 NaN이 됐다. */
{
  ok('판매: SELL_PRICE가 모든 등급을 덮는다', D.SELL_PRICE.length === D.MAX_TIER + 1,
    `length=${D.SELL_PRICE.length}, MAX_TIER=${D.MAX_TIER}`);
  for (let t = 0; t <= D.MAX_TIER; t++) {
    const cls = D.CLASS_KEYS.find(k => D.minTierOf(k) <= t && D.maxTierOf(k) >= t);
    const st = fresh(100);
    const h = put(st, cls, t);
    const r = E.sellHero(st, h.id);
    ok(`판매: ${t}등급 → 골드 유한`, r.ok && Number.isFinite(st.gold) && st.gold > 100,
      `price=${r.price} gold=${st.gold}`);
    ok(`판매: ${t}등급은 손해`, r.price < D.SUMMON_COST + D.COMBINE_COST.slice(0, t + 1).reduce((a, b) => a + b, 0));
  }
  ok('판매: 표 밖 등급도 NaN 아님', Number.isFinite(D.sellPrice(D.MAX_TIER + 1)) && Number.isFinite(D.sellPrice(undefined)));
}

/* ---------- ⑩ 보스 편성: 보스는 부하와 함께, 대보스 웨이브엔 옆길 부관 ----------
 * 부하는 일반 몬스터 수에서 떼어 온다 — 마릿수 곡선(waveCount)이 바뀌면 안 된다. */
{
  const make = (w, difficulty = 'normal') => {
    const st = E.createGame({ difficulty });
    st.wave = w;
    return { st, list: E.buildWave(st) };
  };
  for (const w of [1, 4, 7, 12, 23]) {
    const { st, list } = make(w);
    const real = list.filter(s => !s.warnOnly);
    const normals = real.filter(s => !D.ENEMY_TYPES[s.type].midBoss && !D.ENEMY_TYPES[s.type].boss);
    const mid = real.filter(s => D.ENEMY_TYPES[s.type].midBoss);
    const esc = real.filter(s => s.escort);
    ok(`편성 w${w}: 일반 몬스터 수 = waveCount (부하 포함)`, normals.length === Math.round(D.waveCount(w) * st.diff.countMul),
      `${normals.length}`);
    ok(`편성 w${w}: 중간보스 하나 + 부하 ${D.BOSS_ESCORT}`, mid.length === 1 && esc.length === D.BOSS_ESCORT);
    ok(`편성 w${w}: 부하는 중간보스와 같은 길, 바로 뒤에`,
      esc.every(e => e.route === mid[0].route && e.t > mid[0].t && e.t - mid[0].t < 2));
    ok(`편성 w${w}: 부하는 마지막 분대보다 뒤에 온다`,
      Math.max(...normals.filter(s => !s.escort).map(s => s.t)) < Math.min(...esc.map(s => s.t)));
  }
  for (const w of [5, 10, 30]) {
    const { list } = make(w, 'hard');
    const real = list.filter(s => !s.warnOnly);
    const great = real.filter(s => D.ENEMY_TYPES[s.type].boss);
    const mid = real.filter(s => D.ENEMY_TYPES[s.type].midBoss);
    const esc = real.filter(s => s.escort);
    const warns = list.filter(s => s.warnOnly);
    ok(`대보스 w${w}: 대보스 하나 + 부관 하나 + 부하 ${D.BOSS_ESCORT}`,
      great.length === 1 && mid.length === 1 && mid[0].lieutenant && esc.length === D.BOSS_ESCORT);
    ok(`대보스 w${w}: 부하는 지름길, 부관은 옆길`,
      esc.every(e => e.route === D.BOSS_ROUTE) && mid[0].route !== D.BOSS_ROUTE);
    ok(`대보스 w${w}: 경고는 대보스 것 하나뿐`, warns.length === 1 && warns[0].tier === 'great');
  }
  /* 실제 스폰: 부관은 약하고, 등장 배너를 따로 띄우지 않는다 */
  {
    const st = E.createGame({ difficulty: 'normal', rng: (() => { let a = 99; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })() });
    st.wave = 10;
    st.pendingWave = E.buildWave(st);
    E.startWave(st);
    const events = [];
    let lt = null, great = null;
    for (let i = 0; i < 60 * 240 && !lt; i++) {
      events.push(...E.tick(st, 1 / 60));
      lt = st.enemies.find(e => e.lieutenant);
      great = great || st.enemies.find(e => e.boss);
      if (st.phase !== 'wave') break;
    }
    const T = D.ENEMY_TYPES[D.midBossType(10)];
    const fullHp = Math.round(T.hp * D.hpScale(10) * st.diff.hpMul * D.midBossRamp(10));
    ok('부관: 실제로 스폰된다', !!lt);
    ok('부관: 체력이 LIEUTENANT.hpMul 만큼 깎인다', lt && Math.abs(lt.maxHp - Math.round(fullHp * D.LIEUTENANT.hpMul)) <= 1,
      lt && `${lt.maxHp} vs ${Math.round(fullHp * D.LIEUTENANT.hpMul)}`);
    ok('부관: 이름에 부관이 붙는다', lt && lt.name.startsWith(D.LIEUTENANT.name));
    ok('부관: 대보스 배너만 뜬다 (중간보스 배너 없음)',
      events.filter(e => e.type === 'bossSpawn' && e.tier === 'mid').length === 0
      && events.filter(e => e.type === 'bossSpawn' && e.tier === 'great').length === 1);
  }
}

/* ---------- ⑪ 판 기억: 게임에 영향 없이 기록만, 저장 파일에서 의심하며 복원 ---------- */
{
  const rng = () => { let a = 7; return () => ((a = (a * 48271) % 2147483647) / 2147483647); };
  const st = E.createGame({ difficulty: 'hard', rng: rng() });
  st.bench.push(E.makeHero(st, 'knight', 0));
  E.placeHero(st, st.bench[0].id, 0);
  for (let w = 0; w < 3 && st.phase !== 'over'; w++) {
    E.startWave(st);
    for (let i = 0; i < 60 * 200 && st.phase === 'wave'; i++) E.tick(st, 1 / 30);
  }
  const m = st.runMemory;
  ok('판 기억: 처치를 길별로 센다', m.killsByLane.reduce((a, b) => a + b, 0) === st.kills, `${m.killsByLane} vs ${st.kills}`);
  ok('판 기억: 성이 맞으면 최저 체력을 기억한다', !m.lowestCastle || (m.lowestCastle.pct >= 0 && m.lowestCastle.pct < 100));
  ok('판 기억: 가장 센 적', m.toughest && m.toughest.hp > 0);
  E.recordFastSolve(st, 7.34, '분수'); E.recordFastSolve(st, 9, '나눗셈'); E.recordFastSolve(st, -1, 'x');
  ok('판 기억: 가장 빠른 풀이만 남는다', m.fastest.sec === 7.3 && m.fastest.label === '분수');
  const lines = E.summarizeRun(st);
  ok('판 기억: 결과 문장이 나온다', lines.length >= 3 && lines.every(l => typeof l === 'string' && l.length > 4), lines.join(' | '));
  const back = E.deserialize(JSON.parse(JSON.stringify(E.serialize(st))));
  ok('판 기억: 저장/불러오기 왕복', JSON.stringify(back.runMemory) === JSON.stringify(m));
  const evil = E.serialize(st);
  evil.runMemory = { killsByLane: [-5, 'x', 1e12], lowestCastle: { pct: 900, wave: -2 }, toughest: { name: 3, hp: 5 }, fastest: { sec: NaN } };
  const r = E.deserialize(evil).runMemory;
  ok('판 기억: 고친 저장 파일은 범위로 자른다',
    r.killsByLane.join() === '0,0,1000000000' && r.lowestCastle.pct === 100 && r.lowestCastle.wave === 1
    && r.toughest === null && r.fastest === null);
  ok('판 기억: 빈 판은 문장이 없다', E.summarizeRun(E.createGame({})).length === 0);
}

/* ---------- ⑫ 주간 도전: 같은 주 = 같은 판, 축복 없음, 정해진 웨이브에서 완주 ---------- */
{
  ok('주간: ISO 주차', E.weeklyId(new Date(Date.UTC(2026, 11, 3))) === '2026-W49' && E.weeklyId(new Date(Date.UTC(2027, 0, 1))) === '2026-W53');
  ok('주간: id 정규화', E.normalizeWeeklyId('2026-W49') === '2026-W49' && E.normalizeWeeklyId('nope') === null
    && /^\d{4}-W\d{2}$/.test(E.normalizeWeeklyId('1')));
  const start = (id, meta) => {
    const ch = E.createWeeklyChallenge(id);
    return E.createGame({ difficulty: ch.difficulty, challenge: ch, rng: E.seededRandom(ch.seed), metaLevels: meta });
  };
  const a = start('2026-W49'), b = start('2026-W49', { startGold: 5, castleHp: 5, heroDmg: 5 }), c = start('2026-W50');
  ok('주간: 같은 주는 같은 첫 웨이브', JSON.stringify(a.pendingWave) === JSON.stringify(b.pendingWave));
  ok('주간: 다른 주는 다른 첫 웨이브', JSON.stringify(a.pendingWave) !== JSON.stringify(c.pendingWave));
  ok('주간: 별의 축복을 무시한다', b.gold === a.gold && b.castleMax === a.castleMax && b.dmgMul === a.dmgMul);
  /* 끝까지 — 튼튼한 성으로 정해진 웨이브를 넘기면 완주 이벤트, 다음 웨이브로 가지 않는다 */
  a.castleHp = a.castleMax = 1e9;
  const evs = [];
  for (let w = 0; w < 20 && a.phase !== 'over'; w++) {
    E.startWave(a);
    for (let i = 0; i < 60 * 400 && a.phase === 'wave'; i++) evs.push(...E.tick(a, 1 / 20));
  }
  const done = evs.find(e => e.type === 'challengeDone');
  ok('주간: 정해진 웨이브에서 완주한다', done && done.wave === D.WEEKLY.waves && a.phase === 'over' && a.challengeDone && a.wave === D.WEEKLY.waves);
  ok('주간: 완주는 게임오버가 아니다', !evs.some(e => e.type === 'gameOver') && a.shardsEarned > 0);
  const r = E.weeklyResult(a);
  ok('주간: 결과', r.cleared && r.wave === D.WEEKLY.waves && r.castlePct === 100 && r.id === '2026-W49');
  ok('주간: 비교 순서', E.betterWeekly({ cleared: true, wave: 10, castlePct: 10, firstTry: 0 }, { cleared: false, wave: 9, castlePct: 0, firstTry: 50 })
    && E.betterWeekly({ cleared: true, wave: 10, castlePct: 50, firstTry: 0 }, { cleared: true, wave: 10, castlePct: 40, firstTry: 9 })
    && !E.betterWeekly({ cleared: false, wave: 4, castlePct: 0, firstTry: 9 }, { cleared: false, wave: 5, castlePct: 0, firstTry: 0 })
    && E.betterWeekly({ cleared: false, wave: 1, castlePct: 0, firstTry: 0 }, null));
  const back = E.deserialize(JSON.parse(JSON.stringify(E.serialize(start('2026-W49')))));
  ok('주간: 저장 파일이 도전을 기억한다 (웨이브 수는 지금 규칙에서)', back.challenge && back.challenge.id === '2026-W49' && back.challenge.endWave === D.WEEKLY.waves);
  const forged = E.serialize(start('2026-W49')); forged.challenge = { id: '../../x', endWave: 1 };
  ok('주간: 고친 도전 id 는 버린다', E.deserialize(forged).challenge === null);
  ok('주간: 보통 판은 도전이 아니다', E.createGame({}).challenge === null);
}

console.log(failed ? `\n❌ 불변식 ${failed}건 실패` : '\n✅ 엔진 불변식 모두 통과');
process.exit(failed ? 1 : 0);
