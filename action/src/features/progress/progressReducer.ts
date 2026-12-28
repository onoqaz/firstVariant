import {
  BALANCE_CASE_CLEAN,
  BALANCE_CASE_STANDARD,
  BALANCE_GAME_2_STAR,
  BALANCE_GAME_3_STAR,
  BALANCE_GAME_UPGRADE_TO_3,
  BALANCE_LEVEL_BOSS,
  INITIAL_GARAGE_BALANCE,
  XP_GAME_2_STAR,
  XP_GAME_3_STAR,
  XP_GAME_UPGRADE_TO_3,
  XP_LAB_COMPLETE,
  XP_LEVEL_BOSS,
  XP_MISSION_DEFAULT,
  XP_MODULE_BONUS,
  XP_QUESTION_ATTEMPT,
  XP_QUESTION_KNOWN,
  XP_SUBCHAPTER,
} from './rewards';
import {
  DEFAULT_STATE,
  type GarageCaseResult,
  type ProgressState,
  type QuestionRating,
} from './types';

export type ProgressAction =
  | { type: 'HYDRATE'; state: ProgressState }
  | { type: 'RESET' }
  | { type: 'COMPLETE_SUBCHAPTER'; moduleId: string; chapterId: string; totalChapters: number }
  | { type: 'RATE_QUESTION'; questionId: string; rating: QuestionRating; now?: number }
  | {
      type: 'RECORD_GAME_RESULT';
      moduleId: string;
      stars: 1 | 2 | 3;
      mistakes: number;
      now?: number;
    }
  | { type: 'RECORD_CASE_RESULT'; caseId: string; result: GarageCaseResult; rewardXp: number }
  | { type: 'TOGGLE_LAB_COMPLETE'; labId: string }
  | { type: 'COMPLETE_MISSION'; missionId: string; rewardXp?: number }
  | { type: 'COMPLETE_LEVEL_BOSS'; level: 1 | 2 | 3 | 4 }
  | { type: 'TOGGLE_CHECKLIST_ITEM'; listId: string; index: number; total: number }
  | { type: 'RESET_CHECKLIST'; listId: string; total: number };

export function hasMeaningfulProgress(s: ProgressState): boolean {
  return (
    s.xp > 0 ||
    s.garageBalance !== INITIAL_GARAGE_BALANCE ||
    s.completedModules.length > 0 ||
    Object.values(s.completedChapters).some((arr) => arr.length > 0) ||
    Object.keys(s.questionStats).length > 0 ||
    Object.keys(s.gameResults).length > 0 ||
    Object.keys(s.solvedCases).length > 0 ||
    s.completedLabs.length > 0 ||
    s.completedMissions.length > 0 ||
    Object.values(s.checklists).some((arr) => arr.some(Boolean))
  );
}

export function progressReducer(state: ProgressState, action: ProgressAction): ProgressState {
  switch (action.type) {
    case 'HYDRATE':
      return { ...DEFAULT_STATE, ...action.state };

    case 'RESET':
      return DEFAULT_STATE;

    case 'COMPLETE_SUBCHAPTER': {
      const { moduleId, chapterId, totalChapters } = action;
      const current = state.completedChapters[moduleId] || [];
      const alreadyDone = current.includes(chapterId);
      const nextChapters = alreadyDone ? current : [...current, chapterId];
      let xpGain = alreadyDone ? 0 : XP_SUBCHAPTER;
      let nextModules = state.completedModules;

      if (
        totalChapters > 0 &&
        nextChapters.length >= totalChapters &&
        !state.completedModules.includes(moduleId)
      ) {
        nextModules = [...state.completedModules, moduleId];
        xpGain += XP_MODULE_BONUS;
      }

      if (alreadyDone && nextModules === state.completedModules) return state;

      return {
        ...state,
        xp: state.xp + xpGain,
        completedModules: nextModules,
        completedChapters: {
          ...state.completedChapters,
          [moduleId]: nextChapters,
        },
      };
    }

    case 'RATE_QUESTION': {
      const { questionId, rating } = action;
      const hadBefore = Boolean(state.questionStats[questionId]);
      const bonus = !hadBefore
        ? rating === 'known'
          ? XP_QUESTION_KNOWN
          : XP_QUESTION_ATTEMPT
        : 0;
      return {
        ...state,
        xp: state.xp + bonus,
        questionStats: {
          ...state.questionStats,
          [questionId]: { rating, updatedAt: action.now ?? Date.now() },
        },
      };
    }

    case 'RECORD_GAME_RESULT': {
      const { moduleId, stars, mistakes } = action;
      const existing = state.gameResults[moduleId];
      const bestStars = (existing ? Math.max(existing.stars, stars) : stars) as 1 | 2 | 3;
      const bestMistakes = existing ? Math.min(existing.mistakes, mistakes) : mistakes;

      let xpGain = 0;
      let balanceGain = 0;
      if (!existing?.completed) {
        xpGain = stars === 3 ? XP_GAME_3_STAR : XP_GAME_2_STAR;
        balanceGain = stars === 3 ? BALANCE_GAME_3_STAR : BALANCE_GAME_2_STAR;
      } else if (stars === 3 && existing.stars < 3) {
        xpGain = XP_GAME_UPGRADE_TO_3;
        balanceGain = BALANCE_GAME_UPGRADE_TO_3;
      }

      return {
        ...state,
        xp: state.xp + xpGain,
        garageBalance: state.garageBalance + balanceGain,
        gameResults: {
          ...state.gameResults,
          [moduleId]: {
            completed: true,
            stars: bestStars,
            mistakes: bestMistakes,
            updatedAt: action.now ?? Date.now(),
          },
        },
      };
    }

    case 'RECORD_CASE_RESULT': {
      const { caseId, result, rewardXp } = action;
      const alreadySolved = state.solvedCases[caseId]?.solved;
      const balanceDelta = result.cleanFix
        ? BALANCE_CASE_CLEAN - result.spent
        : BALANCE_CASE_STANDARD - result.spent;
      return {
        ...state,
        xp: alreadySolved ? state.xp : state.xp + rewardXp,
        garageBalance: Math.max(0, state.garageBalance + balanceDelta),
        solvedCases: {
          ...state.solvedCases,
          [caseId]: result,
        },
      };
    }

    case 'TOGGLE_LAB_COMPLETE': {
      const { labId } = action;
      const exists = state.completedLabs.includes(labId);
      const completedLabs = exists
        ? state.completedLabs.filter((id) => id !== labId)
        : [...state.completedLabs, labId];
      return {
        ...state,
        completedLabs,
        xp: Math.max(0, state.xp + (exists ? -XP_LAB_COMPLETE : XP_LAB_COMPLETE)),
      };
    }

    case 'COMPLETE_MISSION': {
      const { missionId, rewardXp = XP_MISSION_DEFAULT } = action;
      if (state.completedMissions.includes(missionId)) return state;
      return {
        ...state,
        completedMissions: [...state.completedMissions, missionId],
        xp: state.xp + rewardXp,
      };
    }

    case 'COMPLETE_LEVEL_BOSS': {
      const missionId = `level-boss-${action.level}`;
      if (state.completedMissions.includes(missionId)) return state;
      return {
        ...state,
        completedMissions: [...state.completedMissions, missionId],
        xp: state.xp + XP_LEVEL_BOSS,
        garageBalance: state.garageBalance + BALANCE_LEVEL_BOSS,
      };
    }

    case 'TOGGLE_CHECKLIST_ITEM': {
      const { listId, index, total } = action;
      const current = state.checklists[listId] || Array(total).fill(false);
      const next = [...current];
      while (next.length < total) next.push(false);
      next[index] = !next[index];
      return {
        ...state,
        checklists: {
          ...state.checklists,
          [listId]: next,
        },
      };
    }

    case 'RESET_CHECKLIST': {
      const { listId, total } = action;
      return {
        ...state,
        checklists: {
          ...state.checklists,
          [listId]: Array(total).fill(false),
        },
      };
    }
  }
}
