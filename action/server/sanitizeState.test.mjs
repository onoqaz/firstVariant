import { describe, expect, it } from 'vitest';
import { sanitizeState } from './sanitizeState.mjs';

describe('sanitizeState', () => {
  it('throws 400 for non-object or array input', () => {
    for (const bad of [null, undefined, 'str', 123, []]) {
      let caught;
      try {
        sanitizeState(bad);
      } catch (err) {
        caught = err;
      }
      expect(caught).toBeDefined();
      expect(caught.status).toBe(400);
    }
  });

  it('sanitizes and clamps valid fields, deduplicates IDs, normalizes enums', () => {
    const out = sanitizeState({
      theme: 'solarized',
      xp: -50,
      garageBalance: 9999999999,
      completedModules: ['01', '01', '', 42, '02'],
      completedChapters: {
        '01': Array.from({ length: 60 }, (_, i) => `ch-${i}`),
        'bad-arr': 'nope',
      },
      questionStats: {
        '01-q1': { rating: 'known', updatedAt: 1234.9 },
        '01-q2': { rating: 'invalid', updatedAt: 'bad' },
      },
      gameResults: {
        '01': { completed: 1, stars: 9, mistakes: -5, updatedAt: 5000 },
        '02': { completed: false, stars: 0, mistakes: 9999, updatedAt: 6000 },
      },
      solvedCases: {
        'case-1': { solved: 1, cleanFix: 0, spent: -100 },
      },
      checklists: {
        intake: Array.from({ length: 250 }, () => 1),
      },
    });

    expect(out.theme).toBe('dark');
    expect(out.xp).toBe(0);
    expect(out.garageBalance).toBe(100000000);
    expect(out.completedModules).toEqual(['01', '02']);
    expect(out.completedChapters['01']).toHaveLength(50);
    expect(out.completedChapters['bad-arr']).toBeUndefined();
    expect(out.questionStats['01-q1']).toEqual({ rating: 'known', updatedAt: 1234 });
    expect(out.questionStats['01-q2'].rating).toBe('unsure');
    expect(out.gameResults['01']).toEqual({
      completed: true,
      stars: 3,
      mistakes: 0,
      updatedAt: 5000,
    });
    expect(out.gameResults['02']).toEqual({
      completed: false,
      stars: 1,
      mistakes: 1000,
      updatedAt: 6000,
    });
    expect(out.solvedCases['case-1']).toEqual({ solved: true, cleanFix: false, spent: 0 });
    expect(out.checklists.intake).toHaveLength(200);
    expect(out.checklists.intake.every((v) => v === true)).toBe(true);
  });
});
