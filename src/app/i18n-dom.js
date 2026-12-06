/* =====================================================
 * index.html 의 고정 글자를 영어로 — 부팅 때 한 번.
 *
 * 움직이는 글자(웨이브 번호·골드·문제)는 ui.js 가 tr() 로 직접 쓴다.
 * 여기는 HTML 에 박혀 있고 코드가 다시 쓰지 않는 글자만 맡는다.
 * MutationObserver 로 나중에 들어온 글자까지 쫓아가 바꾸는 방식은 쓰지 않는다:
 * 매 프레임 바뀌는 HUD 를 관찰자가 따라다니면 "값이 바뀔 때만 DOM 을 만진다"는
 * 규약을 뒤에서 깨고, 어떤 글자가 빠졌는지 코드만 봐서는 알 수 없다.
 * 빠진 글자는 scripts/i18n-check.mjs 가 브라우저 없이 찾는다.
 * ===================================================== */
import { isEn } from '../i18n.js';

/* <b> 가 섞인 문단 — 조각마다 사전을 두면 어순이 안 맞는다. 문단째 바꾼다. */
export const HTML_EN = {
  /* "🏆 12웨이브" 는 숫자가 앞이지만 영어는 뒤다 — 감싼 칸째 바꾼다 (id 는 그대로 살린다). */
  '#bestBox': '🏆 Best <b id="bestWave">-</b>',
  '#waveStat': '🌊 Wave <b id="waveNo">1</b><span id="loopChip" class="loopchip hidden"></span>',
  '#coachChip':
    '👋 <b>First time?</b> ① Summon a hero on the right → ② Tap the hero card → ③ Tap a <b>stone pad</b> beside the road!<br>' +
    '🧮 Solving math problems earns gold and raises the odds of better heroes!',
  '#helpBox':
    '<p>🖱 <b>Place</b> tap a bench card → tap a <b>stone pad</b> by the road (tap a 🟦 taken pad to <b>swap</b> with that hero) · ' +
    '<b>Move/Swap</b> tap a placed hero, then where it goes (empty pad 🟩 / another hero 🟦) · <b>Recall</b> right-click</p>' +
    '<p>⌨️ <b>Space</b> wave · <b>S</b> summon · <b>C</b> combine · <b>Tab</b> bench · <b>F</b> placed heroes · ' +
    '<b>←→</b> pads · <b>Enter</b> place/move/swap · <b>R</b> recall · <b>X</b> sell · ' +
    '<b>B</b> codex · <b>1~6</b> grade · <b>7~9</b> castle · <b>M</b> mute · <b>Esc</b> cancel</p>' +
    '<p>🌠 <b>Starkeeper</b> — a knight who guards the road. <b>A</b> Shooting Star (free, cooldown) · <b>E</b> Milky Way (charged by kills) · ' +
    '<b>V</b> Constellation (skills). If knocked out, no spells for the rest of that wave; back on their feet at the next prep. ' +
    'Hold a wave without castle damage (perfect defense) for ✨ +1 star shard! Tap the <b>portrait (bottom left) to open the closet</b> — change name, hair, outfit and weapon.</p>' +
    '<p>💾 <b>Saving</b> the game <b>autosaves</b> after every wave — reopen it and a Continue menu appears · ' +
    'save to a file with 💾 (during prep only), load with 📂 · ' +
    '<b>Sell several</b> with the 💰 button under the bench!</p>' +
    '<p>💡 Monsters come down three roads (the middle one is the boss shortcut!). Pads beside the forks are the best spots.</p>',
  '#moveHint':
    '🎯 Tap where to go to move! <b>Tap another hero to 🔀 swap places</b>.<br>' +
    'You can also drag, or pick a pad with <b>←→</b> and press <b>Enter</b>.',
  '.meta-desc':
    'Spend the <b>✨ <span id="metaShards">0</span> star shards</b> you earned in games on permanent blessings.<br>Blessings apply from your next game!',
  '.skill-desc':
    'Use the <b><span id="skillPts">0</span> skill points</b> from leveling up to connect stars.<br>' +
    'Light the earlier star in a constellation to open the next one!',
  '.closet-note': 'Your name and look are saved on this device.<br>They carry over to your next game!',
  '#overMsg': 'Earn <b>star blessings</b> with star shards to make the next try easier!',
  '.install-steps':
    '<li>Tap the <b>Share button</b> <span class="ios-share">⬆</span> at the bottom (or top) of the screen</li>' +
    '<li>Scroll down and tap <b>Add to Home Screen</b></li>' +
    '<li>Tap <b>Add</b> in the top right. Done!</li>',
};

/* 한 조각짜리 글자 — 앞뒤 공백을 떼고 똑같으면 바꾼다. */
export const TEXT_EN = {
  '🏰 용사 수학 디펜스': '🏰 Hero Math Defense',
  '📖 도감': '📖 Codex',
  '🌟 별의 축복': '🌟 Star Blessings',
  '📅 주간 도전': '📅 Weekly',
  '⚙️ 설정': '⚙️ Settings',
  '🏰 성 체력': '🏰 Castle HP',
  '🎬 데모': '🎬 Demo',
  '✕ 데모 끝내기 (D)': '✕ End demo (D)',
  '⚠️ 보스 접근!': '⚠️ Boss approaching!',
  '🐉 보스 드래곤 출현!!': '🐉 The boss dragon appears!!',
  '🐉 보스': '🐉 Boss',
  '루나': 'Luna',
  '😵 쓰러짐': '😵 Down',
  '왼쪽': 'Left',
  '가운데': 'Mid',
  '오른쪽': 'Right',
  '▶ 1웨이브 시작!': '▶ Start wave 1!',
  '🎲 용사를 소환하고, 카드를 눌러 배치하세요': '🎲 Summon a hero, then tap its card to place it',
  '✕ 취소': '✕ Cancel',
  '난이도': 'Difficulty',
  '🌱 쉬움': '🌱 Easy',
  '⚔️ 보통': '⚔️ Normal',
  '🔥 어려움': '🔥 Hard',
  '❓ 조작법': '❓ Controls',
  '🎲 용사 소환 (💰 50 · S)': '🎲 Summon hero (💰 50 · S)',
  '🟩 빈 발판 = 배치 · 🟦 찬 발판 = 자리 교환 · ←→ 고르고 Enter': '🟩 Empty pad = place · 🟦 Taken pad = swap · ←→ pick, Enter',
  '💰 여러 명 판매': '💰 Sell several',
  '전체 선택': 'Select all',
  '팔기': 'Sell',
  '⚗️ 조합': '⚗️ Combine',
  '🏰 성': '🏰 Castle',
  '🧍 용사': '🧍 Heroes',
  '⚗️ 용사 조합': '⚗️ Combine heroes',
  '같은 등급 2명 + 수학 문제!': '2 of the same rank + a math problem!',
  '🏰 성 관리': '🏰 Castle',
  '골드로 성을 강화해요': 'Upgrade the castle with gold',
  '🧍 선택한 용사': '🧍 Selected hero',
  '↩ 벤치로 회수': '↩ Back to bench',
  '💰 판매': '💰 Sell',
  '🧮 문제': '🧮 Grade',
  '✏️ 지혜의 시험!': '✏️ Test of Wisdom!',
  '⭐ 쉬움': '⭐ Easy',
  '🔥 2연승': '🔥 2 in a row',
  '확인!': 'Check!',
  '💡 힌트 (💰30 · H)': '💡 Hint (💰30 · H)',
  '➡ 다음 문제 (Enter)': '➡ Next problem (Enter)',
  '닫기 (Esc)': 'Close (Esc)',
  '닫기': 'Close',
  '⏩ 이어하기 (Enter)': '⏩ Continue (Enter)',
  '🆕 처음부터 시작하기': '🆕 Start a new game',
  '📅 이번 주 도전 (10웨이브 · 모두 같은 판)': '📅 This week\'s challenge (10 waves · same for everyone)',
  '웨이브가 끝날 때마다 자동 저장돼요 · 💾 버튼으로 파일 저장도 됩니다': 'The game autosaves after every wave · 💾 also saves to a file',
  '💥 성이 함락되었어요…': '💥 The castle has fallen…',
  '📸 기록 카드': '📸 Record card',
  '🔗 친구에게 알리기': '🔗 Tell a friend',
  '게임 공유': 'Share game',
  '🏰 보통 게임으로': '🏰 Back to a normal game',
  '🔄 처음부터 다시 도전! (Enter)': '🔄 Try again from the start! (Enter)',
  '📖 도감 · 기록': '📖 Codex · Records',
  '👾 몬스터': '👾 Monsters',
  '🏅 업적': '🏅 Achievements',
  '🧮 수학': '🧮 Math',
  '서른 번째 아침': 'The Thirtieth Morning',
  '성은 무너지지 않았다. 셈이 맞았기 때문이다.': 'The castle did not fall, because the sums were right.',
  '🌟 별의 시련 — 더 강한 마왕군에 도전!': '🌟 Trial of Stars — face a stronger Demon Army!',
  '별지기의 성장은 그대로, 용사·골드·성은 처음부터 · 몬스터가 훨씬 세져요': 'Your Starkeeper keeps their growth; heroes, gold and castle restart · monsters get much stronger',
  '▶ 계속 지키기 (Enter)': '▶ Keep defending (Enter)',
  '🪞 별지기의 옷장': '🪞 Starkeeper\'s Closet',
  '이름': 'Name',
  '이걸로 입을래! (저장)': 'I\'ll wear this! (Save)',
  '✨ 별지기의 별자리': '✨ Starkeeper\'s Constellation',
  '이야기': 'Story',
  '계속 (Enter)': 'Continue (Enter)',
  '이야기 그만 보기': 'Skip stories from now on',
  '전설': 'Legendary',
  '검성': 'Sword Saint',
  '아무 키나 눌러 계속': 'Press any key to continue',
  '⚙️ 게임 설정': '⚙️ Game settings',
  '🧮 수학 문제 학년': '🧮 Math grade',
  '🔊 소리 · 속도 · 저장': '🔊 Sound · Speed · Save',
  '🌱 게임 난이도': '🌱 Difficulty',
  '❓ 도움말': '❓ Help',
  '🌐 언어': '🌐 Language',
  '📲 홈 화면에 추가': '📲 Add to Home Screen',
  '📲 바로가기': '📲 Shortcut',
  '📲 홈 화면에 추가하면 앱처럼 바로 켤 수 있어요!': '📲 Add it to your home screen to open it like an app!',
  '추가하기': 'Add',
  '앱처럼 아이콘을 눌러 바로 시작할 수 있어요!': 'Tap the icon to start right away, just like an app!',
  '알겠어요': 'Got it',
};

export const ATTR_EN = {
  '친구에게 게임 알리기': 'Tell a friend about the game',
  '도감·업적·수학 기록 (B)': 'Codex, achievements, math records (B)',
  '이번 주 모두가 같은 판으로 시작하는 10웨이브 도전': 'A 10-wave challenge where everyone starts from the same board this week',
  '게임 설정': 'Game settings',
  '닫기': 'Close',
  '옷장 열기 — 이름과 모습을 바꿔요!': 'Open the closet — change your name and look!',
  '경험치': 'Experience',
  '별똥별 — 성문에 가까운 적에게 별이 떨어져요 (A)': 'Shooting Star — a star falls on the enemy nearest the gate (A)',
  '은하수 — 화면의 모든 적을 때리고 얼려요! 처치로 충전 (E)': 'Milky Way — hits and freezes every enemy on screen! Charged by kills (E)',
  '별자리 (스킬트리) — 레벨 업으로 얻은 포인트를 써요 (V)': 'Constellation (skill tree) — spend points from leveling up (V)',
  '세 길의 위험도': 'Danger on the three roads',
  '게임 속도 (Q)': 'Game speed (Q)',
  '효과음 끄기/켜기': 'Sound effects on/off',
  '배경음악 끄기/켜기 (M: 전체)': 'Music on/off (M: all)',
  '이번 판을 파일로 저장해요 (준비 단계에서)': 'Save this game to a file (during prep)',
  '저장 파일을 불러와 이어서 해요': 'Load a save file and continue',
  'AI가 대신 플레이하는 걸 구경해요 (D)': 'Watch the AI play (D)',
  '조합할 때 나올 문제의 학년': 'Grade of the problems asked when combining',
  '여러 용사를 골라 한 번에 팔아요': 'Pick several heroes and sell them at once',
  '정답을 입력하세요': 'Type your answer',
  '루나': 'Luna',
  '언어 바꾸기 — 다시 불러와요': 'Change language — reloads the page',
};

const GRADE = /^(\d)학년( 문제)?$/;

function translateText(s) {
  const core = s.trim();
  if (!core) return s;
  let out = TEXT_EN[core];
  if (out == null) {
    /* 학년 버튼은 숫자만 — "Grade 1"×6 은 좁은 오른쪽 칸에서 두 줄로 접힌다. 이름표가 "🧮 Grade" 를 맡는다. */
    const g = core.match(GRADE);
    if (g) out = g[2] ? `Grade ${g[1]} problem` : g[1];
  }
  if (out == null) return s;
  const lead = s.slice(0, s.indexOf(core)), trail = s.slice(s.indexOf(core) + core.length);
  return lead + out + trail;
}

/** 부팅 때 한 번: 영어면 index.html 의 고정 글자를 바꾼다. */
export function localizeDocument(doc = document) {
  doc.documentElement.lang = isEn() ? 'en' : 'ko';
  if (!isEn()) return;
  doc.title = 'Hero Math Defense';
  for (const [sel, html] of Object.entries(HTML_EN)) {
    const el = doc.querySelector(sel);
    if (el) el.innerHTML = html;
  }
  const walker = doc.createTreeWalker(doc.body, 4 /* SHOW_TEXT */);
  const nodes = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
  for (const n of nodes) {
    if (n.parentElement?.closest('script,style')) continue;
    const t = translateText(n.nodeValue);
    if (t !== n.nodeValue) n.nodeValue = t;
  }
  for (const el of doc.querySelectorAll('[title],[placeholder],[aria-label]')) {
    for (const a of ['title', 'placeholder', 'aria-label']) {
      const v = el.getAttribute(a);
      if (v && ATTR_EN[v]) el.setAttribute(a, ATTR_EN[v]);
    }
  }
}
