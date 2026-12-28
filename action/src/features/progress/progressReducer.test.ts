import { beforeEach, describe, expect, it } from 'vitest';
import {
  migrateStoredProgress,
  readLocalProgressState,
  writeLocalProgressState,
} from './progressMigrations';
import { hasMeaningfulProgress, progressReducer } from './progressReducer';
import { getRankForXp } from './rewards';
import {
  CURRENT_SCHEMA_VERSION,
  DEFAULT_STATE,
  LEGACY_STORAGE_KEY,
  STORAGE_KEY,
} from './types';

describe('progressReducer', () => {
  it('handles subchapter completion and module bonus idempotently', () => {
    let s = progressReducer(DEFAULT_STATE, {
      type: 'COMPLETE_SUBCHAPTER',
      moduleId: '01',
      chapterId: '01-ch-1',
      totalChapters: 2,
    });
    expect(s.xp).toBe(10);
    expect(s.completedModules).toEqual([]);

    const same = progressReducer(s, {
      type: 'COMPLETE_SUBCHAPTER',
      moduleId: '01',
      chapterId: '01-ch-1',
      totalChapters: 2,
    });
    expect(same).toBe(s);

    s = progressReducer(s, {
      type: 'COMPLETE_SUBCHAPTER',
      moduleId: '01',
      chapterId: '01-ch-2',
      totalChapters: 2,
    });
    expect(s.xp).toBe(70);
    expect(s.completedModules).toEqual(['01']);
  });

  it('handles garage case results with clean and standard payouts', () => {
    let s = progressReducer(DEFAULT_STATE, {
      type: 'RECORD_CASE_RESULT',
      caseId: 'case-1',
      result: { solved: true, cleanFix: true, spent: 500 },
      rewardXp: 100,
    });
    expect(s.xp).toBe(100);
    expect(s.garageBalance).toBe(53500);

    // Re-solving gives no duplicate XP and clamps balance at >= 0
    s = progressReducer(s, {
      type: 'RECORD_CASE_RESULT',
      caseId: 'case-1',
      result: { solved: true, cleanFix: false, spent: 999999 },
      rewardXp: 100,
    });
    expect(s.xp).toBe(100);
    expect(s.garageBalance).toBe(0);
  });

  it('toggles labs and missions and manages checklists', () => {
    let s = progressReducer(DEFAULT_STATE, { type: 'TOGGLE_LAB_COMPLETE', labId: 'lab-1' });
    expect(s.xp).toBe(30);
    expect(s.completedLabs).toEqual(['lab-1']);

    s = progressReducer(s, { type: 'TOGGLE_LAB_COMPLETE', labId: 'lab-1' });
    expect(s.xp).toBe(0);
    expect(s.completedLabs).toEqual([]);

    s = progressReducer(s, { type: 'COMPLETE_MISSION', missionId: 'm1' });
    s = progressReducer(s, { type: 'COMPLETE_MISSION', missionId: 'm1', rewardXp: 99 });
    expect(s.xp).toBe(40);
    expect(s.completedMissions).toEqual(['m1']);

    s = progressReducer(s, { type: 'TOGGLE_CHECKLIST_ITEM', listId: 'winter', index: 2, total: 3 });
    expect(s.checklists.winter).toEqual([false, false, true]);

    s = progressReducer(s, { type: 'RESET_CHECKLIST', listId: 'winter', total: 3 });
    expect(s.checklists.winter).toEqual([false, false, false]);
  });

  it('detects meaningful progress accurately', () => {
    expect(hasMeaningfulProgress(DEFAULT_STATE)).toBe(false);
    expect(
      hasMeaningfulProgress({ ...DEFAULT_STATE, checklists: { winter: [false, false] } })
    ).toBe(false);
    expect(
      hasMeaningfulProgress({ ...DEFAULT_STATE, checklists: { winter: [false, true] } })
    ).toBe(true);
    expect(hasMeaningfulProgress({ ...DEFAULT_STATE, xp: 10 })).toBe(true);
  });

  it('resolves ranks across thresholds', () => {
    expect(getRankForXp(0).title).toBe('Стажёр');
    expect(getRankForXp(250).title).toBe('Ученик автоэлектрика');
    expect(getRankForXp(800).title).toBe('Базовый диагност');
    expect(getRankForXp(1800).title).toBe('Диагност-схемотехник');
    expect(getRankForXp(3500).title).toBe('Мастер-эксперт');
    expect(getRankForXp(99999).nextXp).toBeNull();
  });
});

describe('progressMigrations', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('wraps raw v2 payload into current schemaVersion envelope', () => {
    const env = migrateStoredProgress({ xp: 120, completedModules: ['01'] });
    expect(env.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(env.state.xp).toBe(120);
    expect(env.state.garageBalance).toBe(DEFAULT_STATE.garageBalance);
  });

  it('upgrades legacy v1 payload to current schemaVersion', () => {
    localStorage.setItem(
      LEGACY_STORAGE_KEY,
      JSON.stringify({
        xp: 50,
        completedModules: ['21'],
        completedChapters: { '21': ['21-ch-1'] },
      })
    );

    const loaded = readLocalProgressState();
    expect(loaded.completedModules).toEqual(['02']);
    expect(loaded.completedChapters['02']).toEqual(['02-ch-1']);

    const savedRaw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    expect(savedRaw.schemaVersion).toBe(CURRENT_SCHEMA_VERSION);
    expect(savedRaw.state.completedModules).toEqual(['02']);
  });

  it('round-trips versioned envelope through localStorage', () => {
    const next = { ...DEFAULT_STATE, xp: 450, completedLabs: ['lab-2'] };
    writeLocalProgressState(next);
    const loaded = readLocalProgressState();
    expect(loaded.xp).toBe(450);
    expect(loaded.completedLabs).toEqual(['lab-2']);
  });
});
