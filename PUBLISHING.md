# 배포 가이드 — 웹 · itch.io · Steam(PC) · Google Play

게임 코드는 하나다. 어디에 내든 `npm run build` 가 만드는 `www/`(index.html · css · dist/game.js)를
그대로 싣는다. 판마다 다른 것은 "무엇으로 감싸는가"뿐이다.

| 어디 | 감싸는 것 | 만드는 명령 | 데이터 수집 |
|---|---|---|---|
| GitHub Pages | 없음 (main 루트를 그대로 서빙) | `npm run build` 후 커밋 | ✅ 이 판에서만 (GameAnalytics) |
| itch.io 등 웹 포털 | zip | `npm run package:web` | ❌ |
| Steam 등 PC | Electron (`desktop/`) | `cd desktop && npm install && npm run package` | ❌ |
| Google Play | Capacitor (`android/`) | `PLAY_STORE.md` 참고 | ❌ (가족 정책 — 스토어에 "수집 없음" 신고) |

수집 여부는 `src/analytics.js` 의 실행 위치 게이트가 정한다. 공식 웹 주소(`play.metah.dev` · `hakhyun-kim.github.io`)가 아니거나
네이티브 앱이면 아무것도 보내지 않는다. 새 판에서 수집하고 싶으면 그 판의 스토어 신고(어린이 정책)를 먼저 고칠 것.

**폰 홈 화면에 추가(PWA)** — 웹판(`play.metah.dev`)은 설치형 웹앱이다. 안드로이드 크롬은 ⚙️ 설정의
"📲 홈 화면에 추가" 버튼(또는 3웨이브 뒤 한 번 뜨는 권유)으로 설치 창이 뜨고, 아이폰 사파리는 공유 → 홈 화면에 추가
순서를 안내한다. 한 번 열면 서비스 워커가 파일을 저장해 두어 오프라인에서도 켜진다(글꼴 포함).
manifest · sw.js · icons/ 는 `npm run build` 가 www/ 에도 복사하지만, 서비스 워커는 웹에서만 등록된다.

> **Unity Spark / Google Playground 는 쓸 수 없다** (2026-12 확인). Spark 는 말로 설명해 AI 가 새로 만드는 도구라
> 기존 JS 게임을 가져올 수 없고(전용 런타임 · 내보내기 없음), 베타는 18세 이상·일부 지역뿐이다.
> 만든 게임은 Google Playground(미국 · 18세 이상)에 올라간다.

---

## 0. 카카오톡 공유 (웹판)

결과 화면(성 함락 · 30웨이브 완주)의 **💬 카카오톡 공유** 버튼이 "OO웨이브 도달 · 수학 몇 문제 정답" 카드를
play.metah.dev 링크와 함께 카톡으로 보낸다. 코드는 `src/app/share.js`, 키는 `src/app/kakao.config.js`.

- **키가 비어 있으면** 버튼이 "🔗 친구에게 알리기"가 되어 폰의 공유창(여기서도 카톡을 고를 수 있다)이나 링크 복사로 대신한다.
- **카카오 SDK 는 공유를 누른 순간에만** 불러온다. 결과 화면만 봐서는 카카오와 아무 통신도 없다.
- **안드로이드 앱 · itch · 데스크톱에서는 SDK 를 불러오지 않는다** (`KAKAO_HOSTS` 와 `isNativeApp()`). 앱의 "수집 없음" 신고를 지키려는 것.
- 링크 미리보기 그림은 루트의 `og-image.png`(1200×630) — index.html 의 og 태그와 카톡 카드가 함께 쓴다.
  게임 모습이 바뀌면 `npm run build && npm run serve` 를 켜 둔 채 `NODE_PATH=$(npm root -g) node scripts/make-og-image.mjs`.

### 키 받기 (사람이 직접, 한 번)
1. [카카오디벨로퍼스](https://developers.kakao.com) → 내 애플리케이션 → **애플리케이션 추가하기** (앱 이름 "용사 수학 디펜스", 회사명 메타에이치, 카테고리 게임).
2. **앱 키(플랫폼 키) → JavaScript 키**를 복사해 `src/app/kakao.config.js` 의 `KAKAO_JS_KEY` 에 넣는다 (커밋해도 되는 값).
3. 같은 JavaScript 키 설정의 **JavaScript SDK 도메인**에 `https://play.metah.dev` 를 등록한다 — 여기 없는 곳에서는 SDK 가 거절된다.
4. **앱 → 제품 링크 관리 → 웹 도메인**에 `https://play.metah.dev` 를 등록한다 — 여기 없는 주소는 카톡 메시지의 링크·버튼이 열리지 않는다.
5. `npm run build` 후 main 에 커밋·푸시. 카카오톡 공유는 기본 템플릿이라 따로 "활성화"나 검수가 필요 없다.

미리보기가 옛 그림으로 남으면 [카카오 공유 디버거](https://developers.kakao.com/tool/debugger/sharing)에서 주소의 캐시를 지운다.

---

## 1. itch.io

1. `npm run package:web` → `release/defenehero-web-<버전>.zip`
   (index.html 이 zip 맨 위에 오도록 만든다 — 폴더째 압축하면 itch 가 index.html 을 못 찾는다)
2. itch.io → **Upload new project**
   - Kind of project: **HTML**
   - Uploads: zip 올리고 **This file will be played in the browser** 체크
   - Embed options: 화면 크기 **1280 × 800**, **Mobile friendly**(가로), **Fullscreen button** 켜기
     (960×600 이면 화면 아래가 스크롤로 잘린다)
   - Classification: Games · Genre Strategy · Tags `math`, `educational`, `tower-defense`, `kids`
   - Pricing: 무료(또는 "No payments")
3. 어린이 대상이라 **Community(댓글) 은 끄는 것**을 권한다.

저장(별조각 · 기록)은 브라우저 localStorage 라 itch 판과 GitHub Pages 판의 기록은 서로 이어지지 않는다.

## 2. Steam (PC)

### 만들기
```bash
cd desktop
npm install          # electron 내려받기 (처음 한 번, 수백 MB)
npm start            # 창으로 실행해 보기 (F11 전체 화면)
npm run package      # out/Hero Math Defense-<os>-x64/  ← Steam 에 올리는 폴더
```
- **Windows 판은 Windows 에서** `npm run package` 를 돌린다 (지금 OS 용으로 만들어진다).
- 데스크톱 판은 하위 패키지다 — electron 을 루트에 넣으면 CI 와 웹·안드로이드 작업이 매번 그걸 받는다.
- 보안: 전용 스킴(`heromath://game/`)으로 `web/` 밖의 파일은 못 읽고, 새 창·외부 이동·권한 요청은 모두 막혀 있다.
- 글꼴(Jua · Gaegu)은 Google Fonts 에서 받으므로 오프라인이면 기본 글꼴로 보인다. 게임은 정상 동작한다.

### 올리기 (사람이 직접)
1. [Steamworks](https://partner.steamgames.com/) 가입 → 세금·은행 정보 → **Steam Direct 수수료 $100**
   (게임 매출 $1,000 를 넘기면 돌려받는다). 앱 ID 를 받는다.
2. 스토어 페이지: 캡슐 이미지 · 스크린샷 · 소개(한/영) · **콘텐츠 설문**(폭력 없음).
3. 빌드 업로드: Steamworks SDK 의 **SteamPipe**(`steamcmd` + `app_build` 스크립트, 또는 SteamPipe GUI)로
   `out/Hero Math Defense-win32-x64/` 폴더를 depot 에 올린다. 실행 파일: `HeroMathDefense.exe`.
   설치 프로그램은 만들지 않는다 — Steam 이 설치·업데이트를 맡는다.
4. 리뷰 신청 → 출시 2주 전부터 "곧 출시" 페이지를 열어 둘 수 있다.

### 알아 둘 것
- **Steam 계정은 13세 이상**만 만들 수 있다. 초등학생은 부모 계정이나 Steam Families 의 자녀 계정으로 하게 된다 —
  스토어 소개는 "부모님과 함께"를 전제로 쓴다.
- Steam 오버레이 · 도전 과제 연동은 아직 없다 (필요하면 steamworks.js 를 붙인다. 지금 게임 안 업적은 그대로 동작한다).

## 3. Google Play

`PLAY_STORE.md` 에 키스토어 · 빌드 · 콘솔 설문 · 등록 정보 초안이 있다.
