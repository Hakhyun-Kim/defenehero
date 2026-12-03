/* =====================================================
 * 게임 엔진 (순수 로직, DOM/렌더링 없음) — 모듈 허브
 * 모든 소비자(main/ui/bot/scripts)는 이 파일 하나만 import 한다.
 *   engine/state.js    상태 생성 · 저장/불러오기
 *   engine/champion.js 별지기 능력치/성장/스킬
 *   engine/roster.js   용사 소환/조합/배치/판매/잔치
 *   engine/economy.js  성 업그레이드 · 수학 환급/재도전/힌트
 *   engine/combat.js   웨이브 생성 · 전투 틱 · 별지기 마법
 *   engine/weekly.js   주간 도전 — 주차 id · 씨앗 · 결과 비교
 *   engine/run-memory.js 판 기억 (가장 위험했던 순간 · 바빴던 길 · 센 적 · 빠른 풀이)
 *   engine/effects.js  피해 · 상태이상 · 처치 보상 (combat 이 쓰는 맨 아래층 — 허브로 내보내지 않는다)
 * ===================================================== */
export * from './engine/state.js';
export * from './engine/champion.js';
export * from './engine/roster.js';
export * from './engine/economy.js';
export * from './engine/combat.js';
export { recordFastSolve, summarizeRun } from './engine/run-memory.js';
export * from './engine/weekly.js';
