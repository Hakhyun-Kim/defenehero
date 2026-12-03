/* =====================================================
 * 피해 · 상태이상 · 처치 보상 — 전투 규칙의 맨 아래층
 *
 * 왜 combat.js 에서 떼어 냈나: 용사 공격 · 별지기 · 성탑 · 별똥별 · 은하수가 모두
 * "피해를 주고, 죽으면 골드·콤보·경험치를 준다"는 같은 규칙을 쓴다. 이게 틱 루프 한가운데
 * 묻혀 있으면 새 공격 수단(예: 전술 문제의 보상 효과)을 붙일 때 combat 내부를 import 해야 하고,
 * Unity 이식에서도 Simulation 을 나눌 경계가 안 보인다. 여기는 combat 을 모른다 — 아래로만 의존.
 * (constellation-defense 의 engine/effects.js 와 같은 경계)
 * ===================================================== */
import * as D from '../data.js';
import { champKillXp, gainChampXp, chargeUlt } from './champion.js';
import { recordKill } from './run-memory.js';

export function damageEnemy(state, e, dmg, events, kind = 'hit', healOnKill = 0) {
  if (e.dead) return;
  e.hp -= dmg;
  events.push({ type: 'enemyHit', x: e.x, y: e.y - e.size / 2, dmg, kind });
  if (e.hp <= 0) {
    e.dead = true;
    state.kills++;
    if (e.boss) state.bossKills++;
    if (e.midBoss) state.midBossKills++;
    state.combo.count++;
    state.combo.timer = D.COMBO.window;
    const mul = state.combo.count >= D.COMBO.x3At ? 3 : state.combo.count >= D.COMBO.x2At ? 2 : 1;
    const gold = e.gold * mul;
    state.gold += gold;
    state.goldEarned += gold;
    events.push({
      type: 'kill', x: e.x, y: e.y, gold, etype: e.type,
      boss: e.boss, midBoss: e.midBoss, name: e.name,
      combo: state.combo.count, mul,
    });
    recordKill(state, e);
    /* 성기사: 처치 시 성 회복 */
    if (healOnKill > 0 && state.castleHp < state.castleMax) {
      state.castleHp = Math.min(state.castleMax, state.castleHp + healOnKill);
      events.push({ type: 'castleHeal', amount: healOnKill, x: e.x, y: e.y });
    }
    /* 별지기 — 모든 처치가 경험치와 은하수 충전이 된다 (직접 처치 보너스는 champStrike가 얹는다) */
    if (state.champ) {
      gainChampXp(state, champKillXp(e), events);
      chargeUlt(state,
        e.boss ? D.ULT.boss : e.midBoss ? D.ULT.mid : e.elite ? D.ULT.elite : D.ULT.kill, events);
    }
  }
}

export function applyBurn(e, dmg, ratio) {
  e.burn = { dps: Math.max(1, Math.round(dmg * ratio)), t: D.BURN_DUR };
}
export function applySlow(e, s) {
  if (e.slowT > 0) e.slowMul = Math.min(e.slowMul, s.mul);
  else e.slowMul = s.mul;
  e.slowT = Math.max(e.slowT, s.dur);
}

/* 방패 장벽: 적을 완전히 멈춘다 (보스는 강하게 저항, 직후 잠시 면역) */
export function applyStun(e, dur) {
  if (e.stunImmuneT > 0) return false;
  const d = dur * ((e.boss || e.midBoss) ? D.STUN_BOSS_MUL : 1);
  e.stunT = d;
  e.stunImmuneT = d + D.STUN_IMMUNE;
  return true;
}
