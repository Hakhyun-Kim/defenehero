/* =====================================================
 * 기기 저장소(localStorage) — 판이 아니라 기기에 속하는 것들.
 * 별조각 · 별의 축복 · 최고 기록 · 그래픽/이야기 설정 · 자동 저장 · 별지기 꾸미기.
 * ===================================================== */
import * as D from '../data.js';

/* localStorage 는 사용자가(또는 깨진 쓰기가) 고칠 수 있는 입력이다 — 저장 파일처럼 읽을 때 거른다.
 * 'null' 이 들어 있으면 JSON.parse 는 null 을 돌려주고, 그 위에서 .name 을 읽다가 첫 화면이 죽었다.
 * 숫자 칸에 글자가 들어 있으면 NaN 이 별조각 계산을 타고 번졌다. (scripts/storage-check.mjs) */
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const readJson = (key, dflt) => {
  try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return isObj(v) ? v : dflt; }
  catch { return dflt; }
};
const readCount = (key) => {
  const n = Number(localStorage.getItem(key) || 0);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

export const store = {
  get shards() { return readCount('mathdef_shards'); },
  set shards(v) { localStorage.setItem('mathdef_shards', String(v)); },
  get meta() { return readJson('mathdef_meta', {}); },
  set meta(v) { localStorage.setItem('mathdef_meta', JSON.stringify(v)); },
  get diff() { return localStorage.getItem('mathdef_diff') || 'normal'; },
  set diff(v) { localStorage.setItem('mathdef_diff', v); },
  best(diff) { return readCount(`mathdef_best_${diff}`); },
  setBest(diff, w) { localStorage.setItem(`mathdef_best_${diff}`, String(w)); },
  get gfx() { return localStorage.getItem('mathdef_gfx'); },
  set gfx(v) { localStorage.setItem('mathdef_gfx', v); },
  /* 배경 장식 끄기 — 너무 느린 기기에서 한 번 켜지면 계속 유지된다.
   * 장식을 켜고 끄는 건 지형·카메라까지 바뀌는 일이라 실행 중엔 못 바꾼다.
   * 그래서 "다음에 켤 때부터"로 미룬다. */
  get decorOff() { return localStorage.getItem('mathdef_decor_off') === '1'; },
  set decorOff(v) { localStorage.setItem('mathdef_decor_off', v ? '1' : '0'); },
  get storyOff() { return localStorage.getItem('mathdef_story_off') === '1'; },
  set storyOff(v) { localStorage.setItem('mathdef_story_off', v ? '1' : '0'); },
  /* 자동 저장 슬롯 (웨이브가 끝날 때마다 갱신, 함락되면 삭제) */
  get autosave() { return readJson('mathdef_autosave', null); },
  set autosave(v) {
    if (v == null) localStorage.removeItem('mathdef_autosave');
    else localStorage.setItem('mathdef_autosave', JSON.stringify(v));
  },
  /* 별지기 꾸미기(이름·옷장) — 판이 아니라 기기에 속한다. 판이 끝나도 "내 캐릭터"는 남는다 */
  get champCfg() { return readJson('mathdef_champ', {}); },
  set champCfg(v) { localStorage.setItem('mathdef_champ', JSON.stringify(v)); },
  /* 서른 번째 아침(승리) 횟수 — [n]번째 원소 = n회차에서의 클리어 수가 아니라 총합만 센다 */
  get victories() { return readCount('mathdef_victories'); },
  set victories(v) { localStorage.setItem('mathdef_victories', String(v)); },
  /* 주간 도전 최고 기록 — 이번 주 것 하나만 남긴다 (지난주 기록은 새 주의 첫 판이 덮는다) */
  get weekly() { return readJson('mathdef_weekly', null); },
  set weekly(v) { localStorage.setItem('mathdef_weekly', JSON.stringify(v)); },
  get trialClears() { return readCount('mathdef_trial_clears'); },
  set trialClears(v) { localStorage.setItem('mathdef_trial_clears', String(v)); },
};

/* 별지기의 지금 이름 — 토스트·이야기가 전부 이걸 부른다 */
export const heroName = () => D.champNameOf(store.champCfg.name);

/* =====================================================
 * 누적 기록 — 도감 · 수학 성장 · 업적 (전부 기기 저장)
 * 처치마다 localStorage에 쓰면 아깝다: 메모리에 들고 있다가
 * flushRecords()로 미룬다 (autoSave와 같은 타이밍 + pagehide).
 * ===================================================== */
/* 기본값과 같은 모양인 칸만 받아들인다 — {"heroes":null} 같은 값이 그대로 덮이면
 * 첫 기록을 쌓는 순간(codex.heroes[key]) 터진다. */
const load = (key, dflt) => {
  const saved = readJson(key, {});
  for (const k of Object.keys(dflt)) {
    const v = saved[k];
    if (typeof dflt[k] === 'number') { if (Number.isFinite(v) && v >= 0) dflt[k] = v; }
    else if (isObj(v)) dflt[k] = v;
  }
  return dflt;
};

/* 도감: 만들어 본 용사(직업:등급 → 횟수) · 물리친 몬스터(종류 → 마릿수) */
export const codex = load('mathdef_codex', { heroes: {}, kills: {} });
/* 수학 성장: 전체 합계 + 유형별("학년|유형 이름") 풀이 수·정답·한 번에 */
export const mathLog = load('mathdef_mathlog', { total: 0, correct: 0, clean: 0, types: {} });
/* 업적: 달성한 key → 1. 한 번 달성하면 영원히 남는다 */
export const earned = readJson('mathdef_achievements', {});

let dirty = false;
export function markDirty() { dirty = true; }
export function flushRecords() {
  if (!dirty) return;
  dirty = false;
  localStorage.setItem('mathdef_codex', JSON.stringify(codex));
  localStorage.setItem('mathdef_mathlog', JSON.stringify(mathLog));
  localStorage.setItem('mathdef_achievements', JSON.stringify(earned));
}

export function codexAddHero(cls, tier) {
  const key = `${cls}:${tier}`;
  codex.heroes[key] = (codex.heroes[key] || 0) + 1;
  dirty = true;
}
export function codexAddKill(type) {
  codex.kills[type] = (codex.kills[type] || 0) + 1;
  dirty = true;
}

/* 문제 하나의 결과를 누적한다. clean = 한 번에·힌트 없이 */
export function mathAdd(grade, label, ok, clean) {
  mathLog.total++;
  if (ok) mathLog.correct++;
  if (clean) mathLog.clean++;
  const key = `${grade}|${label || '기타'}`;   // i18n-ok — 기록 열쇠 (보여 줄 땐 사전으로 바꾼다)
  const t = mathLog.types[key] || (mathLog.types[key] = { t: 0, c: 0, cl: 0 });
  t.t++;
  if (ok) t.c++;
  if (clean) t.cl++;
  dirty = true;
}
