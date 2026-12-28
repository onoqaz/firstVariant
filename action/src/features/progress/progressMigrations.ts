import {
  CURRENT_SCHEMA_VERSION,
  DEFAULT_STATE,
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
  type ModuleGameResult,
  type ProgressState,
  type QuestionProgress,
  type VersionedProgressEnvelope,
} from './types';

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

function isEnvelope(parsed: unknown): parsed is VersionedProgressEnvelope {
  return (
    Boolean(parsed) &&
    typeof parsed === 'object' &&
    !Array.isArray(parsed) &&
    typeof (parsed as VersionedProgressEnvelope).schemaVersion === 'number' &&
    Boolean((parsed as VersionedProgressEnvelope).state) &&
    typeof (parsed as VersionedProgressEnvelope).state === 'object'
  );
}

/**
 * Pure migration chain for stored localStorage payloads.
 * Accepts:
 *  - versioned envelope `{ schemaVersion, state }`
 *  - unversioned v2 raw `ProgressState`
 *  - legacy v1 raw `ProgressState` (pass `sourceVersion: 1`)
 */
export function migrateStoredProgress(
  parsed: unknown,
  sourceVersion?: number
): VersionedProgressEnvelope {
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { schemaVersion: CURRENT_SCHEMA_VERSION, state: DEFAULT_STATE };
  }

  let version = sourceVersion ?? 0;
  let state: Partial<ProgressState>;

  if (isEnvelope(parsed)) {
    version = parsed.schemaVersion;
    state = parsed.state;
  } else {
    state = parsed as Partial<ProgressState>;
    if (!version) version = 2; // raw v2 format saved before schemaVersion wrapper
  }

  let normalized: ProgressState;
  if (version < 2) {
    normalized = migrateLegacyProgress(state);
  } else {
    normalized = { ...DEFAULT_STATE, ...state };
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    state: normalized,
  };
}

export function readLocalProgressState(): ProgressState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const env = migrateStoredProgress(JSON.parse(saved));
      return env.state;
    }
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const env = migrateStoredProgress(JSON.parse(legacy), 1);
      writeLocalProgressState(env.state);
      return env.state;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_STATE;
}

export function writeLocalProgressState(state: ProgressState): void {
  try {
    const envelope: VersionedProgressEnvelope = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      state,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    // ignore storage errors
  }
}

export function clearLocalProgressState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}
