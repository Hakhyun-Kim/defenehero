/* =====================================================
 * 별지기 — 메인 캐릭터 (길을 순찰하는 왕국 최후의 기사)
 *
 * ★ 왜 존재하나: 신화 도감을 다 채우면 "할 게" 없어지는데 게임은 계속
 *   어려워진다. 용사는 조합이 끝이지만 별지기는 레벨·스킬트리로 끝없이
 *   자라고, 별똥별·은하수는 "지금 이 순간" 누르는 내 손이다.
 *   후반 콘텐츠 = 조합이 아니라 별지기의 성장 + 마법의 판단.
 *
 * 규칙 요약:
 *   - 웨이브 중엔 가장 앞선 몬스터에게 달려가 교전한다 (일반 몬스터는 잠시 붙잡는다)
 *   - 체력이 다하면 그 웨이브는 아웃 — 다음 준비 단계에 다시 일어난다
 *   - 마법은 별지기의 것이라 쓰러져 있으면 못 쓴다 (지키는 이유가 생긴다)
 *   - 모든 처치가 경험치를 주고, 웨이브 클리어가 보너스, 완벽 방어면 별조각까지
 * ===================================================== */

import { tr } from '../i18n.js';
export const CHAMP = {
  name: tr('별지기 루나', 'Starkeeper Luna'), short: tr('루나', 'Luna'), emoji: '🌠',
  baseHp: 70, hpPerLv: 12,
  baseDmg: 9, dmgPerLv: 2.4,
  spd: 1.15,                    // 초당 공격 횟수
  range: 48,                    // 교전(근접) 거리
  moveSpd: 95,                  // 이동 속도 (논리px/초 — 대부분의 몬스터보다 조금 빠르다)
  crit: { chance: 0.2, mul: 2.0 },
  /* 교전 반격: 상대 castleDmg × 비율 = 별지기가 받는 초당 피해.
   * 성 피해 곡선(castleDmgScale)을 그대로 곱해 후반 몬스터일수록 아프다. */
  contactRatio: 0.5,
  bossContactMul: 1.3,          // 보스와 맞붙는 건 원래 무모한 일이다
};
export const CHAMP_HOME = { x: 350, y: 96 };        // 성문 앞 광장 (웨이브 시작 위치)
/* 붙잡기(길막): 한 번에 한 명, 최대 6초 — 그 뒤엔 4초간 붙잡히지 않는다.
 * 상한이 없으면 "못 죽이는데 안 죽는" 교착이 생길 수 있다. 보스는 안 잡힌다. */
export const CHAMP_HOLD = { max: 6, immune: 4 };
export const CHAMP_AURA = { range: 95, mul: 0.8 };  // 수호 스킬 [별의 결계]

/* ---------- 경험치 ----------
 * 모든 처치가 조금씩 주고(지휘관은 전장을 본다), 직접 처치는 두 배.
 * 웨이브 클리어가 보너스, 성이 무피해면(완벽 방어) 더 크게 + 별조각 1. */
export const CHAMP_XP = {
  kill: 1, elite: 3, midBoss: 6, boss: 14,
  ownKillMul: 2,
  clear: (w) => 8 + w * 2,
  perfectMul: 1.6,
  maxLevel: 30,
};
export const champXpNeed = (lv) => Math.round(26 * Math.pow(1.18, lv - 1));

/* ---------- 마법 ----------
 * 별똥별: 무료·쿨다운. 보스가 있으면 보스에게, 없으면 성문에 제일 가까운 적에게.
 *   피해 = 고정 + 별지기 공격력 비례 + 대상 최대체력의 5% (보스전에서도 의미가 있게)
 * 은하수(궁극기): 처치로 충전, 가득 차면 화면의 모든 적을 때리고 얼린다.
 * 별똥별이 준비된 채 한참 놀고 있으면 별지기가 알아서 쓴다 —
 * 버튼을 잊은 아이의 화면에서도 별은 떨어져야 한다. */
export const STAR = {
  base: 26, dmgMul: 3.2, pctHp: 0.035,
  splash: 66, splashRatio: 0.5,
  cd: 9,
  autoAfter: 12,                // 준비된 채 이만큼 지나면 자동 시전
};
export const ULT = {
  dmgMul: 8, pctHp: 0.09,
  slow: { mul: 0.5, dur: 3.5 },
  /* 충전량 (처치당) */
  kill: 0.012, elite: 0.02, mid: 0.06, boss: 0.12, wave: 0.15,
};

/* ---------- 스킬트리 (별자리) ----------
 * 세 별자리 × 세 별. need = 같은 별자리에 먼저 쓴 포인트 수 (선행 조건).
 * 값은 "행동이 바뀌는 별"이 각 별자리의 끝에 오도록 배열했다 —
 * 숫자 스킬은 계단, 마지막 별은 보상. */
export const CHAMP_BRANCHES = {
  blade: { name: tr('별빛 검술', 'Starlight Swordplay'), emoji: '⚔️' },
  star:  { name: tr('별똥별', 'Shooting Star'),   emoji: '☄️' },
  guard: { name: tr('수호 별자리', 'Guardian Stars'), emoji: '🛡️' },
};
export const CHAMP_SKILLS = {
  blade1: { branch: 'blade', name: tr('별빛 검격', 'Starlight Strike'), emoji: '⚔️', max: 3, need: 0, per: tr('공격력 +25%', 'Attack +25%'),        desc: tr('검이 별빛으로 벼려진다', 'The blade is forged in starlight') },
  blade2: { branch: 'blade', name: tr('유성 검무', 'Meteor Dance'), emoji: '💨', max: 2, need: 1, per: tr('공격속도 +18%', 'Attack speed +18%'),      desc: tr('유성처럼 빠르게 벤다', 'Slashes as fast as a meteor') },
  blade3: { branch: 'blade', name: tr('회전 베기', 'Spin Slash'), emoji: '🌀', max: 1, need: 3, per: tr('주변 전체 타격', 'Hits everything around'),     desc: tr('한 번 벨 때 주변 모두를 벤다!', 'Each slash cuts everyone nearby!') },
  star1:  { branch: 'star',  name: tr('큰 별똥별', 'Big Shooting Star'), emoji: '☄️', max: 3, need: 0, per: tr('별똥별 피해 +35%', 'Shooting Star damage +35%'),   desc: tr('더 크고 뜨거운 별이 떨어진다', 'A bigger, hotter star falls') },
  star2:  { branch: 'star',  name: tr('빠른 부름', 'Quick Call'), emoji: '⏱️', max: 2, need: 1, per: tr('별똥별 쿨다운 -20%', 'Shooting Star cooldown -20%'), desc: tr('별이 부름에 빨리 응답한다', 'The stars answer faster') },
  star3:  { branch: 'star',  name: tr('세쌍둥이 별', 'Triplet Stars'), emoji: '✨', max: 1, need: 3, per: tr('별똥별 3개', '3 Shooting Stars'),        desc: tr('별똥별이 세 개씩 떨어진다!', 'Shooting Stars fall in threes!') },
  guard1: { branch: 'guard', name: tr('별의 갑옷', 'Star Armor'), emoji: '💖', max: 3, need: 0, per: tr('체력 +30%', 'HP +30%'),          desc: tr('별빛이 갑옷이 된다', 'Starlight becomes armor') },
  guard2: { branch: 'guard', name: tr('수호의 빛', 'Guarding Light'), emoji: '🕯️', max: 2, need: 1, per: tr('처치 시 성 +1 회복', 'Castle +1 HP per kill'), desc: tr('별지기의 승리가 성을 치유한다', 'Each Starkeeper win heals the castle') },
  guard3: { branch: 'guard', name: tr('별의 결계', 'Star Barrier'), emoji: '❄️', max: 1, need: 3, per: tr('주변 적 20% 감속', 'Nearby enemies 20% slower'),   desc: tr('별지기 곁에서 적이 느려진다', 'Enemies slow down near the Starkeeper') },
};
/* 봇/데모가 찍는 순서 — 사람 없이도 그럴듯하게 자라야 밸런스 봇이 실제 플레이와 같아진다 */
export const SKILL_PLAN = ['blade1', 'guard1', 'star1', 'blade2', 'star2', 'blade3', 'guard2', 'star3', 'guard3'];

/* ---------- 별의 축복 (영구 성장) ----------
 * 별조각을 쓸 곳이 넷뿐이라 축복이 심심했다 — 별지기 세 줄이 여기에 얹힌다.
 * apply는 economy.js의 META_UPGRADES가 그대로 가져다 쓴다. */
export const champHpMul  = (lv) => 1 + 0.12 * (lv || 0);
export const champDmgMul = (lv) => 1 + 0.10 * (lv || 0);
export const champUltMul = (lv) => 1 + 0.12 * (lv || 0);

/* ---------- 옷장 (꾸미기) ----------
 * 모델이 코드 생성이라 스킨도 데이터다: 축마다 고른 선택지가 색과 파츠를 정한다.
 * 능력치와 무관한 순수 치장이고, 이름과 함께 이 기기(localStorage)에 저장돼
 * 판이 끝나도 유지된다 — "내 캐릭터"는 판보다 오래 산다. */
export const CHAMP_DEFAULT_NAME = tr('루나', 'Luna');
export const CHAMP_WARDROBE = {
  hair: {
    name: tr('머리', 'Hair'), emoji: '💇',
    options: {
      silver: { name: tr('은빛', 'Silver'), color: 0xe8e4f4 },
      gold:   { name: tr('금빛', 'Gold'), color: 0xf2d98a },
      brown:  { name: tr('밤색', 'Chestnut'), color: 0x7a5230 },
      pink:   { name: tr('분홍', 'Pink'), color: 0xf5a8c8 },
      sky:    { name: tr('하늘', 'Sky'), color: 0x9fd0f0 },
    },
  },
  outfit: {
    name: tr('옷', 'Outfit'), emoji: '🧥',
    options: {
      night:  { name: tr('별밤', 'Starry Night'), tunic: 0x3b4a8f, sleeve: 0x2d3a74, pants: 0x252f5a, cape: 0x1e2a5e },
      rose:   { name: tr('장미', 'Rose'), tunic: 0xb84a6e, sleeve: 0x963a58, pants: 0x5a2438, cape: 0x7a2c48 },
      forest: { name: tr('숲', 'Forest'),   tunic: 0x3f8f57, sleeve: 0x2f7044, pants: 0x24462e, cape: 0x1e3a28 },
      sunset: { name: tr('노을', 'Sunset'), tunic: 0xd97a3d, sleeve: 0xb85f2c, pants: 0x6e3a1e, cape: 0x8a4426 },
      snow:   { name: tr('눈꽃', 'Snowflake'), tunic: 0xe8ecf4, sleeve: 0xc8d2e2, pants: 0x8a94ac, cape: 0xaab6cc },
    },
  },
  weapon: {
    name: tr('무기', 'Weapon'), emoji: '⚔️',
    options: {
      sword: { name: tr('별빛 검', 'Starlight Sword') },
      dual:  { name: tr('쌍검', 'Twin Swords') },
      staff: { name: tr('별 지팡이', 'Star Staff') },
    },
  },
  star: {
    name: tr('별빛', 'Starlight'), emoji: '✨',
    options: {
      gold:   { name: tr('금빛', 'Gold'), color: 0xffe27a },
      pink:   { name: tr('분홍', 'Pink'), color: 0xff9ecb },
      sky:    { name: tr('하늘', 'Sky'), color: 0x9fe8ff },
      violet: { name: tr('보라', 'Violet'), color: 0xd8b4ff },
      lime:   { name: tr('연두', 'Lime'), color: 0xb6f09a },
    },
  },
};
export const CHAMP_LOOK_DEFAULT = { hair: 'silver', outfit: 'night', weapon: 'sword', star: 'gold' };

/* 저장값 방어 — 모르는 키·지워진 옵션은 기본값으로 되돌린다 */
export function champLookOf(raw) {
  const look = { ...CHAMP_LOOK_DEFAULT };
  if (raw && typeof raw === 'object') {
    for (const k of Object.keys(CHAMP_LOOK_DEFAULT)) {
      if (raw[k] && CHAMP_WARDROBE[k].options[raw[k]]) look[k] = raw[k];
    }
  }
  return look;
}
export function champNameOf(raw) {
  const name = (typeof raw === 'string' ? raw : '').trim().slice(0, 8);
  /* 기본 이름은 언어를 따라간다 — 한국어로 저장해 둔 "루나"가 영어 화면에 그대로 남지 않게 */
  if (!name || name === '루나' || name === 'Luna') return CHAMP_DEFAULT_NAME; // i18n-ok
  return name;
}
