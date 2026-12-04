/* 길별 압박 — 전투 HUD가 읽는 "어느 길이 위험한가" 요약.
 *
 * 엔진이 진실이고 이 모듈은 투영만 한다: 공개된 적 위치(route · s)를 세 길의
 * 짧은 판독값으로 바꾼다. 게임 결과에는 아무 영향이 없다.
 *
 * 왜 필요한가: 길이 세 갈래라 아이는 화면을 훑어야 위험한 쪽을 안다. "남은 몬스터 12"는
 * 얼마나 남았는지만 말하고 어디가 급한지는 말하지 않는다. 별똥별을 어디에 쓸지,
 * 벤치 용사를 어느 발판에 놓을지가 여기서 갈린다.
 * (constellation-defense 의 combat-focus 를 옮김 — DOM을 모르는 순수 함수라 Node 검사가 돌린다) */
import * as D from '../data.js';
import { tr } from '../i18n.js';

export const LANE_NAMES = tr(['왼쪽', '가운데', '오른쪽'], ['Left', 'Mid', 'Right']);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

/* 단계 문턱 — 진행도(가장 앞선 적이 길의 몇 %까지 왔나)와 무게(진행 + 보스 가중의 합).
 * 무게에 "마릿수 × 1"을 넣지 않는다: 원본(constellation-defense)은 한 판에 적이 몇 마리뿐이라
 * 넣었지만, 여기는 한 길에 열댓 마리가 줄지어 나와서 포탈을 나서자마자 빨갛게 떴다.
 * 시작부터 빨가면 정작 급할 때 구별이 안 된다 — 멀리 있는 적은 무게가 거의 0이어야 한다. */
const PRESSED = { progress: 0.55, score: 4 };
const CRITICAL = { progress: 0.82, score: 8 };

export function combatLanePressure(state) {
  const lanes = LANE_NAMES.map((name, route) => ({
    route, name, count: 0, maxProgress: 0, score: 0, boss: false, midBoss: false,
  }));

  for (const e of state?.enemies || []) {
    const lane = lanes[e.route];
    if (e.dead || !lane) continue;
    const progress = clamp01((Number(e.s) || 0) / (D.ROUTE_LENS[e.route] || 1));
    lane.count += 1;
    lane.maxProgress = Math.max(lane.maxProgress, progress);
    lane.boss ||= !!e.boss;
    lane.midBoss ||= !!e.midBoss;
    lane.score += progress * 2.5 + (e.boss ? 4 : e.midBoss ? 2 : e.elite ? 0.5 : 0);
  }

  return lanes.map((lane) => {
    let tier = 'clear';
    let label = tr('조용', 'Quiet');
    if (lane.count) {
      tier = 'watch';
      label = tr('오는 중', 'Coming');
      if (lane.maxProgress >= PRESSED.progress || lane.score >= PRESSED.score || lane.midBoss) {
        tier = 'pressed';
        label = lane.midBoss ? tr('중간 보스', 'Mid-boss') : tr('위험', 'Danger');
      }
      if (lane.maxProgress >= CRITICAL.progress || lane.score >= CRITICAL.score || lane.boss) {
        tier = 'critical';
        label = lane.boss ? tr('보스!', 'Boss!') : tr('성문 앞!', 'At the gate!');
      }
    }
    /* 막대는 "얼마나 가까이 왔나"가 주(72%), 무게가 보조(28%). 보스가 있으면 꽉 채운다. */
    const fill = lane.boss ? 100 : lane.count
      ? Math.max(6, Math.round(clamp01(lane.maxProgress * 0.72 + Math.min(lane.score, 10) / 10 * 0.28) * 100))   // 적이 있으면 막대가 비어 보이지 않게
      : 0;
    return { ...lane, score: Number(lane.score.toFixed(2)), fill, tier, label };
  });
}
