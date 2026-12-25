import courseData from '../../data/courseData.json';
import type { ProgressState } from '../../store/useProgressStore';
import type { CourseModule } from '../../types/course';

const allModules = courseData as CourseModule[];

// Единый порядок прохождения курса: Уровень 1 → Уровень 2 → Уровень 3 → Уровень 4
const ORDERED_COURSE_MODULES: CourseModule[] = [
  ...allModules.filter((m) => m.level === 1),
  ...allModules.filter((m) => m.level === 2),
  ...allModules.filter((m) => m.level === 3),
  ...allModules.filter((m) => m.level === 4),
];

function isModuleStudied(mod: CourseModule, state: ProgressState): boolean {
  if (state.completedModules.includes(mod.id)) return true;
  const totalCh = mod.subchapters?.length ?? 0;
  const doneCh = (state.completedChapters[mod.id] || []).length;
  return totalCh > 0 && doneCh >= totalCh;
}

export function isModuleUnlocked(moduleId: string, state: ProgressState): boolean {
  const idx = ORDERED_COURSE_MODULES.findIndex((m) => m.id === moduleId);
  if (idx === -1) return false;
  if (idx === 0) return true;
  for (let i = 0; i < idx; i++) {
    if (!isModuleStudied(ORDERED_COURSE_MODULES[i], state)) {
      return false;
    }
  }
  return true;
}

export function isLevelUnlocked(level: 1 | 2 | 3 | 4, state: ProgressState): boolean {
  const firstOfLevel = ORDERED_COURSE_MODULES.find((m) => m.level === level);
  if (!firstOfLevel) return false;
  return isModuleUnlocked(firstOfLevel.id, state);
}

export interface ModuleSequenceInfo {
  mod: CourseModule;
  orderIndex: number;
  unlocked: boolean;
  studied: boolean;
  prevMod?: CourseModule;
  nextMod?: CourseModule;
  blockingMod?: CourseModule;
  currentMod?: CourseModule;
}

export function getModuleSequenceInfo(
  moduleId: string,
  state: ProgressState
): ModuleSequenceInfo | undefined {
  const orderIndex = ORDERED_COURSE_MODULES.findIndex((m) => m.id === moduleId);
  if (orderIndex === -1) return undefined;

  const mod = ORDERED_COURSE_MODULES[orderIndex];
  const studied = isModuleStudied(mod, state);
  const prevMod = orderIndex > 0 ? ORDERED_COURSE_MODULES[orderIndex - 1] : undefined;
  const nextMod =
    orderIndex < ORDERED_COURSE_MODULES.length - 1
      ? ORDERED_COURSE_MODULES[orderIndex + 1]
      : undefined;

  let blockingMod: CourseModule | undefined;
  for (let i = 0; i < orderIndex; i++) {
    if (!isModuleStudied(ORDERED_COURSE_MODULES[i], state)) {
      blockingMod = ORDERED_COURSE_MODULES[i];
      break;
    }
  }

  const currentMod = ORDERED_COURSE_MODULES.find((m) => !isModuleStudied(m, state));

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
