import React, { createContext, useCallback, useContext, useMemo, useReducer } from 'react';
import {
  LEGACY_OLD_TO_NEW,
  migrateLegacyProgress,
  readLocalProgressState,
} from '../features/progress/progressMigrations';
import { progressReducer } from '../features/progress/progressReducer';
import { useProgressSync } from '../features/progress/progressSync';
import { getRankForXp, RANKS } from '../features/progress/rewards';
import {
  DEFAULT_STATE,
  type GarageCaseResult,
  type ModuleGameResult,
  type ProgressState,
  type QuestionProgress,
  type QuestionRating,
  type RankInfo,
  type SyncStatus,
} from '../features/progress/types';
import { ThemeProvider, useTheme } from '../features/progress/useTheme';

export {
  DEFAULT_STATE,
  LEGACY_OLD_TO_NEW,
  migrateLegacyProgress,
  RANKS,
  useTheme,
  type GarageCaseResult,
  type ModuleGameResult,
  type ProgressState,
  type QuestionProgress,
  type QuestionRating,
  type RankInfo,
  type SyncStatus,
};

interface ProgressStateContextValue {
  state: ProgressState;
  rank: RankInfo;
  syncStatus: SyncStatus;
}

interface ProgressActionsContextValue {
  completeSubchapter: (moduleId: string, chapterId: string, totalChapters: number) => void;
  rateQuestion: (questionId: string, rating: QuestionRating) => void;
  recordGameResult: (moduleId: string, stars: 1 | 2 | 3, mistakes: number) => void;
  recordCaseResult: (caseId: string, result: GarageCaseResult, rewardXp: number) => void;
  toggleLabComplete: (labId: string) => void;
  completeMission: (missionId: string, rewardXp?: number) => void;
  completeLevelBoss: (level: 1 | 2 | 3 | 4) => void;
  toggleChecklistItem: (listId: string, index: number, total: number) => void;
  resetChecklist: (listId: string, total: number) => void;
  resetAllProgress: () => void;
}

interface ProgressContextValue extends ProgressStateContextValue, ProgressActionsContextValue {
  toggleTheme: () => void;
}

const ProgressStateContext = createContext<ProgressStateContextValue | null>(null);
const ProgressActionsContext = createContext<ProgressActionsContextValue | null>(null);

const ProgressStoreInner: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(progressReducer, undefined, readLocalProgressState);

  const handleHydrate = useCallback((next: ProgressState) => {
    dispatch({ type: 'HYDRATE', state: next });
  }, []);

  const { syncStatus, resetRemote } = useProgressSync({
    state,
    onHydrate: handleHydrate,
  });

  const rank = useMemo(() => getRankForXp(state.xp), [state.xp]);

  const completeSubchapter = useCallback(
    (moduleId: string, chapterId: string, totalChapters: number) => {
      dispatch({ type: 'COMPLETE_SUBCHAPTER', moduleId, chapterId, totalChapters });
    },
    []
  );

  const rateQuestion = useCallback((questionId: string, rating: QuestionRating) => {
    dispatch({ type: 'RATE_QUESTION', questionId, rating });
  }, []);

  const recordGameResult = useCallback(
    (moduleId: string, stars: 1 | 2 | 3, mistakes: number) => {
      dispatch({ type: 'RECORD_GAME_RESULT', moduleId, stars, mistakes });
    },
    []
  );

  const recordCaseResult = useCallback(
    (caseId: string, result: GarageCaseResult, rewardXp: number) => {
      dispatch({ type: 'RECORD_CASE_RESULT', caseId, result, rewardXp });
    },
    []
  );

  const toggleLabComplete = useCallback((labId: string) => {
    dispatch({ type: 'TOGGLE_LAB_COMPLETE', labId });
  }, []);

  const completeMission = useCallback((missionId: string, rewardXp?: number) => {
    dispatch({ type: 'COMPLETE_MISSION', missionId, rewardXp });
  }, []);

  const completeLevelBoss = useCallback((level: 1 | 2 | 3 | 4) => {
    dispatch({ type: 'COMPLETE_LEVEL_BOSS', level });
  }, []);

  const toggleChecklistItem = useCallback((listId: string, index: number, total: number) => {
    dispatch({ type: 'TOGGLE_CHECKLIST_ITEM', listId, index, total });
  }, []);

  const resetChecklist = useCallback((listId: string, total: number) => {
    dispatch({ type: 'RESET_CHECKLIST', listId, total });
  }, []);

  const resetAllProgress = useCallback(() => {
    resetRemote();
    dispatch({ type: 'RESET' });
  }, [resetRemote]);

  const stateValue = useMemo<ProgressStateContextValue>(
    () => ({ state, rank, syncStatus }),
    [state, rank, syncStatus]
  );

  const actionsValue = useMemo<ProgressActionsContextValue>(
    () => ({
      completeSubchapter,
      rateQuestion,
      recordGameResult,
      recordCaseResult,
      toggleLabComplete,
      completeMission,
      completeLevelBoss,
      toggleChecklistItem,
      resetChecklist,
      resetAllProgress,
    }),
    [
      completeSubchapter,
      rateQuestion,
      recordGameResult,
      recordCaseResult,
      toggleLabComplete,
      completeMission,
      completeLevelBoss,
      toggleChecklistItem,
      resetChecklist,
      resetAllProgress,
    ]
  );

  return (
    <ProgressActionsContext.Provider value={actionsValue}>
      <ProgressStateContext.Provider value={stateValue}>{children}</ProgressStateContext.Provider>
    </ProgressActionsContext.Provider>
  );
};

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <ThemeProvider>
    <ProgressStoreInner>{children}</ProgressStoreInner>
  </ThemeProvider>
);

export function useProgressState(): ProgressStateContextValue {
  const ctx = useContext(ProgressStateContext);
  if (!ctx) throw new Error('useProgressState must be used inside ProgressProvider');
  return ctx;
}

export function useProgressActions(): ProgressActionsContextValue {
  const ctx = useContext(ProgressActionsContext);
  if (!ctx) throw new Error('useProgressActions must be used inside ProgressProvider');
  return ctx;
}

export function useProgress(): ProgressContextValue {
  const { state, rank, syncStatus } = useProgressState();
  const actions = useProgressActions();
  const { theme, toggleTheme } = useTheme();

  return useMemo(
    () => ({
      state: { ...state, theme },
      rank,
      syncStatus,
      toggleTheme,
      ...actions,
    }),
    [state, theme, rank, syncStatus, toggleTheme, actions]
  );
}
