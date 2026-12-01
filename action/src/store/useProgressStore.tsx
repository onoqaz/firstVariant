import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type QuestionRating = 'known' | 'unsure' | 'wrong';

export interface QuestionProgress {
  rating: QuestionRating;
  updatedAt: number;
}

export interface GarageCaseResult {
  solved: boolean;
  cleanFix: boolean; // true = с первого раза без замены исправных деталей
  spent: number;
}

export interface ProgressState {
  theme: 'dark' | 'light';
  xp: number;
  garageBalance: number;
  completedModules: string[];
  questionStats: Record<string, QuestionProgress>;
  solvedCases: Record<string, GarageCaseResult>;
  completedLabs: string[];
  completedMissions: string[];
  checklists: Record<string, boolean[]>;
}

const STORAGE_KEY = 'autoelectric-lab-progress-v1';

const DEFAULT_STATE: ProgressState = {
  theme: 'dark',
  xp: 0,
  garageBalance: 50000,
  completedModules: [],
  questionStats: {},
  solvedCases: {},
  completedLabs: [],
  completedMissions: [],
  checklists: {},
};

export interface RankInfo {
  title: string;
  minXp: number;
  nextXp: number | null;
}

const RANKS: RankInfo[] = [
  { title: 'Стажёр', minXp: 0, nextXp: 250 },
  { title: 'Ученик автоэлектрика', minXp: 250, nextXp: 800 },
  { title: 'Базовый диагност', minXp: 800, nextXp: 1800 },
  { title: 'Диагност-схемотехник', minXp: 1800, nextXp: 3500 },
  { title: 'Мастер-эксперт', minXp: 3500, nextXp: null },
];

interface ProgressContextValue {
  state: ProgressState;
  rank: RankInfo;
  toggleTheme: () => void;
  toggleModuleComplete: (moduleId: string) => void;
  rateQuestion: (questionId: string, rating: QuestionRating) => void;
  recordCaseResult: (caseId: string, result: GarageCaseResult, rewardXp: number) => void;
  toggleLabComplete: (labId: string) => void;
  completeMission: (missionId: string, rewardXp?: number) => void;
  toggleChecklistItem: (listId: string, index: number, total: number) => void;
  resetChecklist: (listId: string, total: number) => void;
  resetAllProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ProgressState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_STATE, ...JSON.parse(saved) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_STATE;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state]);

  const rank = useMemo(() => {
    let current = RANKS[0];
    for (const r of RANKS) {
      if (state.xp >= r.minXp) current = r;
    }
    return current;
  }, [state.xp]);

  const toggleTheme = () => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'dark' ? 'light' : 'dark' }));
  };

  const toggleModuleComplete = (moduleId: string) => {
    setState((prev) => {
      const exists = prev.completedModules.includes(moduleId);
      const completedModules = exists
        ? prev.completedModules.filter((id) => id !== moduleId)
        : [...prev.completedModules, moduleId];
      const xpDelta = exists ? -50 : 50;
      return {
        ...prev,
        completedModules,
        xp: Math.max(0, prev.xp + xpDelta),
      };
    });
  };

  const rateQuestion = (questionId: string, rating: QuestionRating) => {
    setState((prev) => {
      const hadBefore = Boolean(prev.questionStats[questionId]);
      const bonus = !hadBefore && rating === 'known' ? 10 : !hadBefore ? 4 : 0;
      return {
        ...prev,
        xp: prev.xp + bonus,
        questionStats: {
          ...prev.questionStats,
          [questionId]: { rating, updatedAt: Date.now() },
        },
      };
    });
  };

  const recordCaseResult = (caseId: string, result: GarageCaseResult, rewardXp: number) => {
    setState((prev) => {
      const alreadySolved = prev.solvedCases[caseId]?.solved;
      const balanceDelta = result.cleanFix ? 4000 - result.spent : 1500 - result.spent;
      return {
        ...prev,
        xp: alreadySolved ? prev.xp : prev.xp + rewardXp,
        garageBalance: Math.max(0, prev.garageBalance + balanceDelta),
        solvedCases: {
          ...prev.solvedCases,
          [caseId]: result,
        },
      };
    });
  };

  const toggleLabComplete = (labId: string) => {
    setState((prev) => {
      const exists = prev.completedLabs.includes(labId);
      const completedLabs = exists
        ? prev.completedLabs.filter((id) => id !== labId)
        : [...prev.completedLabs, labId];
      return {
        ...prev,
        completedLabs,
        xp: Math.max(0, prev.xp + (exists ? -30 : 30)),
      };
    });
  };

  const completeMission = (missionId: string, rewardXp = 40) => {
    setState((prev) => {
      if (prev.completedMissions.includes(missionId)) return prev;
      return {
        ...prev,
        completedMissions: [...prev.completedMissions, missionId],
        xp: prev.xp + rewardXp,
      };
    });
  };

  const toggleChecklistItem = (listId: string, index: number, total: number) => {
    setState((prev) => {
      const current = prev.checklists[listId] || Array(total).fill(false);
      const next = [...current];
      while (next.length < total) next.push(false);
      next[index] = !next[index];
      return {
        ...prev,
        checklists: {
          ...prev.checklists,
          [listId]: next,
        },
      };
    });
  };

  const resetChecklist = (listId: string, total: number) => {
    setState((prev) => ({
      ...prev,
      checklists: {
        ...prev.checklists,
        [listId]: Array(total).fill(false),
      },
    }));
  };

  const resetAllProgress = () => {
    setState(DEFAULT_STATE);
  };

  return (
    <ProgressContext.Provider
      value={{
        state,
        rank,
        toggleTheme,
        toggleModuleComplete,
        rateQuestion,
        recordCaseResult,
        toggleLabComplete,
        completeMission,
        toggleChecklistItem,
        resetChecklist,
        resetAllProgress,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
};

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used inside ProgressProvider');
  return ctx;
}
