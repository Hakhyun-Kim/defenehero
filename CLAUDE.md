# CLAUDE.md — 코드를 읽고 고치는 사람을 위한 안내

어린이(초3~6) 수학 디펜스 게임. 수학 문제를 풀어야 용사를 조합할 수 있고,
빨리·한 번에 풀수록 더 강해진다. **외부 에셋 0개** — 그래픽(Three.js 절차 생성),
효과음/BGM(Web Audio 합성), 폰트 외 이미지·음원 파일이 없다.

## 명령어

```bash
npm run build          # esbuild: src/main.js → dist/game.js (IIFE 번들)
npm run watch          # 같은 번들을 파일 변경마다
npm run serve          # 정적 서버 (PORT 환경변수, 기본 8642)
npm run check          # ↓ 아래를 순서대로 — 커밋 전 필수
npm run engine:check   #   엔진 불변식 (배치/조합/교환/잔치 규약)
npm run math:check     #   문제 생성기 (3000문제: 답 성립·학년 한도·상태 불변)
npm run visual:check   #   화면 안전 (전체 화면 번쩍임 빈도 · 반복 깜빡임 주기 · 흔들림 상한)
npm run hud:check      #   길별 압박 판독 (전투 HUD 투영)
npm run demo:check     #   데모를 Node 에서 끝까지 — api 계약 · 헛돌기 · 함락 후 새 판 · 결정성
npm run storage:check  #   기기 저장소 — 깨진 localStorage 값으로도 켜지고, 기록이 왕복한다
npm run i18n:check     #   영어판 — 영어 화면에 한국어가 새지 않는다 (소스 · index.html · 이야기 · 데이터 · 수학 문제)
npm run balance:check  #   봇 시뮬레이션 60판 — 기준선(balance-baseline.json) ±5웨이브
npm run mobile:check   # 폰 화면 점검 — UI·게임을 고쳤으면 커밋 전 필수 (아래 "모바일 필수")
npm run icons          # icons/icon.svg → 홈 화면 아이콘 PNG 들 (아이콘을 고쳤을 때만)
npm run balance        # 밸런스 리포트 (150판 × 3난이도 × 3실력)
npm run balance:report # 정책 비교 — 같은 시드·같은 플레이로 정답률만 바꿔 "수학이 성을 지키나"를 잰다
```

브라우저 스모크 테스트: `?demo=고수&mute` 로 열면 (같은 데모를 Node 에서 돌리는 것이 `demo:check`) 봇이 실제 UI 경로로 게임을 한다
(소환→배치→수학 문제 풀이→웨이브). **데모가 살아 있는 회귀 테스트다** — 어딘가
망가지면 데모가 먼저 멈춘다. 콘솔 훅: `__game.state`, `__game.gold(1000)`,
`__game.jump(10)`, `__game.hurt(50)`.

URL 플래그: `?mute`(소리 끔) · `?gfx=high|lite|min` · `?decor=on|off`(배경 장식) ·
`?weekly`·`?weekly=2026-W49`(주간 도전으로 바로) · `?lang=en|ko`(언어 — 🌐 버튼이 기기에 저장) · `?calm=1|0`(차분한 화면 강제) · `?mobile=1`(모바일 판정 강제) · `?hour=18.5`(시간대 강제) · `?rafshim`(숨김 탭 타이머).

## 모바일 필수 — 작은 폰 화면에서 늘 테스트한다

아이들은 대부분 **폰**으로 한다. 세로 **360x640** 이 최소 화면이고, 가로도 똑같이 돼야 한다.
UI·게임(HTML·CSS·ui.js·layout·연출)을 고쳤으면 커밋 전에 **반드시** `npm run mobile:check` 를 돌리고,
`mobile-shots/` 스크린샷을 눈으로 본 뒤 결과(통과 여부·고친 것)를 보고에 적는다.

- 점검 크기: 360x640 · 640x360 · 390x844 · 844x390 × 한국어/영어 + 아이폰 SE(설치 안내). 터치(tap)로 누른다.
- **가로 넘침 0** — 요소 하나라도 화면 밖으로 나가면 폰 브라우저가 페이지 전체를 축소해 모든 글자·버튼이 작아진다.
- **보이는 버튼은 눌려야 한다** — 크기만 보지 말고 한가운데를 실제로 누른다(다른 요소가 덮고 있으면 실패).
  가로 배치에서 웨이브 시작 버튼이 배치 안내 바 밑에 깔려 안 눌린 적이 있다.
- 주요 버튼은 32px 이상(권장 44px). 키보드 안내(`(Space)` 등)는 손가락 화면에서 뺀다(`ui.touch`).
- Playwright 는 개발 도구라 의존성에 없다 — 없으면 `npm i -D playwright && npx playwright install chromium`.
  (클라우드 세션에는 전역 설치돼 있다: `NODE_PATH=$(npm root -g) npm run mobile:check`)
- 새 HUD 요소를 전장 위에 띄우면: 가로 배치는 오른쪽 280px 판을 뺀 빈 곳 가운데(`--free-mid`)에,
  세로 배치는 별지기 칩·웨이브 버튼과 겹치지 않게 둔다.

## 홈 화면에 추가 (PWA)

`manifest.webmanifest` · `sw.js` · `icons/` 가 저장소 루트에 있다 (GitHub Pages 가 그대로 서빙). 등록·설치 버튼은 `src/app/pwa.js`.
- 서비스 워커는 **웹(https·localhost)에서만** — 안드로이드 앱(Capacitor)·데스크톱(Electron)·itch.io(iframe)·`?nosw` 에서는 등록하지 않는다.
- 우리 파일은 **네트워크 먼저**(배포가 바로 보이게), 글꼴만 저장본 먼저. 저장 구조를 바꿀 때만 `CACHE` 이름을 올린다.
- 아이콘 원본은 `icons/icon.svg` 하나 — 고치면 `npm run icons` 로 PNG 를 다시 찍어 함께 커밋한다.
- 설치 권유는 폰 브라우저에서 3웨이브 뒤 **딱 한 번**(`mathdef_install_nudge`). 데모 중·이미 설치·앱 안 브라우저(카톡 등)에서는 안 띄운다. 아무것도 수집하지 않는다.

## 아키텍처 — 계층은 아래로만 의존한다

```
main.js ─┬─ app/      오케스트레이션 (store · mathflow)
         ├─ ui.js     DOM 패널/모달 (UI 클래스 하나)
         ├─ gfx/      Three.js 렌더링
         ├─ sfx.js · music.js   Web Audio 합성
         ├─ demo.js → bot.js    자동 플레이 (사람과 같은 경로만 사용)
         └─ engine.js → engine/  순수 게임 로직 (DOM/THREE 금지)
                          └─ data.js → balance/  튜닝 상수
math.js → mathgen/    문제 생성기 (arithmetic=교과서 산술, tactical=판을 읽는 문제, geometry=손으로 만지는 도형)
story.js              내러티브 텍스트 (이야기 비트 · 별지기 수다)
```

| 위치 | 내용 |
|---|---|
| `src/engine.js` | **재수출 허브** — 소비자는 전부 `import * as E from './engine.js'` 하나만 쓴다 |
| `src/engine/state.js` | createGame · serialize/deserialize (저장 = 준비 단계 스냅샷) |
| `src/engine/champion.js` | 별지기 능력치·경험치·스킬트리 |
| `src/engine/roster.js` | 소환·조합(listCombos/bestCombo)·배치·판매·잔치 |
| `src/engine/economy.js` | 성 업그레이드 · 수학 환급/재도전/힌트 회계 |
| `src/engine/combat.js` | 웨이브 생성 · `tick(state, dt)` 전투 시뮬 · 별똥별/은하수 |
| `src/engine/effects.js` | 피해 · 상태이상(화상/감속/기절) · 처치 보상 — combat 아래층 (허브로 내보내지 않음) |
| `src/engine/weekly.js` | 주간 도전 — 주차 id · 씨앗 · 결과 비교 (규칙 수치는 `balance/weekly.js`). 주간 판은 자동 저장·최고 웨이브를 건드리지 않는다 |
| `src/engine/run-memory.js` | 판 기억 — 가장 위험했던 순간 · 바빴던 길 · 센 적 · 빠른 풀이 (결과 화면용, 게임에 영향 없음) |
| `src/i18n.js` | **언어** — `tr(ko, en)` 으로 두 언어를 쓰는 자리에 나란히 적는다. 언어는 부팅 때 한 번 정해진다(`?lang` > 저장 > 브라우저) |
| `src/app/i18n-dom.js` | index.html 고정 글자의 영어 표 — 부팅 때 `new UI()` 보다 먼저 한 번 바꾼다 |
| `src/app/store.js` | localStorage (별조각·축복·자동저장·꾸미기) + 누적 기록(도감 `codex`·수학 `mathLog`·업적 `earned` — 메모리 캐시, `flushRecords()`로 지연 저장) |
| `src/app/mathflow.js` | **수학 관문 흐름** — 난이도 뽑기·제한 시간·재도전·힌트·환급. `createMathFlow(ctx)` 팩토리로 main이 조립 |
| `src/analytics.js` | **데이터 분석** — GameAnalytics 래퍼 (프로그레션, 수학 결과, 커스텀 이벤트). `src/analytics.config.js`에서 키를 로드 |
| `src/analytics.config.js` | GameKey/SecretKey (**커밋됨** — 공개 전제 값). 수집 허용 위치는 `analytics.js`의 `COLLECT_HOSTS` |
| `src/mathgen/geometry.js` · `src/board.js` | **도형 문제** — 생성기(무엇을 묻나 + `boardValue` 채점)와 문제창 안의 SVG 판(끌고 누르기). 판의 값은 반드시 `boardValue`로만 — 화면이 따로 세면 "맞게 했는데 틀렸대요"가 된다 |
| `src/app/share.js` | **친구에게 알리기** — 카카오톡 공유(웹판·키 있을 때만, 누를 때 SDK 로드) → 기기 공유창 → 링크 복사. 키는 `app/kakao.config.js`(커밋됨). 미리보기 그림 `og-image.png` 는 `scripts/make-og-image.mjs` 로 만든다 — 이미지 파일 없음 원칙의 유일한 예외 (미리보기 봇은 게임을 실행하지 않는다) |
| `src/app/combat-focus.js` | **길별 압박** — 세 길의 위험도를 HUD용으로 요약하는 순수 함수 (엔진 상태를 읽기만 한다) |
| `src/app/visual-safety.js` | **화면 안전** — 전체 화면 번쩍임 문 · 차분한 화면 판정 |
| `src/app/layout.js` | **앱 전용 레이아웃** — 앱에서만 컨트롤을 ⚙️ 설정 모달로 옮기고 벤치를 탭으로 만든다 |
| `src/gfx/renderer.js` | Renderer3D 본체 (씬·뷰 동기화·이벤트→연출·프레임) |
| `src/gfx/world.js` `fx.js` | Renderer3D에 **프로토타입 믹스인**으로 붙는 지형/성 · 이펙트 |
| `src/gfx/units3d.js` | 용사 13종+별지기 3D 모델 · 오프스크린 초상 렌더 |
| `src/gfx/common.js` | 좌표 변환(wx/wz) · 재질 · 절차 생성 텍스처 |
| `src/gfx/nature.js` `sky.js` | 배경 셰이더 (잔디·바다·반딧불이 / 하늘 밴드) |
| `src/balance/` | **밸런스 수치는 여기서만 고친다** (field·heroes·enemies·castle·economy·mathgate·champion·achievements) |
| `scripts/` | Node에서 engine을 직접 import 하는 검증/봇 (그래서 engine에 DOM이 없어야 한다) |

## 핵심 데이터 흐름

1. **틱**: main의 고정 타임스텝 루프(1/60)가 `E.tick(state, dt)` 호출 →
   엔진은 **이벤트 배열**을 반환 (`{type:'kill', x, y, gold, ...}`).
   main이 두 곳에 배분한다: `renderer.onEvents()`(시각 효과) + `handleEvents()`(사운드·토스트).
   엔진은 절대 직접 그리거나 소리 내지 않는다.
2. **수학 관문**: 조합 버튼 → `flow.openMath('combine', pending)` → 난이도 뽑기(cardRoll)
   → `MathGen.gen(grade, lv)` → 정답 시 `E.combineRankUp/combineRecipe` + 환급.
   pending과 listCombos 항목은 `E.comboKey()`로 같은 문자열이 나와야 한다(잠금 키).
3. **렌더 동기화**: `renderer.sync(state)`가 매 프레임 상태→뷰를 맞추고(id 기반 Map),
   `renderer.frame(dt, state)`가 애니메이션을 돌린다.
4. **판을 넘는 진행**: 30웨이브 클리어 → 엔진이 `victory` 이벤트 → main이 별조각 지급 +
   승리 모달 → "별의 시련" 선택 시 `E.nextLoop(state)` (별지기 성장 유지 · 용사/골드/성 리셋 ·
   `state.loop`+1 → 몬스터가 `loopHpMul` 배율로 세짐). 도감/수학 기록/업적은 store의
   누적 기록에 쌓이고 `checkAchievements()`(main)가 달성을 평가한다 —
   **데모(봇) 중에는 기록·업적이 전부 멈춘다** (`demo.active` 가드).

## 지켜야 할 규약 (어기면 조용히 깨진다)

- **엔진은 순수 로직** — DOM·THREE·Audio 금지. scripts/가 Node에서 import 한다.
- **게임에 영향 주는 난수는 `state.rng`만** (저장/불러오기로 리롤 못 하게).
  문제 난이도 뽑기는 일부러 `Math.random` — 문제를 뽑았다고 웨이브가 바뀌면 안 된다.
- **`padIndex: -1` = 벤치** 규약. null을 넣으면 `null >= 0`이 true라 "배치됨"으로 샌다.
- **저장은 준비 단계 스냅샷만** — 전투 중 상태(몬스터·투사체)는 직렬화하지 않는다.
  저장 파일은 사용자가 고칠 수 있는 입력이므로 deserialize는 값 하나하나 clamp 한다.
- **렌더러: 런타임 지오메트리 생성 금지** — 파티클·숫자·링·별똥별은 전부 풀(pool) 재사용.
  성 강화 부품도 미리 만들어 두고 visible만 켠다.
- **매 프레임 불리는 UI 메서드는 "값이 바뀔 때만" DOM을 만진다**
  (comboChip·updateChampChip·setTimer 참고 — 시그니처 문자열 비교).
- **교환·이동은 공격 쿨다운을 유지한다** — 자리를 바꿔 쿨다운을 초기화하는 꼼수 방지.
- **수학 관문의 골드 원칙**: 재도전·힌트를 사서 조합 골드가 모자라지는 일이 없어야 한다
  (사기 전에 조합 비용을 떼어 놓고 판단). "정답인데 골드 부족"이 최악의 결말.
- **애널리틱스 수집 범위**: GameAnalytics 키(`src/analytics.config.js`)는 **커밋한다** — 웹 SDK가
  브라우저에서 이 키로 HMAC 서명을 만들므로 배포본에 노출될 수밖에 없다. 대신 fork·미러·로컬의
  트래픽이 대시보드에 섞이지 않게 `analytics.js`의 `COLLECT_HOSTS` 게이트가 실행 위치를 본다.
  **키를 숨기거나 암호화하는 방식으로 fork를 막으려 하지 말 것** — fork는 복호화 코드까지 가져간다.
  **카카오 SDK 도 같은 원칙** — 앱·fork·itch 에서는 불러오지 않고(`share.js` 의 `KAKAO_HOSTS`·`isNativeApp()`), 웹에서도 공유를 누를 때만 불러온다.
  **안드로이드 앱(Play)은 수집하지 않는다** — 어린이 앱은 가족 정책상 SDK 수집도 앱의 수집이고, 스토어에
  "수집 없음"으로 신고한다. 네이티브는 `Capacitor.isNativePlatform()`으로 가른다 (웹 빌드에도 `window.Capacitor`
  shim이 있어 존재 여부로 판별하면 모든 브라우저가 걸린다). 키가 없어도 게임이 멈추지 않고 콘솔 로깅으로 대체한다.
- **손안 화면 배치는 손안 화면에만** — 전체화면 3D + 떠 있는 HUD + ⚙️ 설정 모달은
  `Capacitor.isNativePlatform()` **또는** 손가락 화면 + 짧은 변 ≤820px 일 때만 켠다
  (`app/layout.js`의 `useAppLayout`). 터치 노트북·터치 모니터까지 접히면 안 되므로 크기로 거른다.
  CSS는 예외 없이 `body.app-mobile` 스코프 안에, DOM 재배치는 `app/layout.js` 한 곳에.
  스코프 없이 넣었다가 데스크톱 웹까지 같이 접힌 적이 있다.
  **컨트롤을 복제하지 말 것** — 같은 id 가 둘이면 UI 가 잡은 쪽과 사용자가 누르는 쪽이 갈려서
  눌러도 아무 일 없는 버튼이 생긴다. 복제 대신 원본 노드를 옮긴다. 검증: `?applayout=1`
- **전체화면 배치는 가로 화면 설계다** — 앱은 `sensorLandscape` 로 잠겨 늘 가로지만 폰
  브라우저는 세로로도 열린다. 폭 375px 에 280px 패널을 띄우면 전장에 95px 만 남는다.
  세로는 `@media (orientation: portrait)` 로 예전처럼 한 줄로 쌓는다 — **회전할 때 DOM 을
  도로 옮기지 말 것.** 옮긴 채로 두고 화면만 미디어 쿼리로 가르면 되돌릴 것이 없다.
- **폰용 편의는 폰에서만** — 5초 자동 선택 해제 같은 것. 마우스에서는 고르고 고민하는 사이에 풀린다.
- **화면 글자는 `tr('한국어', 'English')` 안에만** — 한글 문자열 리터럴이 tr 첫 인자 밖에 있으면
  `i18n:check` 가 실패한다. 화면에 안 나가는 한글(봇 프로필 열쇠 '고수', 키 자모 표)은 그 줄에 `i18n-ok`.
  기록 열쇠(수학 유형 이름 · 도감)는 한국어로 저장하고 보여 줄 때 사전(`T()`)으로 바꾼다 — 언어를
  바꿨다고 누적 기록이 둘로 갈라지면 안 된다. 이야기는 `_KO`/`_EN` 표를 같은 열쇠로 나란히 둔다.
  데이터 표는 import 순간에 글자가 정해지므로 실행 중 언어 전환은 저장 후 다시 불러오기로만 한다.
  Node 는 늘 한국어로 돈다(영어로 돌리려면 `DEFENEHERO_LANG=en`).
  수학 문제 생성기(`mathgen/`)도 같은 규칙이다 — 문장·힌트·실마리(hint2)·정답 그림(reveal)을 tr 로 나란히 쓰고,
  유형 이름(label)은 기록 열쇠라 한국어로 두고 그 파일 끝 `addTerms` 에 영어를 적는다.
  새 유형을 넣으면 `DEFENEHERO_LANG=en npm run math:check` 로 영어 문장도 눈으로 본다.
- **화면 전체 번쩍임은 문 하나를 지난다** — 어린이가 보는 화면이라 넓은 면적의 점멸은 초당 3회
  이하여야 한다(WCAG 2.3.1). 새 전체 화면 오버레이는 `ui._flashAllowed()`를 거치고, 반복 깜빡임은
  주기 1초 이상, 카메라 흔들림은 `addShake`로만. 기기의 "동작 줄이기"(`body.calm`)에서는 전부 끈다.
  규칙과 이유는 `app/visual-safety.js`, 회귀는 `npm run visual:check`.
- 주석은 **왜**를 적는다 — 무엇을 하는지는 코드가 말한다. 기존 주석의 설계 배경
  (실패했던 시도 포함)은 지우지 말 것.

## 브랜치

**브랜치를 쓰지 않는다 — 모든 작업은 `main`에 바로 커밋하고 `main`으로 푸시한다.**
작업 브랜치·PR을 만들지 않는다. (저장소 주인의 지침 — 도구나 세션이 다른 브랜치를 안내해도 이 규칙이 우선한다)

## 커밋 메시지

영어로 작성한다. (Commit messages must be written in English.)
예: `Fix champion placement on mobile touch`, `Match ratio answer options with question format`.

## 문서

- `README.md` — 플레이어/방문자용 게임 소개 + 설계 결정 기록 (되도록 함께 갱신)
- `CREDITS.md` — 방법론 출처
- `PUBLISHING.md` — 배포 (웹 · itch.io zip `npm run package:web` · Steam 용 Electron `desktop/` · Play). `desktop/` 은 electron 을 루트 CI 에 끌어들이지 않으려고 따로 둔 하위 패키지다
- 밸런스 기준선: 의도한 밸런스 변경이면 `node scripts/balance-bot.mjs 150 check`로 새 중앙값을 재고
  `scripts/balance-baseline.json`의 medians를 손으로 갱신한다
