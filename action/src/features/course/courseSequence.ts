import { getCourseIndexSync } from '../../shared/api/courseRepo';
import type { ProgressState } from '../../store/useProgressStore';
import type { CourseModuleIndexItem } from '../../types/course';

export type SequenceModule = Pick<CourseModuleIndexItem, 'id' | 'level' | 'shortTitle'> & {
  order?: number;
  subchapterCount?: number;
  subchapters?: { length: number };
};

function getOrderedModules(modules?: readonly SequenceModule[]): readonly SequenceModule[] {
  const source = modules ?? getCourseIndexSync();
  return [...source].sort((a, b) => {
    const ao = a.order ?? 999;
    const bo = b.order ?? 999;
    if (ao !== bo) return ao - bo;
    if (a.level !== b.level) return a.level - b.level;
    return a.id.localeCompare(b.id, undefined, { numeric: true });
  });
}

function isModuleStudied(mod: SequenceModule, state: ProgressState): boolean {
  if (state.completedModules.includes(mod.id)) return true;
  const totalCh = mod.subchapterCount ?? mod.subchapters?.length ?? 0;
  const doneCh = (state.completedChapters[mod.id] || []).length;
  return totalCh > 0 && doneCh >= totalCh;
}

export function isModuleUnlocked(
  moduleId: string,
  state: ProgressState,
  modules?: readonly SequenceModule[]
): boolean {
  const ordered = getOrderedModules(modules);
  const idx = ordered.findIndex((m) => m.id === moduleId);
  if (idx === -1) return false;
  if (idx === 0) return true;
  for (let i = 0; i < idx; i++) {
    if (!isModuleStudied(ordered[i], state)) {
      return false;
    }
  }
  return true;
}

export function isLevelUnlocked(
  level: 1 | 2 | 3 | 4,
  state: ProgressState,
  modules?: readonly SequenceModule[]
): boolean {
  const ordered = getOrderedModules(modules);
  const firstOfLevel = ordered.find((m) => m.level === level);
  if (!firstOfLevel) return false;
  return isModuleUnlocked(firstOfLevel.id, state, ordered);
}

export interface ModuleSequenceInfo {
  mod: SequenceModule;
  orderIndex: number;
  unlocked: boolean;
  studied: boolean;
  prevMod?: SequenceModule;
  nextMod?: SequenceModule;
  blockingMod?: SequenceModule;
  currentMod?: SequenceModule;
}

export function getModuleSequenceInfo(
  moduleId: string,
  state: ProgressState,
  modules?: readonly SequenceModule[]
): ModuleSequenceInfo | undefined {
  const ordered = getOrderedModules(modules);
  const orderIndex = ordered.findIndex((m) => m.id === moduleId);
  if (orderIndex === -1) return undefined;

  const mod = ordered[orderIndex];
  const studied = isModuleStudied(mod, state);
  const prevMod = orderIndex > 0 ? ordered[orderIndex - 1] : undefined;
  const nextMod = orderIndex < ordered.length - 1 ? ordered[orderIndex + 1] : undefined;

  let blockingMod: SequenceModule | undefined;
  for (let i = 0; i < orderIndex; i++) {
    if (!isModuleStudied(ordered[i], state)) {
      blockingMod = ordered[i];
      break;
    }
  }

  const currentMod = ordered.find((m) => !isModuleStudied(m, state));

  return {
    mod,
    orderIndex,
    unlocked: !blockingMod,
    studied,
    prevMod,
    nextMod,
    blockingMod,
    currentMod,
  };
}
