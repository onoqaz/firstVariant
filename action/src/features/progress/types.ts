export type QuestionRating = 'known' | 'unsure' | 'wrong';
export type SyncStatus = 'loading' | 'saved' | 'saving' | 'offline';
export type ThemeMode = 'dark' | 'light';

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
  theme: ThemeMode;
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

export interface RankInfo {
  title: string;
  minXp: number;
  nextXp: number | null;
}

export interface VersionedProgressEnvelope {
  schemaVersion: number;
  state: ProgressState;
}

export const CURRENT_SCHEMA_VERSION = 2;
export const STORAGE_KEY = 'autoelectric-lab-progress-v2';
export const LEGACY_STORAGE_KEY = 'autoelectric-lab-progress-v1';
export const THEME_STORAGE_KEY = 'autoelectric-lab-theme';
export const API_URL = '/api/progress';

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
