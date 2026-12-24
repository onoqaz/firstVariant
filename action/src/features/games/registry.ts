import { RESTORATION_GAMES } from './data/restorationGames';
import { POINT_AND_CLICK_GAMES } from './data/pointAndClickGames';
import { PUZZLE_GAMES } from './data/puzzleGames';
import { SIMULATOR_MISSIONS } from './data/simulatorMissions';
import type { GameGenre, ModuleGameConfig } from './types';

export const GENRE_META: Record<
  GameGenre,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    borderClass: string;
    description: string;
  }
> = {
  restoration: {
    label: 'Уборка и реставрация',
    shortLabel: 'Реставрация',
    badgeClass: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
    borderClass: 'border-amber-500/35',
    description: 'Стирай окислы, грязь и нагар на верстаке с живыми приборами',
  },
  'point-and-click': {
    label: 'Point-and-Click расследование',
    shortLabel: 'Point-and-Click',
    badgeClass: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
    borderClass: 'border-sky-500/35',
    description: 'Исследуй сцену приборами, собирай улики и чини виновника',
  },
  puzzle: {
    label: 'Интерактивная головоломка',
    shortLabel: 'Головоломка',
    badgeClass: 'bg-violet-500/15 text-violet-700 dark:text-violet-300 border-violet-500/30',
    borderClass: 'border-violet-500/35',
    description: 'Распиновка, калибровка, строгий порядок шагов и криминалистика схем',
  },
  simulator: {
    label: 'Миссия на тренажёре',
    shortLabel: 'Тренажёр',
    badgeClass: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    borderClass: 'border-emerald-500/35',
    description: 'Реальные задания на 3D-машине, осциллографе, X-Ray и симуляторе бокса',
  },
};

const ALL_UNSORTED: ModuleGameConfig[] = [
  ...RESTORATION_GAMES,
  ...POINT_AND_CLICK_GAMES,
  ...PUZZLE_GAMES,
  ...SIMULATOR_MISSIONS,
];

function sortKey(id: string): number {
  const num = parseInt(id, 10);
  return num * 10 + (id.endsWith('b') ? 5 : 0);
}

export const MODULE_GAMES: ModuleGameConfig[] = [...ALL_UNSORTED].sort(
  (a, b) => sortKey(a.moduleId) - sortKey(b.moduleId)
);

export const MODULE_GAME_BY_ID: Record<string, ModuleGameConfig> = Object.fromEntries(
  MODULE_GAMES.map((g) => [g.moduleId, g])
);

export function getModuleGame(moduleId: string | undefined): ModuleGameConfig | undefined {
  if (!moduleId) return undefined;
  return MODULE_GAME_BY_ID[moduleId];
}
