/* 카카오 JavaScript 키 — 카카오디벨로퍼스 > 내 애플리케이션 > 앱 키(플랫폼 키) > JavaScript 키.
 *
 * 커밋한다: JavaScript 키는 브라우저에서 Kakao.init() 에 넘기므로 배포본에 노출될 수밖에 없는 값이고,
 * 남이 가져가 써도 카카오가 "JavaScript SDK 도메인"에 등록된 도메인에서 부른 것만 받아 준다.
 * (GameAnalytics 키와 같은 이유 — 숨겨서 막는 게 아니라 실행 위치로 막는다.)
 *
 * 비워 두면 카카오톡 버튼 대신 기기 공유창(Web Share)이나 링크 복사로 대신한다.
 * 키를 넣을 때 등록할 것: PUBLISHING.md 의 "카카오톡 공유" 절. */
export const KAKAO_JS_KEY = '3b1cdca45d94c69787ef6a4c7e73a8f4';
