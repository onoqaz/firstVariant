import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';

export type QuestionRating = 'known' | 'unsure' | 'wrong';
export type SyncStatus = 'loading' | 'saved' | 'saving' | 'offline';

export interface QuestionProgress {
  rating: QuestionRating;
  updatedAt: number;
}

export interface GarageCaseResult {
  solved: boolean;
  cleanFix: boolean; // true = с первого раза без замены исправных деталей
  spent: number;
}

export interface ModuleGameResult {
  completed: boolean;
  stars: 1 | 2 | 3;
  mistakes: number;
  updatedAt: number;
}

export interface ProgressState {
  theme: 'dark' | 'light';
  xp: number;
  garageBalance: number;
  completedModules: string[];
  completedChapters: Record<string, string[]>;
  questionStats: Record<string, QuestionProgress>;
  gameResults: Record<string, ModuleGameResult>;
  solvedCases: Record<string, GarageCaseResult>;
  completedLabs: string[];
  completedMissions: string[];
  checklists: Record<string, boolean[]>;
}

const STORAGE_KEY = 'autoelectric-lab-progress-v2';
const LEGACY_STORAGE_KEY = 'autoelectric-lab-progress-v1';
const API_URL = '/api/progress';

export const LEGACY_OLD_TO_NEW: Record<string, string> = {
  '01': '01', '21': '02', '15': '03', '19': '04', '02': '05', '05': '06', '06': '07', '34': '08', '07': '09', '18': '10',
  '22': '11', '23': '12', '24': '13', '33': '14', '32': '15', '17': '16', '13': '17', '14': '18', '11': '19', '12': '20',
  '08': '21', '03': '22', '04': '23', '38': '24', '09': '25', '37': '26', '20': '27', '25': '28', '26': '29', '27': '30',
  '28': '31', '10': '32', '35': '33', '36': '34', '29': '35', '17b': '36', '31': '37', '30': '38', '16': '39',
};

export function migrateLegacyProgress(raw: Partial<ProgressState>): ProgressState {
  const mapMod = (id: string) => LEGACY_OLD_TO_NEW[id] ?? id;
  const completedModules = [...new Set((raw.completedModules ?? []).map(mapMod))];
  const completedChapters: Record<string, string[]> = {};
  for (const [oldMod, chs] of Object.entries(raw.completedChapters ?? {})) {
    const newMod = mapMod(oldMod);
    completedChapters[newMod] = (chs ?? []).map((ch) =>
      ch.startsWith(`${oldMod}-ch-`) ? `${newMod}-ch-${ch.slice(oldMod.length + 4)}` : ch
    );
  }
  const questionStats: Record<string, QuestionProgress> = {};
  for (const [qId, entry] of Object.entries(raw.questionStats ?? {})) {
    const m = qId.match(/^(\d{2}b?)-q(.+)$/);
    const nextQId = m && LEGACY_OLD_TO_NEW[m[1]] ? `${LEGACY_OLD_TO_NEW[m[1]]}-q${m[2]}` : qId;
    questionStats[nextQId] = entry;
  }
  const gameResults: Record<string, ModuleGameResult> = {};
  for (const [oldMod, entry] of Object.entries(raw.gameResults ?? {})) {
    gameResults[mapMod(oldMod)] = entry;
  }
  return {
    ...DEFAULT_STATE,
    ...raw,
    completedModules,
    completedChapters,
    questionStats,
    gameResults,
  };
}

export const DEFAULT_STATE: ProgressState = {
  theme: 'dark',
  xp: 0,
  garageBalance: 50000,
  completedModules: [],
  completedChapters: {},
  questionStats: {},
  gameResults: {},
  solvedCases: {},
  completedLabs: [],
  completedMissions: [],
  checklists: {},
};

function hasMeaningfulProgress(s: ProgressState): boolean {
  return (
    s.xp > 0 ||
    s.garageBalance !== 50000 ||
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

function readLocalState(): ProgressState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return { ...DEFAULT_STATE, ...JSON.parse(saved) };
    }
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const migrated = migrateLegacyProgress(JSON.parse(legacy) as Partial<ProgressState>);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(migrated));
      return migrated;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_STATE;
}

export interface RankInfo {
  title: string;
  minXp: number;
  nextXp: number | null;
}

export const RANKS: RankInfo[] = [
  { title: 'Стажёр', minXp: 0, nextXp: 250 },
  { title: 'Ученик автоэлектрика', minXp: 250, nextXp: 800 },
  { title: 'Базовый диагност', minXp: 800, nextXp: 1800 },
  { title: 'Диагност-схемотехник', minXp: 1800, nextXp: 3500 },
  { title: 'Мастер-эксперт', minXp: 3500, nextXp: null },
];

interface ProgressContextValue {
  state: ProgressState;
  rank: RankInfo;
  syncStatus: SyncStatus;
  toggleTheme: () => void;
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

const ProgressContext = createContext<ProgressContextValue | null>(null);

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ProgressState>(readLocalState);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('loading');

  const hydratedRef = useRef(false);
  const skipNextSaveRef = useRef(false);
  const pendingSaveRef = useRef(false);
  const latestStateRef = useRef<ProgressState>(state);
  const saveTimerRef = useRef<number | null>(null);

  latestStateRef.current = state;

  // Apply theme & mirror to localStorage immediately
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

  // Initial load from SQLite3 API (with seamless migration from localStorage)
  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      try {
        const res = await fetch(API_URL, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = (await res.json()) as {
          exists: boolean;
          state: Partial<ProgressState> | null;
        };
        if (cancelled) return;

        if (data.exists && data.state) {
          const merged: ProgressState = { ...DEFAULT_STATE, ...data.state };
          skipNextSaveRef.current = true;
          hydratedRef.current = true;
          setState(merged);
          setSyncStatus('saved');
          return;
        }

        // Fresh SQLite DB: migrate non-empty localStorage progress automatically
        const local = readLocalState();
        hydratedRef.current = true;
        if (hasMeaningfulProgress(local)) {
          setSyncStatus('saving');
          const putRes = await fetch(API_URL, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(local),
          });
          if (!putRes.ok) throw new Error(`PUT HTTP ${putRes.status}`);
          if (cancelled) return;
        }
        setSyncStatus('saved');
      } catch {
        if (cancelled) return;
        hydratedRef.current = true;
        setSyncStatus('offline');
      }
    }

    hydrate();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced persist to SQLite3 on state change
  useEffect(() => {
    if (!hydratedRef.current) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }

    pendingSaveRef.current = true;
    setSyncStatus('saving');

    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(async () => {
      saveTimerRef.current = null;
      const snapshot = latestStateRef.current;
      try {
        const res = await fetch(API_URL, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(snapshot),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        pendingSaveRef.current = false;
        setSyncStatus('saved');
      } catch {
        setSyncStatus('offline');
      }
    }, 300);

    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [state]);

  // Flush unsaved changes on tab hide/close using sendBeacon
  useEffect(() => {
    const flushBeacon = () => {
      if (!hydratedRef.current || !pendingSaveRef.current) return;
      try {
        const blob = new Blob([JSON.stringify(latestStateRef.current)], {
          type: 'application/json',
        });
        if (navigator.sendBeacon(API_URL, blob)) {
          pendingSaveRef.current = false;
        }
      } catch {
        // ignore
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushBeacon();
    };

    window.addEventListener('pagehide', flushBeacon);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flushBeacon);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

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

  const completeSubchapter = (moduleId: string, chapterId: string, totalChapters: number) => {
    setState((prev) => {
      const current = prev.completedChapters[moduleId] || [];
      const alreadyDone = current.includes(chapterId);
      const nextChapters = alreadyDone ? current : [...current, chapterId];
      let xpGain = alreadyDone ? 0 : 10;
      let nextModules = prev.completedModules;

      if (totalChapters > 0 && nextChapters.length >= totalChapters && !prev.completedModules.includes(moduleId)) {
        nextModules = [...prev.completedModules, moduleId];
        xpGain += 50;
      }

      if (alreadyDone && nextModules === prev.completedModules) return prev;

      return {
        ...prev,
        xp: prev.xp + xpGain,
        completedModules: nextModules,
        completedChapters: {
          ...prev.completedChapters,
          [moduleId]: nextChapters,
        },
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

  const recordGameResult = (moduleId: string, stars: 1 | 2 | 3, mistakes: number) => {
    setState((prev) => {
      const existing = prev.gameResults[moduleId];
      const bestStars = (existing ? Math.max(existing.stars, stars) : stars) as 1 | 2 | 3;
      const bestMistakes = existing ? Math.min(existing.mistakes, mistakes) : mistakes;

      let xpGain = 0;
      let balanceGain = 0;
      if (!existing?.completed) {
        xpGain = stars === 3 ? 80 : 60;
        balanceGain = stars === 3 ? 3500 : 2500;
      } else if (stars === 3 && existing.stars < 3) {
        xpGain = 20;
        balanceGain = 1000;
      }

      return {
        ...prev,
        xp: prev.xp + xpGain,
        garageBalance: prev.garageBalance + balanceGain,
        gameResults: {
          ...prev.gameResults,
          [moduleId]: {
            completed: true,
            stars: bestStars,
            mistakes: bestMistakes,
            updatedAt: Date.now(),
          },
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

  const completeLevelBoss = (level: 1 | 2 | 3 | 4) => {
    const missionId = `level-boss-${level}`;
    setState((prev) => {
      if (prev.completedMissions.includes(missionId)) return prev;
      return {
        ...prev,
        completedMissions: [...prev.completedMissions, missionId],
        xp: prev.xp + 150,
        garageBalance: prev.garageBalance + 7500,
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
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    pendingSaveRef.current = false;
    skipNextSaveRef.current = true;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(DEFAULT_STATE);
    setSyncStatus('saving');
    fetch(API_URL, { method: 'DELETE' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setSyncStatus('saved');
      })
      .catch(() => setSyncStatus('offline'));
  };

  return (
    <ProgressContext.Provider
      value={{
        state,
        rank,
        syncStatus,
        toggleTheme,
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
