import type { RankInfo } from './types';

export const INITIAL_GARAGE_BALANCE = 50000;

export const XP_SUBCHAPTER = 10;
export const XP_MODULE_BONUS = 50;

export const XP_QUESTION_KNOWN = 10;
export const XP_QUESTION_ATTEMPT = 4;

export const XP_GAME_2_STAR = 60;
export const XP_GAME_3_STAR = 80;
export const XP_GAME_UPGRADE_TO_3 = 20;

export const BALANCE_GAME_2_STAR = 2500;
export const BALANCE_GAME_3_STAR = 3500;
export const BALANCE_GAME_UPGRADE_TO_3 = 1000;

export const BALANCE_CASE_CLEAN = 4000;
export const BALANCE_CASE_STANDARD = 1500;

export const XP_LAB_COMPLETE = 30;
export const XP_MISSION_DEFAULT = 40;

export const XP_LEVEL_BOSS = 150;
export const BALANCE_LEVEL_BOSS = 7500;

export const RANKS: RankInfo[] = [
  { title: 'Стажёр', minXp: 0, nextXp: 250 },
  { title: 'Ученик автоэлектрика', minXp: 250, nextXp: 800 },
  { title: 'Базовый диагност', minXp: 800, nextXp: 1800 },
  { title: 'Диагност-схемотехник', minXp: 1800, nextXp: 3500 },
  { title: 'Мастер-эксперт', minXp: 3500, nextXp: null },
];

export function getRankForXp(xp: number): RankInfo {
  let current = RANKS[0];
  for (const r of RANKS) {
    if (xp >= r.minXp) current = r;
  }
  return current;
}
