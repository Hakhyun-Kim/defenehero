/* =====================================================
 * 막간 이야기 — 「마왕은 계산을 못 한다」
 *
 * 은유 하나로 게임 전체를 꿴다:
 *   마왕군이 끝없이 오는 이유 = 마왕이 몇 명 보냈는지 세지 못해서
 *   용사 조합 = 왕국의 이상한 산수 ("두 명을 합치면 한 명이 된다")
 *   수학 문제 = 세계관상 진짜 무기 (셈을 아는 쪽이 끝을 정한다)
 *
 * 톤 곡선: 1~10웨이브는 실없는 개그 → 15웨이브에서 전환 → 20 이후는 진중.
 * 개그 장치 둘 — ① 답이 하나뿐인 가짜 선택지 ② 김빠지는 마지막 한 줄.
 * 새 문구를 넣을 때도 둘 중 하나는 지킬 것.
 *
 * 순수 데이터 + 순수 함수. 렌더러도 엔진도 모른다.
 * 한국어(_KO)와 영어(_EN) 표를 따로 두고, 부팅 때 고른 언어 쪽을 내보낸다.
 * ===================================================== */
import { tr } from './i18n.js';

const BEATS_KO = {
  prologue: {
    icon: '📜', title: '왕국 최후의 방어선',
    lines: [
      '마왕군이 쳐들어온다는 소식이 왔다.',
      '왕국의 마지막 방어선은 이 성 하나.',
      '그리고 성을 지킬 사람은 — 너 한 명.',
      '',
      '［ 병력: 0명 · 골드: 조금 · 자신감: 확인 중 ］',
    ],
  },
  w1: {
    icon: '🐢', title: '제일 느린 부대',
    lines: [
      '고블린들이 도망갔다.',
      '알고 보니 마왕군에서 제일 발이 느린 부대였다.',
      '',
      '…제일 느린 부대를 제일 먼저 보내다니, 마왕은 순서를 모르는 걸까?',
    ],
  },
  w2: {
    icon: '⚗️', title: '왕국의 이상한 산수',
    lines: [
      '이 왕국의 마법은 좀 이상하다.',
      '용사 두 명을 합치면, 더 센 용사 한 명이 된다.',
      '',
      '2 − 1 = 1. 수학적으로는 맞다. 감정적으로는 좀 그렇다.',
    ],
  },
  w3: {
    icon: '🧮', title: '정찰병의 보고',
    lines: [
      '정찰병이 돌아왔다.',
      '「마왕이 병력을 세다가 틀렸답니다. 자꾸 틀린답니다.」',
      '',
      '그래서 오늘은 예정보다 많이 온다고 한다.',
      '셈을 못 하는 게 이렇게 무서운 일이었다.',
    ],
  },
  w4: {
    icon: '👹', title: '커다란 게 온다',
    lines: [
      '커다란 게 온다.',
      '',
      '「…혹시 대화로 해결할 수는 없나요?」',
      '없다. 옛날에 어떤 병사가 열두 번 물어봤는데, 열두 번 다 없었다.',
      '',
      '자, 자리로.',
    ],
  },
  w5: {
    icon: '🏆', title: '1군단장의 마지막 말',
    lines: [
      '마왕군 1군단장을 물리쳤다.',
      '군단장은 쓰러지며 외쳤다. 「이럴 리가 없다! 우리가 훨씬 많았는데!」',
      '',
      '…많긴 했다. 세는 걸 못 했을 뿐이지.',
    ],
  },
  w10: {
    icon: '🌙', title: '열 번째 밤',
    lines: [
      '열 번째 밤.',
      '적은 줄지 않는다. 오히려 늘었다.',
      '',
      '문득 궁금해졌다. 마왕은 대체 몇 명을 가지고 있는 걸까.',
      '…아마 마왕도 모를 것이다.',
    ],
  },
  w15: {
    icon: '📖', title: '숫자였던 것들',
    lines: [
      '붙잡은 고블린에게 물었다.',
      '「너희는 왜 자꾸 오는 거야?」',
      '「몰라요. 우리도 그냥… 숫자였어요. 세어지려고 태어났대요.」',
      '',
      '처음으로, 이기고 있는데 기분이 이상했다.',
    ],
  },
  w20: {
    icon: '🕯️', title: '끝을 정하는 쪽',
    lines: [
      '마왕은 계산을 못 한다.',
      '그래서 끝을 정하지 못했다. 언제까지 보내야 하는지 모르니까.',
      '',
      '이 전쟁을 끝낼 수 있는 건, 결국 셈을 아는 쪽이다.',
      '…그게 너다.',
    ],
  },
  w25: {
    icon: '⭐', title: '성벽 위의 셈',
    lines: [
      '성벽 위에서 병사들이 조용히 무언가를 세고 있었다.',
      '남은 화살, 남은 시간, 남은 사람.',
      '누가 시킨 것도 아닌데.',
      '',
      '숫자를 세는 법을 배운 쪽이, 결국 끝을 정한다.',
    ],
  },
  w30: {
    icon: '🌅', title: '서른 번째 아침',
    lines: [
      '서른 번의 밤을 버텼다.',
      '왕국 역사서에 이런 문장이 적혔다.',
      '「성은 무너지지 않았다. 셈이 맞았기 때문이다.」',
      '',
      '역사가는 이 문장이 무슨 뜻인지 아직 모른다고 한다.',
    ],
  },
  firstLegend: {
    icon: '👑', title: '전설의 조건',
    lines: [
      '전설의 용사가 깨어났다.',
      '전설은 아무나 되는 게 아니다.',
      '정확히 두 명분의 재료와, 문제 한 개가 필요하다.',
      '',
      '…듣고 보니 조건이 꽤 구체적이다.',
    ],
  },
  firstMythic: {
    icon: '🌌', title: '역사서의 오타',
    lines: [
      '신화 등급.',
      '왕국 역사서에 딱 세 번 나오는 단어다.',
      '그중 두 번은 오타였다.',
      '',
      '이번엔 진짜다.',
    ],
  },
  castleHurt: {
    icon: '🧱', title: '성벽 담당관',
    lines: [
      '성벽에 금이 갔다.',
      '성벽 담당관이 말했다. 「괜찮습니다. 금은 원래 있었습니다.」',
      '',
      '없었다.',
    ],
  },
  champIntro: {
    icon: '🌠', title: '왕국 최후의 기사',
    lines: [
      '성문 앞에서 누군가 손을 흔든다.',
      '별지기 {name} — 왕국에 마지막으로 남은 기사다.',
      '「제가 길을 지킬게요! 몬스터 수는… 세다가 놓쳤지만요.」',
      '',
      '괜찮다. 세는 건 이쪽이 한다. {name}는 베면 된다.',
      '［ 별똥별: A · 은하수: E · 별자리: V · 초상을 누르면 옷장 ］',
    ],
  },
};

/* 웨이브를 깼을 때 띄울 이야기가 있으면 그 키를, 없으면 null.
 * 매 웨이브 띄우면 "스킵을 누르는 게임"이 되므로 초반에 몰고 뒤로 갈수록 성글게. */
const WAVE_BEATS = { 1: 'w1', 2: 'w2', 3: 'w3', 4: 'w4', 5: 'w5', 10: 'w10', 15: 'w15', 20: 'w20', 25: 'w25', 30: 'w30' };

export function beatForWave(wave) {
  return WAVE_BEATS[wave] || null;
}

/* 웨이브 시작 한 줄 — 이번에 뭐가 오는지 알려 주면서 톤도 살린다.
 * 이야기 모달과 달리 매 웨이브 나오므로 짧게. */
const WAVE_QUIPS_KO = [
  '마왕군이 또 온다. 세어 보진 않았다.',
  '이번엔 좀 많아 보인다. 착각이면 좋겠다.',
  '정찰병: 「많습니다.」 그게 보고의 전부였다.',
  '성문을 잠갔다. 잠글 성문이 있다는 게 어디냐.',
  '병사들이 숫자를 세기 시작했다. 좋은 징조다.',
  '마왕군은 오늘도 자기들이 몇 명인지 모른다.',
  '오늘의 목표: 어제보다 하나 더.',
  '북이 울렸다. 북 담당관은 신났다.',
];

export function waveQuip(wave, rng = Math.random) {
  /* 보스가 오는 판은 따로 경고가 뜨니 잡담을 겹치지 않는다 */
  if (wave % 5 === 0) return null;
  const Q = tr(WAVE_QUIPS_KO, WAVE_QUIPS_EN);
  return Q[Math.floor(rng() * Q.length) % Q.length];
}

/* ---------- 별지기의 수다 ----------
 * 준비 단계에 루나가 배치된 용사 곁을 어슬렁거리며 나눈다.
 * [루나의 말, 상대의 대답] 짝 — 대답은 상대 용사 머리 위 말풍선으로 뜬다.
 * 톤 규칙은 이야기와 같다: 세는 것에 서툰 세계 + 김빠지는 마지막 한 마디. */
const CHAMP_CHAT_KO = {
  any: [
    ['오늘 몬스터 몇 마리 왔는지 세어 봤어요?', '세다가 잊어버렸습니다.'],
    ['마왕은 왜 자꾸 쳐들어올까요?', '멈추는 법을 못 세서 그렇답니다.'],
    ['성벽에 금 간 거 봤어요?', '원래 있던 금입니다.'],
    ['오늘 목표는 어제보다 하나 더예요!', '어제가 몇이었는지는 비밀입니다.'],
    ['발판이 참 튼튼하네요.', '발판 담당관이 기뻐하겠군요.'],
    ['무섭지 않아요?', '월급이 더 무섭습니다.'],
    ['별을 세다 보면 마음이 편해져요.', '몬스터도 세 주시면 좋겠습니다.'],
    ['제 검 좀 봐요, 별빛이에요!', '밤에는 끄고 주무십시오.'],
  ],
  byCls: {
    knight:  [['검술 대결 한 판 어때요?', '…근무 중입니다.']],
    guard:   [['방패 뒤에 잠깐 숨어도 돼요?', '한 명당 한 방패입니다.']],
    archer:  [['화살 몇 개 남았어요?', '세어 보라는 말씀이군요… 하나, 둘…']],
    mage:    [['그 구슬로 점도 쳐요?', '내일도 몬스터가 온다고 나옵니다.']],
    paladin: [['후광은 어떻게 켜는 거예요?', '성실하게 살면 켜집니다.']],
    seraph:  [['날개 한 번만 만져 봐도 돼요?', '간지럽습니다.']],
  },
  /* 잔치 — 별지기의 첫마디 (승급한 용사 자리로 달려가면서) */
  feast: [
    '잔치다~!! 🎉',
    '오늘은 창을 놓아도 좋아요!',
    '몇 명이 모였나 세어… 아니, 그냥 놀아요!',
    '제 몫도 남겨 주세요!',
  ],
  /* 배치된 용사가 아무도 없을 때의 혼잣말 */
  solo: [
    '병사가 아무도 없네… 발판이 이렇게 많은데.',
    '길을 세 바퀴 돌았다. 길은 여전히 세 갈래다.',
    '별 하나, 별 둘… 몬스터는 안 세야지.',
    '순찰 이상 무! …보고할 사람이 없지만.',
  ],
};

/* 잔치에서 용사들이 주고받는 한 마디.
 * star = 승급한 당사자(첫 마디를 맡는다), crowd = 나머지가 돌아가며.
 * 짧아야 한다 — 말풍선은 한 줄이고, 0.85초마다 다음 사람이 받는다. */
const FEAST_CHEERS_KO = {
  star: [
    '나 승급했어! 🎉',
    '한 뼘 컸다!',
    '이 망토 새 거야!',
    '더 먹어도 돼요?',
    '내가 오늘 주인공! 🎉',
  ],
  crowd: [
    '와아아! 🎉',
    '축하해!',
    '떡 하나 더!',
    '나도 나도!',
    '만세!',
    '한 판 더! …내일!',
    '내 몫은 어디?',
    '춤춘다 춤춰~ 💃',
    '오늘은 쉬는 날인가?',
    '잘 먹겠습니다!',
  ],
};

/* ---------- English — 같은 열쇠, 같은 톤 ----------
 * 직역하지 않는다: 개그는 "김빠지는 마지막 한 줄"이 살아 있으면 된다.
 * 열쇠와 줄 구조(빈 줄 = 문단)는 한국어와 같아야 한다 — scripts/i18n-check.mjs 가 맞춰 본다. */
const BEATS_EN = {
  prologue: {
    icon: '📜', title: 'The Kingdom\'s Last Line',
    lines: [
      'Word has come: the Demon Army is marching.',
      'The kingdom\'s last line of defense is this one castle.',
      'And the one who will guard it is — you. Just you.',
      '',
      '[ Troops: 0 · Gold: a little · Confidence: checking ]',
    ],
  },
  w1: {
    icon: '🐢', title: 'The Slowest Squad',
    lines: [
      'The goblins ran away.',
      'Turns out they were the slowest squad in the whole Demon Army.',
      '',
      '…Sending the slowest squad first? Does the Demon King not know what order means?',
    ],
  },
  w2: {
    icon: '⚗️', title: 'The Kingdom\'s Strange Arithmetic',
    lines: [
      'Magic in this kingdom is a little strange.',
      'Combine two heroes, and you get one stronger hero.',
      '',
      '2 − 1 = 1. Mathematically correct. Emotionally, a bit much.',
    ],
  },
  w3: {
    icon: '🧮', title: 'The Scout\'s Report',
    lines: [
      'The scout is back.',
      '"The Demon King tried to count his troops and got it wrong. He keeps getting it wrong."',
      '',
      'So today, more are coming than planned.',
      'Who knew not being able to count could be this scary.',
    ],
  },
  w4: {
    icon: '👹', title: 'Something Big Is Coming',
    lines: [
      'Something big is coming.',
      '',
      '"…Couldn\'t we just talk it out?"',
      'No. A soldier once asked twelve times. It was no all twelve times.',
      '',
      'Right. To your posts.',
    ],
  },
  w5: {
    icon: '🏆', title: 'The First Commander\'s Last Words',
    lines: [
      'You defeated the Demon Army\'s First Commander.',
      'As he fell, he cried, "This can\'t be! There were way more of us!"',
      '',
      '…There were a lot. They just couldn\'t count them.',
    ],
  },
  w10: {
    icon: '🌙', title: 'The Tenth Night',
    lines: [
      'The tenth night.',
      'The enemy isn\'t shrinking. If anything, there are more.',
      '',
      'You suddenly wonder: how many does the Demon King even have?',
      '…He probably doesn\'t know either.',
    ],
  },
  w15: {
    icon: '📖', title: 'The Ones Who Were Numbers',
    lines: [
      'You asked a captured goblin,',
      '"Why do you keep coming?"',
      '"Dunno. We were just… numbers. They said we were born to be counted."',
      '',
      'For the first time, winning felt strange.',
    ],
  },
  w20: {
    icon: '🕯️', title: 'The Side That Decides the End',
    lines: [
      'The Demon King can\'t do math.',
      'So he never decided on an end. He doesn\'t know how many to send, or for how long.',
      '',
      'In the end, the side that can count is the one that ends this war.',
      '…That\'s you.',
    ],
  },
  w25: {
    icon: '⭐', title: 'Counting on the Walls',
    lines: [
      'Up on the walls, the soldiers were quietly counting something.',
      'Arrows left, time left, people left.',
      'Nobody told them to.',
      '',
      'The side that learns to count is the one that decides the end.',
    ],
  },
  w30: {
    icon: '🌅', title: 'The Thirtieth Morning',
    lines: [
      'You held for thirty nights.',
      'The kingdom\'s history book recorded one sentence:',
      '"The castle did not fall, because the sums were right."',
      '',
      'The historian says they still don\'t know what it means.',
    ],
  },
  firstLegend: {
    icon: '👑', title: 'What It Takes to Be a Legend',
    lines: [
      'A Legendary hero has awakened.',
      'Not just anyone becomes a legend.',
      'It takes exactly two heroes\' worth of material, and one problem.',
      '',
      '…Now that you say it out loud, that\'s oddly specific.',
    ],
  },
  firstMythic: {
    icon: '🌌', title: 'A Typo in the History Book',
    lines: [
      'Mythic rank.',
      'A word that appears exactly three times in the kingdom\'s history book.',
      'Two of those were typos.',
      '',
      'This time it\'s real.',
    ],
  },
  castleHurt: {
    icon: '🧱', title: 'The Wall Officer',
    lines: [
      'A crack appeared in the wall.',
      'The wall officer said, "No problem. That crack was always there."',
      '',
      'It was not.',
    ],
  },
  champIntro: {
    icon: '🌠', title: 'The Kingdom\'s Last Knight',
    lines: [
      'Someone is waving at you from the castle gate.',
      'Starkeeper {name} — the last knight left in the kingdom.',
      '"I\'ll guard the roads! How many monsters? …I lost count, but still."',
      '',
      'That\'s fine. You do the counting. {name} does the slashing.',
      '[ Shooting Star: A · Milky Way: E · Constellation: V · tap the portrait for the closet ]',
    ],
  },
};

const WAVE_QUIPS_EN = [
  'The Demon Army is coming again. Nobody counted.',
  'Looks like a lot this time. Hopefully that\'s wrong.',
  'Scout: "Lots." That was the whole report.',
  'The gate is locked. At least there\'s a gate to lock.',
  'The soldiers have started counting. A good sign.',
  'The Demon Army still doesn\'t know how many of them there are.',
  'Today\'s goal: one more than yesterday.',
  'The drum sounded. The drum officer is thrilled.',
];

const CHAMP_CHAT_EN = {
  any: [
    ['Did you count how many monsters came today?', 'Lost count partway.'],
    ['Why does the Demon King keep attacking?', 'They say he can\'t count to "stop".'],
    ['Did you see the crack in the wall?', 'It was always there.'],
    ['Today\'s goal is one more than yesterday!', 'What yesterday was is a secret.'],
    ['These pads are really sturdy.', 'The pad officer will be delighted.'],
    ['Aren\'t you scared?', 'Payday scares me more.'],
    ['Counting stars always calms me down.', 'Counting monsters would help too.'],
    ['Look at my sword, it\'s starlight!', 'Please switch it off at bedtime.'],
  ],
  byCls: {
    knight:  [['Fancy a sword duel?', '…I\'m on duty.']],
    guard:   [['Can I hide behind your shield for a sec?', 'One shield per person.']],
    archer:  [['How many arrows are left?', 'You want me to count… one, two…']],
    mage:    [['Can that orb tell fortunes?', 'It says monsters are coming tomorrow too.']],
    paladin: [['How do you switch on the halo?', 'Live honestly and it turns on.']],
    seraph:  [['Can I touch your wings, just once?', 'That tickles.']],
  },
  feast: [
    'Party time~!! 🎉',
    'You can put down your spears today!',
    'Let\'s count how many came… no, let\'s just have fun!',
    'Save some for me!',
  ],
  solo: [
    'No soldiers at all… with this many pads.',
    'Walked the roads three times. Still three roads.',
    'One star, two stars… not counting monsters, though.',
    'Patrol all clear! …No one to report to, though.',
  ],
};

const FEAST_CHEERS_EN = {
  star: [
    'I got promoted! 🎉',
    'I grew a whole inch!',
    'This cape is brand new!',
    'Can I have seconds?',
    'Today\'s my day! 🎉',
  ],
  crowd: [
    'Wooo! 🎉',
    'Congrats!',
    'One more rice cake!',
    'Me too, me too!',
    'Hooray!',
    'One more round! …tomorrow!',
    'Where\'s my share?',
    'Dance, dance~ 💃',
    'Is today a day off?',
    'Thanks for the food!',
  ],
};

export const STORY_KO = { BEATS: BEATS_KO, WAVE_QUIPS: WAVE_QUIPS_KO, CHAMP_CHAT: CHAMP_CHAT_KO, FEAST_CHEERS: FEAST_CHEERS_KO };
export const STORY_EN = { BEATS: BEATS_EN, WAVE_QUIPS: WAVE_QUIPS_EN, CHAMP_CHAT: CHAMP_CHAT_EN, FEAST_CHEERS: FEAST_CHEERS_EN };
export const BEATS = tr(BEATS_KO, BEATS_EN);
export const CHAMP_CHAT = tr(CHAMP_CHAT_KO, CHAMP_CHAT_EN);
export const FEAST_CHEERS = tr(FEAST_CHEERS_KO, FEAST_CHEERS_EN);
