/* =====================================================
 * 친구에게 알리기 — 카카오톡 공유 · 기기 공유창 · 링크 복사
 *
 * 누가 쓰나: 대부분 초등학생의 부모. 아이가 한 판을 끝낸 결과 화면에서
 * "우리 애가 12웨이브까지 갔어요" 를 단톡방에 바로 보내는 흐름을 노린다.
 *
 * 순서 (되는 것 중 첫째):
 *   ① 카카오톡 — 웹판(play.metah.dev)에서, 키가 있을 때만. 카드 모양(그림·제목·버튼) 메시지.
 *   ② 기기 공유창 — navigator.share (폰 브라우저). 여기서도 카톡을 고를 수 있다.
 *   ③ 링크 복사 — 데스크톱 · 공유창이 없는 곳.
 *
 * 어린이 앱이라 지키는 것:
 *   - 카카오 SDK 는 **누르기 전에는 불러오지 않는다.** 결과 화면을 연 것만으로 제3자 스크립트가
 *     오가지 않게 — 부모가 공유를 누른 순간에만 카카오 서버와 말한다.
 *   - **안드로이드 앱(Play)에서는 절대 불러오지 않는다.** 스토어에 "수집하는 데이터 없음"으로
 *     신고했고, 가족 정책은 SDK 가 하는 일도 앱의 수집으로 본다 (analytics.js 와 같은 결정).
 *     네이티브 판별은 window.Capacitor 존재 여부가 아니라 isNativePlatform() — 웹에도 shim 이 있다.
 *   - 공유에 애널리틱스 이벤트를 붙이지 않는다. 공유는 추적이 늘어나는 일이 아니어야 한다.
 *   - 메시지에는 판 기록(웨이브·정답 수)만 담는다. 별지기 이름처럼 아이가 직접 친 글자는 넣지 않는다.
 * ===================================================== */
import { tr } from '../i18n.js';
import { isNativeApp } from './layout.js';
import { KAKAO_JS_KEY } from './kakao.config.js';

/* 공유되는 주소 — 어디서 공유하든(앱·itch·데스크톱) 친구는 웹판으로 들어온다 */
export const PLAY_URL = 'https://play.metah.dev/';
/* 링크 미리보기 그림 — index.html 의 og:image 와 같은 파일. 절대 주소여야 카카오가 가져간다 */
const IMAGE_URL = PLAY_URL + 'og-image.png';

/* 카카오 콘솔의 "JavaScript SDK 도메인"에 등록한 곳만. 다른 곳(fork·itch iframe·로컬)에서
 * init 하면 카카오가 거절해 버튼이 먹통이 되므로, 처음부터 ②③ 으로 간다. */
const KAKAO_HOSTS = ['play.metah.dev'];

/* SDK 판과 무결성 해시 — 카카오 문서(JavaScript > 다운로드)에 적힌 값 그대로.
 * integrity 가 있으면 CDN 의 파일이 바뀌었을 때 브라우저가 실행을 거부한다 (② 로 떨어진다).
 * 판을 올릴 때는 두 줄을 함께 바꾼다. */
const SDK_URL = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js';
const SDK_SRI = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj';

export function kakaoAvailable() {
  if (typeof window === 'undefined' || !KAKAO_JS_KEY) return false;
  if (isNativeApp()) return false;
  return KAKAO_HOSTS.includes(window.location.hostname);
}

let sdkPromise = null;
function loadKakao() {
  if (window.Kakao && window.Kakao.isInitialized && window.Kakao.isInitialized()) return Promise.resolve(window.Kakao);
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = SDK_URL;
    s.integrity = SDK_SRI;
    s.crossOrigin = 'anonymous';
    s.async = true;
    s.onload = () => {
      try {
        if (!window.Kakao.isInitialized()) window.Kakao.init(KAKAO_JS_KEY.trim());
        resolve(window.Kakao);
      } catch (e) { reject(e); }
    };
    s.onerror = () => reject(new Error('kakao sdk load failed'));
    document.head.appendChild(s);
  }).catch(e => { sdkPromise = null; throw e; });   // 망이 잠깐 끊겼으면 다음 누름에 다시
  return sdkPromise;
}

/* 버튼 글자 — 카톡이 되는 곳에서만 카톡이라고 쓴다 (안 되는데 카톡이라 쓰면 거짓말이 된다) */
export function shareLabel() {
  return kakaoAvailable() ? tr('💬 카카오톡 공유', '💬 Share on KakaoTalk') : tr('🔗 친구에게 알리기', '🔗 Tell a friend');
}

/* 위쪽 줄 버튼 — 판 기록 없이 게임만 소개한다 (결과 화면 버튼이 기록을 보낸다).
 * 손안 화면 가로 배치에서는 줄에 자리가 없어 CSS 가 글자를 숨기고 💬 만 남긴다 — 그래서 두 조각으로 나눈다. */
export function inviteLabelParts() {
  return { icon: kakaoAvailable() ? '💬' : '🔗', text: tr('게임 공유', 'Share game') };
}

/* 판 기록 → 메시지 글자. victory 면 30웨이브 완주. invite 면 기록 없이 게임 소개. */
export function shareText(state, { victory = false, invite = false } = {}) {
  if (invite) return {
    title: tr('🏰 용사 수학 디펜스 — 같이 해요!', '🏰 Hero Math Defense — play with me!'),
    desc: tr('수학을 풀어 용사를 키우고 성을 지키는 초등 수학 디펜스 게임 · 설치 없이 무료',
      'Solve math to power up heroes and defend the castle · free, no install'),
  };
  const rate = state.solved ? Math.round((state.correct / state.solved) * 100) : 0;
  const title = victory
    ? tr('🌅 용사 수학 디펜스 30웨이브 완주!', '🌅 Cleared all 30 waves in Hero Math Defense!')
    : tr(`🏰 용사 수학 디펜스 ${state.wave}웨이브 도달!`, `🏰 Reached wave ${state.wave} in Hero Math Defense!`);
  const desc = state.solved
    ? tr(`수학 ${state.solved}문제 중 ${state.correct}개 정답 (${rate}%) · 수학을 풀어 용사를 키우는 초등 디펜스 게임`,
      `${state.correct} of ${state.solved} math problems right (${rate}%) · a defense game where solving math grows your heroes`)
    : tr('수학을 풀어 용사를 키우는 초등 디펜스 게임', 'A defense game where solving math grows your heroes');
  return { title, desc };
}

/* 반환: 'kakao' | 'native' | 'copied' | 'cancel' | 'fail' — 화면이 알맞은 토스트를 띄운다 */
export async function shareRun(state, opts = {}) {
  const { title, desc } = shareText(state, opts);
  if (kakaoAvailable()) {
    try {
      const Kakao = await loadKakao();
      Kakao.Share.sendDefault({
        objectType: 'feed',
        content: {
          title, description: desc, imageUrl: IMAGE_URL,
          imageWidth: 1200, imageHeight: 630,
          link: { mobileWebUrl: PLAY_URL, webUrl: PLAY_URL },
        },
        buttons: [{ title: tr('나도 도전하기', 'Play now'), link: { mobileWebUrl: PLAY_URL, webUrl: PLAY_URL } }],
      });
      return 'kakao';
    } catch (e) {
      console.warn('[share] kakao failed, falling back', e);   // i18n-ok — 개발자 콘솔
    }
  }
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      await navigator.share({ title, text: `${title}\n${desc}`, url: PLAY_URL });
      return 'native';
    } catch (e) {
      if (e && e.name === 'AbortError') return 'cancel';   // 사용자가 공유창을 닫음 — 복사로 넘어가지 않는다
    }
  }
  return (await copyText(`${title}\n${desc}\n${PLAY_URL}`)) ? 'copied' : 'fail';
}

async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
  } catch (e) { /* 아래 옛 방식으로 */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch (e) { return false; }
}
