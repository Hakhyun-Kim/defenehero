/* =====================================================
 * 홈 화면에 추가(PWA) — 서비스 워커 등록 · 설치 버튼 · 한 번뿐인 권유
 *
 * 아이들은 주소를 외우지 못한다. 부모가 한 번 홈 화면에 올려 주면 그다음부터는
 * 아이 혼자 아이콘을 눌러 켠다 — 그래서 폰 브라우저에서는 설치를 한 번 권한다.
 *
 * 두 갈래다:
 *   · 안드로이드 크롬(·엣지·삼성 인터넷): 브라우저가 beforeinstallprompt 를 주면 그걸 쥐고
 *     있다가 버튼을 눌렀을 때 prompt() 로 진짜 설치 창을 띄운다.
 *   · iOS 사파리: 코드로 설치 창을 띄울 방법이 아예 없다. 공유 → 홈 화면에 추가 순서를
 *     그림처럼 알려 주는 안내 창만 띄운다.
 * 카카오톡·네이버 같은 앱 안 브라우저는 홈 화면에 올릴 수 없으니 버튼을 내지 않는다.
 *
 * 서비스 워커는 웹에서만 — 안드로이드 앱은 파일을 앱 안에 들고 있고, 데스크톱(Electron)은
 * 자기 프로토콜로 열며, itch.io 는 남의 페이지 안 iframe 이라 범위가 엉뚱하게 잡힌다.
 * 아무것도 수집하지 않는다(설치 여부도 보내지 않는다).
 * ===================================================== */
import { tr, isEn } from '../i18n.js';

const NUDGE_KEY = 'mathdef_install_nudge';
const NUDGE_AFTER_WAVE = 3;        // 게임이 마음에 들었는지 알 만큼은 해 본 뒤에 권한다
const NUDGE_SHOW_MS = 15000;

const ua = () => (typeof navigator !== 'undefined' && navigator.userAgent) || '';

export function isStandalone() {
  try {
    if (navigator.standalone) return true;              // iOS 홈 화면에서 켠 경우
    return ['standalone', 'fullscreen', 'minimal-ui']
      .some((m) => matchMedia(`(display-mode: ${m})`).matches);
  } catch { return false; }
}

function isIOS() {
  /* iPadOS 13+ 사파리는 스스로를 맥이라고 소개한다 — 터치 지점 수로 가른다 */
  return /iPad|iPhone|iPod/.test(ua()) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

/* 앱 안 브라우저 — 공유 메뉴에 "홈 화면에 추가"가 없다 */
function isInAppBrowser() {
  return /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp/i.test(ua());
}

function canUseServiceWorker(params, nativeApp) {
  if (nativeApp || params.has('nosw')) return false;
  if (!('serviceWorker' in navigator)) return false;
  try { if (window.top !== window) return false; } catch { return false; }   // 남의 iframe (itch.io)
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  return location.protocol === 'https:' || (location.protocol === 'http:' && local);
}

/* ctx: { params, nativeApp, handheld, isDemo(), onInstalled() }
 * 돌려주는 maybeNudge(wave) 를 웨이브가 끝날 때 부른다. */
export function setupPwa(ctx) {
  const { params, nativeApp, handheld } = ctx;
  const $ = (id) => document.getElementById(id);
  const btn = $('installBtn'), section = $('optInstall');
  const chip = $('installChip'), modal = $('installModal');
  let deferred = null;
  let chipT = 0;

  if (canUseServiceWorker(params, nativeApp)) {
    const reg = () => navigator.serviceWorker.register('sw.js').catch(() => { /* 사설 모드 등 — 게임은 그대로 */ });
    /* 첫 화면을 그리는 동안 저장본 내려받기가 끼어들지 않게 load 뒤로 미룬다 */
    if (document.readyState === 'complete') reg();
    else window.addEventListener('load', reg, { once: true });
  }

  /* 영어판은 홈 화면 이름도 영어로 — iOS 는 "추가"를 누르는 순간 이 값을 읽는다 */
  if (isEn()) {
    const t = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (t) t.setAttribute('content', 'Hero Math');
  }

  const iosManual = () => !nativeApp && isIOS() && !isInAppBrowser() && !isStandalone();
  const available = () => !nativeApp && !isStandalone() && (!!deferred || iosManual());

  function refresh() {
    const on = available();
    btn?.classList.toggle('hidden', !on);
    section?.classList.toggle('hidden', !on);
    if (!on) hideChip();
  }

  function hideChip() {
    clearTimeout(chipT);
    chip?.classList.add('hidden');
  }

  async function install() {
    hideChip();
    if (deferred) {
      const ev = deferred;
      deferred = null;                       // prompt() 는 한 번만 쓸 수 있다
      try { ev.prompt(); await ev.userChoice; } catch { /* 이미 쓴 이벤트 */ }
      refresh();
    } else if (iosManual()) {
      modal?.classList.remove('hidden');
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    /* 크롬이 스스로 띄우는 아래쪽 띠를 막고, 우리 버튼으로만 띄운다 —
     * 웨이브 한가운데에서 띠가 올라와 발판을 가리면 안 된다 */
    e.preventDefault();
    deferred = e;
    refresh();
  });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    refresh();
    ctx.onInstalled?.();
  });

  btn?.addEventListener('click', install);
  $('installChipYes')?.addEventListener('click', install);
  $('installChipNo')?.addEventListener('click', hideChip);
  $('installClose')?.addEventListener('click', () => modal?.classList.add('hidden'));
  modal?.addEventListener('click', (e) => { if (e.target === modal) modal.classList.add('hidden'); });

  refresh();

  return {
    /* 폰 브라우저에서 딱 한 번. 데모(봇)·넓은 화면·이미 설치한 사람에게는 권하지 않는다 */
    maybeNudge(wave) {
      if (wave < NUDGE_AFTER_WAVE || !handheld || ctx.isDemo?.() || !available() || !chip) return;
      try {
        if (localStorage.getItem(NUDGE_KEY)) return;
        localStorage.setItem(NUDGE_KEY, '1');
      } catch { return; }               // 기억할 수 없으면 매 판 조르게 되니 아예 안 한다
      chip.classList.remove('hidden');
      clearTimeout(chipT);
      chipT = setTimeout(hideChip, NUDGE_SHOW_MS);
    },
    install,
    get available() { return available(); },
  };
}

export const installedToast = () => tr('📲 홈 화면에 추가됐어요! 다음엔 아이콘으로 바로 켜요', '📲 Added to your home screen! Open it from the icon next time');
