/* =====================================================
 * 주간 도전 — 주차 id · 씨앗 · 결과 비교 (순수 함수, 규칙 수치는 balance/weekly.js)
 *
 * 같은 주차 id → 같은 씨앗 → 같은 state.rng → 같은 웨이브 구성·소환 결과로 시작한다.
 * 문제 출제는 일부러 Math.random 이라(엔진 규약) 문제는 아이마다 다르다 — 그래야
 * "답을 외워서 이기기"가 안 된다.
 * ===================================================== */
import * as D from '../data.js';

const WEEK_RE = /^\d{4}-W\d{2}$/;

/* ISO 주차 (월요일 시작). 시간대가 달라도 같은 날이면 같은 주가 되도록 UTC 날짜로 센다 */
export function weeklyId(date = new Date()) {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const week = Math.ceil((((utc - yearStart) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(week).padStart(2, '0')}`;
}

/* ?weekly · ?weekly=1 · ?weekly=current → 이번 주. 형식이 틀리면 null */
export function normalizeWeeklyId(value, now = new Date()) {
  if (value == null || value === '' || value === '1' || value === 'current') return weeklyId(now);
  return WEEK_RE.test(String(value)) ? String(value) : null;
}

export function seedForChallenge(id) {
  let hash = 2166136261;                       // FNV-1a — 같은 문자열은 어느 기기에서나 같은 씨앗
  for (const ch of `defenehero:${id}`) {
    hash ^= ch.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWeeklyChallenge(id) {
  const norm = normalizeWeeklyId(id);
  if (!norm) return null;
  return { kind: 'weekly', id: norm, seed: seedForChallenge(norm), endWave: D.WEEKLY.waves, difficulty: D.WEEKLY.difficulty };
}

/* 한 판의 결과 — 비교에 쓰는 값만 */
export function weeklyResult(state) {
  const cleared = !!state.challengeDone;
  return {
    id: state.challenge ? state.challenge.id : '',
    cleared,
    wave: cleared ? state.challenge.endWave : Math.max(1, state.wave),
    castlePct: cleared ? Math.round((state.castleHp / Math.max(1, state.castleMax)) * 100) : 0,
    firstTry: state.firstTryWins || 0,
  };
}

/* a 가 b 보다 나은가: 끝까지 버텼나 → 더 멀리 → 성 체력 → 한 번에 맞힌 문제 */
export function betterWeekly(a, b) {
  if (!b) return true;
  if (!a) return false;
  if (a.cleared !== b.cleared) return a.cleared;
  if (a.wave !== b.wave) return a.wave > b.wave;
  if (a.castlePct !== b.castlePct) return a.castlePct > b.castlePct;
  return a.firstTry > b.firstTry;
}
