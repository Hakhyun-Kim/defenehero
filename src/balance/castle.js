/* =====================================================
 * 성 — 방어 대상 / 성 업그레이드 / 마법 포탑
 * ===================================================== */

import { tr } from '../i18n.js';
export const CASTLE_HP = 100;
export const CASTLE_POS = { x: 350, y: 58 };
export const CASTLE_UPGRADES = {
  repair:  { name: tr('성 수리', 'Repair Castle'),    emoji: '🔨', cost: () => 40,             desc: tr('성 체력을 25 회복해요', 'Restores 25 castle HP') },
  fortify: { name: tr('성벽 강화', 'Fortify Walls'),  emoji: '🧱', cost: (n) => 60 + n * 40,   desc: tr('성 최대 체력 +30', 'Max castle HP +30'), max: 5 },
  tower:   { name: tr('마법 포탑', 'Magic Turret'),  emoji: '🗼', cost: (n) => 120 + n * 100, desc: tr('성이 스스로 마법 공격!', 'The castle casts magic on its own!'), max: 3 },
};
export const TOWER_DMG = (lv) => 12 + lv * 10;
export const TOWER_PERIOD = (lv) => Math.max(0.8, 1.6 - lv * 0.25);
export const TOWER_RANGE = 300;
