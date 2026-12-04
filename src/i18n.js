/* =====================================================
 * 언어 (ko / en) — 순수 모듈. DOM·THREE 없이 Node 에서도 불린다.
 *
 * 문장은 쓰는 자리에 두 언어를 나란히 적는다: tr(`${n}웨이브`, `Wave ${n}`).
 * 사전(한국어 원문 → 영어)을 따로 두고 화면에 붙은 글자를 나중에 바꾸는 방식
 * (constellation-defense 의 i18n.js)은 숫자가 끼어드는 문장마다 정규식이 하나씩
 * 늘었고, 문장 하나를 고치면 사전 열쇠가 조용히 어긋났다. 나란히 적으면 고칠 때
 * 두 언어가 같은 눈앞에 있다.
 * 사전(T)은 데이터 이름처럼 "같은 낱말이 여러 화면에 나오는" 것에만 쓴다.
 *
 * 번역하지 않는 것: 저장 키·용사 key·밸런스 수치·봇 프로필 이름('보통' 등 — 스크립트 인자).
 * 언어는 판의 결과를 바꾸지 않는다 — 엔진 이벤트의 글자만 바뀐다.
 * ===================================================== */

export const SUPPORTED_LOCALES = Object.freeze(['ko', 'en']);
export const LANG_KEY = 'mathdef_lang';

export function normalizeLocale(v) {
  return String(v || '').toLowerCase().startsWith('en') ? 'en' : 'ko';
}

/* 우선순위: ?lang= > 기기에 저장한 선택 > 브라우저 언어.
 * 이 모듈이 다른 모듈보다 먼저 평가되므로(가져오는 쪽이 늘 이것을 import 한다)
 * 모듈 맨 위에서 만든 글자도 처음부터 맞는 언어로 나온다. */
/* 영어판이 다 옮겨지기 전에는 브라우저 언어로 영어를 켜지 않았다 (?lang=en · 🌐 버튼으로만).
 * 수학 문제까지 옮긴 뒤로는 켠다 — 한국어가 아닌 브라우저는 처음부터 영어로 연다. */
const AUTO_FROM_BROWSER = true;
function detectLocale() {
  /* Node(검증 스크립트)는 한국어 원본으로 돈다 — Node 21+ 에도 navigator.language 가 있어서
   * 창(window)이 없으면 아예 묻지 않는다. 영어로 돌리려면 DEFENEHERO_LANG=en
   * (데이터 표는 import 순간에 글자가 정해지므로 setLocale 로는 늦다). */
  if (typeof window === 'undefined') {
    try { return normalizeLocale(process.env.DEFENEHERO_LANG || 'ko'); } catch { return 'ko'; }
  }
  try {
    const q = typeof location !== 'undefined' ? new URLSearchParams(location.search).get('lang') : null;
    if (q) return normalizeLocale(q);
  } catch { /* location 없는 환경 */ }
  try {
    const s = typeof localStorage !== 'undefined' ? localStorage.getItem(LANG_KEY) : null;
    if (s) return normalizeLocale(s);
  } catch { /* 저장소 막힘 */ }
  try {
    /* 브라우저가 한국어가 아니면 영어 — 한국어 화면을 못 읽는 사람에게 한국어로 여는 것이
     * 영어를 읽는 한국 어린이에게 영어로 여는 것보다 훨씬 나쁘다. (설정에서 바로 바꿀 수 있다) */
    /* navigator.languages 는 사용자가 브라우저에 적어 둔 선호 순서다 — 첫 언어만 보면
     * "영어 UI 브라우저 + 선호 언어 한국어" 인 한국 가정이 영어로 열린다. 순서대로 훑어
     * 지원하는 언어가 처음 나오는 쪽을 고른다 (흔한 웹앱의 Accept-Language 처리와 같다). */
    if (AUTO_FROM_BROWSER && typeof navigator !== 'undefined') {
      const prefs = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language])
        .map(l => String(l || '').toLowerCase());
      for (const l of prefs) {
        if (l.startsWith('ko')) return 'ko';
        if (l.startsWith('en')) return 'en';
      }
      if (prefs.some(Boolean)) return 'en';   // 둘 다 없으면 영어 — 한국어를 못 읽을 가능성이 더 크다
    }
  } catch { /* navigator 없는 환경 */ }
  return 'ko';
}

let active = detectLocale();

export const getLocale = () => active;
export const isEn = () => active === 'en';
export function setLocale(v) { active = normalizeLocale(v); return active; }

/** 같은 자리에 두 언어 — 지금 언어 쪽을 돌려준다. */
export const tr = (ko, en) => (active === 'en' ? en : ko);

/* ---------- 사전: 여러 화면에 반복되는 낱말 ---------- */
const DICT = new Map();
export function addTerms(obj) { for (const [k, v] of Object.entries(obj)) DICT.set(k, v); }
/** 사전 번역 — 없으면 원문 그대로 (모르는 낱말을 짐작해 바꾸지 않는다). */
export const T = (ko) => (active === 'en' && DICT.has(ko) ? DICT.get(ko) : ko);
export const hasTerm = (ko) => DICT.has(ko);
export const termEntries = () => [...DICT.entries()];

/** 영어 수 세기 — 1 hero / 2 heroes */
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
/** 영어 서수 — 1st 2nd 3rd 4th 11th 12th 13th 21st */
export function ordinal(n) {
  const m100 = n % 100, m10 = n % 10;
  if (m100 >= 11 && m100 <= 13) return `${n}th`;
  return `${n}${m10 === 1 ? 'st' : m10 === 2 ? 'nd' : m10 === 3 ? 'rd' : 'th'}`;
}

export const HANGUL = /[ᄀ-ᇿ㄰-㆏가-힣]/;
