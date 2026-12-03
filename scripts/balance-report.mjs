/* =====================================================
 * 정책 비교 리포트 — "수학을 잘하면 성을 더 잘 지킨다"를 숫자로
 *
 * 밸런스 게이트(balance-check)는 프로필 셋(초보·보통·고수)을 비교하는데, 셋은
 * 정답률만이 아니라 배치 실력·성 관리·마법 사용까지 전부 다르다. 그래서 "고수가 오래 버틴다"는
 * 결과가 수학 덕인지 다른 실력 덕인지 가를 수 없다.
 *
 * 여기서는 **같은 시드 · 같은 플레이 방식(보통 프로필)** 으로 정답률 하나만 바꿔 돌린다.
 * 판마다 웨이브 구성·소환 결과가 똑같이 시작하므로, 차이는 오직 수학에서 나온다.
 * (constellation-defense 의 balance-report — "전술 없음 / 무작위 / 위협도 기반"을
 *  같은 시드로 비교하던 방식을 수학 관문에 맞게 옮김)
 *
 *   node scripts/balance-report.mjs [판수=40] [난이도=normal] [--json]
 * ===================================================== */
import * as D from '../src/data.js';
import { PROFILES } from '../src/bot.js';
import { playRun } from './balance-bot.mjs';

const args = process.argv.slice(2);
const runs = Number(args.find(a => /^\d+$/.test(a))) || 40;
const difficulty = args.find(a => Object.hasOwn(D.DIFFICULTIES, a)) || 'normal';
const json = args.includes('--json');
const seeds = Array.from({ length: runs }, (_, i) => i * 7919 + 13);   // balance-bot 과 같은 시드

const base = PROFILES['보통'];
export const POLICIES = [
  { key: 'skip',  label: '조합 안 함 (수학 안 풂)', P: { ...base, combineChance: 0 } },
  { key: 'acc45', label: '정답률 45%',              P: { ...base, combineChance: 1, acc: 0.45 } },
  { key: 'acc70', label: '정답률 70%',              P: { ...base, combineChance: 1, acc: 0.70 } },
  { key: 'acc90', label: '정답률 90%',              P: { ...base, combineChance: 1, acc: 0.90 } },
];

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

const waves = {};
const rows = POLICIES.map(({ key, label, P }) => {
  const res = seeds.map(seed => playRun(P, difficulty, seed));
  waves[key] = res.map(r => r.wave);
  return {
    key, label,
    medianWave: median(waves[key]),
    meanWave: Number(mean(waves[key]).toFixed(1)),
    solved: Number(mean(res.map(r => r.solved || 0)).toFixed(1)),
    bestTier: Number(mean(res.map(r => r.best)).toFixed(2)),
    mythicRuns: Math.round(mean(res.map(r => (r.mythics > 0 ? 1 : 0))) * 100),
    victory: Math.round(mean(res.map(r => (r.wave > D.VICTORY_WAVE ? 1 : 0))) * 100),
  };
});

/* 같은 시드끼리 짝지어 보면 "정답률이 오르면 오히려 덜 버티는 판"이 몇 개인지 보인다 */
const paired = (a, b) => ({
  better: waves[a].filter((w, i) => waves[b][i] > w).length,
  same: waves[a].filter((w, i) => waves[b][i] === w).length,
  worse: waves[a].filter((w, i) => waves[b][i] < w).length,
});
const p4590 = paired('acc45', 'acc90');
const pSkip90 = paired('skip', 'acc90');
/* 한글은 터미널에서 두 칸 — 표가 비뚤어지지 않게 */
const width = (t) => [...t].reduce((n, c) => n + (c > '\u1100' ? 2 : 1), 0);
const pad = (t, n) => t + ' '.repeat(Math.max(1, n - width(t)));

if (json) {
  console.log(JSON.stringify({ difficulty, runs, rows, paired: { acc45_vs_acc90: p4590, skip_vs_acc90: pSkip90 } }, null, 2));
} else {
  console.log(`\n=== 정책 비교 — ${D.DIFFICULTIES[difficulty].name} · 같은 시드 ${runs}판 · 플레이 방식은 '보통' 고정 ===\n`);
  console.log(pad('정책', 26) + '중앙값   평균  푼 문제  최고 등급  신화 판  승리');
  for (const r of rows) {
    console.log(
      r.label.padEnd(20 - [...r.label].filter(c => c > 'ᄀ').length) +
      `${String(r.medianWave).padStart(4)}  ${String(r.meanWave).padStart(5)}  ${String(r.solved).padStart(7)}  ${String(r.bestTier).padStart(9)}  ${String(r.mythicRuns + '%').padStart(6)}  ${String(r.victory + '%').padStart(4)}`);
  }
  console.log(`\n같은 시드 짝 비교 (웨이브 기준)`);
  console.log(`  정답률 45% → 90%: 더 버팀 ${p4590.better}판 · 같음 ${p4590.same}판 · 덜 버팀 ${p4590.worse}판`);
  console.log(`  조합 안 함 → 90%: 더 버팀 ${pSkip90.better}판 · 같음 ${pSkip90.same}판 · 덜 버팀 ${pSkip90.worse}판`);
  const ordered = rows[1].meanWave <= rows[2].meanWave && rows[2].meanWave <= rows[3].meanWave;
  console.log(ordered
    ? '\n✅ 정답률이 오를수록 평균 웨이브가 늘어난다 — 수학이 실제로 성을 지킨다'
    : '\n⚠ 정답률이 올라도 평균 웨이브가 늘지 않는 구간이 있다 — 수학 관문 보상을 확인하세요');
}
