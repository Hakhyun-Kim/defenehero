/* 길별 압박 판독 검사 — HUD 투영이 엔진 상태를 바르게 읽는지. */
import * as E from '../src/engine.js';
import * as D from '../src/data.js';
import { combatLanePressure } from '../src/app/combat-focus.js';

let failed = 0;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? '✅' : '❌'} ${label}${detail ? ` · ${detail}` : ''}`);
  if (!ok) failed++;
};

const lanes = combatLanePressure({
  enemies: [
    { route: 0, s: 0, dead: false },
    { route: 1, s: D.ROUTE_LENS[1] * 0.3, dead: false },
    { route: 1, s: D.ROUTE_LENS[1] * 0.3, dead: false, midBoss: true },
    { route: 2, s: 999999, dead: false, boss: true },
    { route: 0, s: 999999, dead: true },
    { route: 7, s: 10, dead: false },
  ],
});
check('항상 세 길을 순서대로 돌려준다', lanes.length === 3 && lanes.every((l, i) => l.route === i));
check('죽은 적 · 없는 길의 적은 세지 않는다', lanes[0].count === 1 && lanes.reduce((a, l) => a + l.count, 0) === 4);
check('막 나온 적은 "오는 중"이지 위험이 아니다', lanes[0].tier === 'watch' && lanes[0].fill > 0 && lanes[0].fill < 40, JSON.stringify(lanes[0]));
check('중간 보스가 있는 길은 따로 알린다', lanes[1].tier === 'pressed' && lanes[1].label === '중간 보스');
check('보스 길은 최고 단계 + 막대 가득', lanes[2].tier === 'critical' && lanes[2].label === '보스!' && lanes[2].fill === 100);
check('적이 없으면 전부 조용', combatLanePressure({ enemies: [] }).every((l) => l.tier === 'clear' && l.fill === 0));
check('상태가 없어도 터지지 않는다', combatLanePressure(null).length === 3);

/* 성문에 가까워질수록 단계가 내려가지 않는다 (같은 적 한 마리) */
{
  const order = ['clear', 'watch', 'pressed', 'critical'];
  let prev = 0, mono = true, prevFill = 0;
  for (let p = 0; p <= 1.0001; p += 0.05) {
    const [l] = combatLanePressure({ enemies: [{ route: 0, s: D.ROUTE_LENS[0] * p }] });
    const rank = order.indexOf(l.tier);
    if (rank < prev || l.fill < prevFill) mono = false;
    prev = rank; prevFill = l.fill;
  }
  check('적이 다가올수록 단계 · 막대가 줄지 않는다', mono && prev === 3);
}

/* 실제 엔진 상태를 읽어도 수가 맞고, 읽기가 상태를 바꾸지 않는다 */
{
  const state = E.createGame({ difficulty: 'normal', seed: 7 });
  E.startWave(state);
  for (let i = 0; i < 60 * 12; i++) E.tick(state, 1 / 60);
  const before = JSON.stringify(state.enemies);
  const read = combatLanePressure(state);
  const alive = state.enemies.filter((e) => !e.dead).length;
  check('엔진 상태의 살아 있는 적 수와 일치', read.reduce((a, l) => a + l.count, 0) === alive && alive > 0, `${alive}마리`);
  check('읽기만 한다 (상태 불변)', JSON.stringify(state.enemies) === before);
}

if (failed) process.exit(1);
console.log('\n✅ 길별 압박 검사 통과');
