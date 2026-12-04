/* =====================================================
 * 판 기억 — 숫자 합계 말고 "이번 판의 순간들"
 *
 * 결과 화면은 처치 수 · 정답률 같은 합계만 보여 줬다. 합계는 다 비슷해 보여서
 * 아이가 "이번 판은 뭐가 달랐지?"를 말할 거리가 없다. 여기서는 판 안에서 한 번뿐이던
 * 순간을 기억한다 — 가장 위험했던 때, 가장 바빴던 길, 가장 센 적을 쓰러뜨린 것,
 * 가장 빨리 맞힌 문제.
 *
 * 순수 기록만 한다: 난수를 부르지 않고 게임 결과에 영향이 없다 (밸런스 봇 결과가 그대로다).
 * 저장 파일에도 담기므로 restoreRunMemory 가 값 하나하나를 의심한다.
 * (constellation-defense 의 engine/run-memory.js 를 이 게임의 사건에 맞게 옮김)
 * ===================================================== */
import * as D from '../data.js';
import { tr, T } from '../i18n.js';

const LANES = 3;

export function createRunMemory() {
  return {
    killsByLane: [0, 0, 0],
    hitsByLane: [0, 0, 0],
    lowestCastle: null,          // { pct, wave } — 성 체력이 가장 낮았던 순간
    bestCombo: 0,
    toughest: null,              // { name, hp, wave } — 쓰러뜨린 적 중 체력이 가장 컸던 것
    fastest: null,               // { sec, label } — 한 번에 맞힌 문제 중 가장 빨랐던 것
  };
}

const mem = (state) => (state.runMemory ||= createRunMemory());

export function recordKill(state, e) {
  const m = mem(state);
  if (e.route >= 0 && e.route < LANES) m.killsByLane[e.route]++;
  m.bestCombo = Math.max(m.bestCombo, state.combo ? state.combo.count : 0);
  if (!m.toughest || e.maxHp > m.toughest.hp) m.toughest = { name: e.name, hp: e.maxHp, wave: state.wave };
}

export function recordCastleHit(state, e) {
  const m = mem(state);
  if (e.route >= 0 && e.route < LANES) m.hitsByLane[e.route]++;
  const pct = Math.round((state.castleHp / Math.max(1, state.castleMax)) * 100);
  if (!m.lowestCastle || pct < m.lowestCastle.pct) m.lowestCastle = { pct, wave: state.wave };
}

/* 수학 관문(app/mathflow)이 한 번에·힌트 없이 맞혔을 때 부른다 */
export function recordFastSolve(state, sec, label) {
  if (!Number.isFinite(sec) || sec < 0) return;
  const m = mem(state);
  const s = Math.round(sec * 10) / 10;
  if (!m.fastest || s < m.fastest.sec) m.fastest = { sec: s, label: String(label || '') };
}

/* 저장 파일에서 — 모양이 틀리면 버리고, 수는 범위로 자른다 */
export function restoreRunMemory(raw) {
  const m = createRunMemory();
  if (!raw || typeof raw !== 'object') return m;
  const count = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(1e9, Math.round(v))) : 0);
  const str = (v) => (typeof v === 'string' ? v.slice(0, 40) : '');
  for (const k of ['killsByLane', 'hitsByLane']) {
    m[k] = [0, 1, 2].map((i) => count(Array.isArray(raw[k]) ? raw[k][i] : 0));
  }
  m.bestCombo = count(raw.bestCombo);
  const lc = raw.lowestCastle;
  if (lc && Number.isFinite(lc.pct)) m.lowestCastle = { pct: Math.max(0, Math.min(100, Math.round(lc.pct))), wave: count(lc.wave) || 1 };
  const t = raw.toughest;
  if (t && Number.isFinite(t.hp) && str(t.name)) m.toughest = { name: str(t.name), hp: count(t.hp), wave: count(t.wave) || 1 };
  const f = raw.fastest;
  if (f && Number.isFinite(f.sec) && f.sec >= 0) m.fastest = { sec: Math.min(999, Math.round(f.sec * 10) / 10), label: str(f.label) };
  return m;
}

const LANE_NAMES = tr(['왼쪽', '가운데', '오른쪽'], ['left', 'middle', 'right']);

/* 결과 화면에 보여 줄 문장들 — 있는 기억만. 빈 판(0웨이브 함락 등)이면 빈 배열 */
export function summarizeRun(state) {
  const m = restoreRunMemory(state && state.runMemory);
  const lines = [];
  if (m.lowestCastle && m.lowestCastle.pct < 100) {
    lines.push(m.lowestCastle.pct <= 0
      ? tr(`🏰 ${m.lowestCastle.wave}웨이브에서 성이 무너졌어요`, `🏰 The castle fell on wave ${m.lowestCastle.wave}`)
      : tr(`😰 가장 위험했던 순간: ${m.lowestCastle.wave}웨이브, 성 체력 ${m.lowestCastle.pct}%`,
        `😰 Closest call: wave ${m.lowestCastle.wave}, castle at ${m.lowestCastle.pct}%`));
  }
  const busiest = m.killsByLane.indexOf(Math.max(...m.killsByLane));
  if (m.killsByLane[busiest] > 0) {
    const leaks = Math.max(...m.hitsByLane);
    const leaky = leaks > 0 ? m.hitsByLane.indexOf(leaks) : -1;
    lines.push(tr(`🛣️ 가장 바빴던 길: ${LANE_NAMES[busiest]} (${m.killsByLane[busiest]}마리 처치)`,
      `🛣️ Busiest road: ${LANE_NAMES[busiest]} (${m.killsByLane[busiest]} defeated)`)
      + (leaky >= 0 ? tr(` · 가장 많이 뚫린 길: ${LANE_NAMES[leaky]} (${leaks}번)`, ` · most breached: ${LANE_NAMES[leaky]} (${leaks}×)`)
        : tr(' · 한 번도 안 뚫렸어요!', ' · never breached!')));
  }
  if (m.toughest) lines.push(tr(`💥 가장 센 적: ${m.toughest.name} (체력 ${m.toughest.hp.toLocaleString()}, ${m.toughest.wave}웨이브)`,
    `💥 Toughest enemy: ${m.toughest.name} (HP ${m.toughest.hp.toLocaleString()}, wave ${m.toughest.wave})`));
  if (m.bestCombo >= D.COMBO.x2At) lines.push(tr(`🔥 최고 연속 처치: ${m.bestCombo}콤보`, `🔥 Best combo: ${m.bestCombo}`));
  /* 유형 이름은 기록 열쇠라 한국어로 저장된다 — 보여 줄 때만 사전으로 바꾼다 */
  if (m.fastest) lines.push(tr(`⚡ 가장 빨리 맞힌 문제: ${m.fastest.sec}초${m.fastest.label ? ` (${m.fastest.label})` : ''}`,
    `⚡ Fastest answer: ${m.fastest.sec}s${m.fastest.label ? ` (${T(m.fastest.label)})` : ''}`));
  return lines;
}
