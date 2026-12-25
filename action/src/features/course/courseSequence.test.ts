import { describe, expect, it } from 'vitest';
import { DEFAULT_STATE } from '../../store/useProgressStore';
import { getModuleSequenceInfo, isLevelUnlocked, isModuleUnlocked } from './courseSequence';

describe('courseSequence', () => {
  it('unlocks module 01 initially and locks module 02 behind 01', () => {
    expect(isModuleUnlocked('01', DEFAULT_STATE)).toBe(true);
    expect(isModuleUnlocked('02', DEFAULT_STATE)).toBe(false);

    const info02 = getModuleSequenceInfo('02', DEFAULT_STATE);
    expect(info02?.unlocked).toBe(false);
    expect(info02?.blockingMod?.id).toBe('01');
  });

  it('unlocks module 02 when 01 is marked complete', () => {
    const state = { ...DEFAULT_STATE, completedModules: ['01'] };
    expect(isModuleUnlocked('02', state)).toBe(true);

    const info02 = getModuleSequenceInfo('02', state);
    expect(info02?.prevMod?.id).toBe('01');
    expect(info02?.unlocked).toBe(true);
  });

  it('unlocks level 2 only after all 10 level 1 modules are studied', () => {
    expect(isLevelUnlocked(1, DEFAULT_STATE)).toBe(true);
    expect(isLevelUnlocked(2, DEFAULT_STATE)).toBe(false);

    const nineDone = {
      ...DEFAULT_STATE,
      completedModules: ['01', '02', '03', '04', '05', '06', '07', '08', '09'],
    };
    expect(isLevelUnlocked(2, nineDone)).toBe(false);

    const tenDone = {
      ...DEFAULT_STATE,
      completedModules: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'],
    };
    expect(isLevelUnlocked(2, tenDone)).toBe(true);
  });
});
