import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_STATE,
  migrateLegacyProgress,
  ProgressProvider,
  useProgress,
} from './useProgressStore';

const wrapper = ({ children }: { children: ReactNode }) => (
  <ProgressProvider>{children}</ProgressProvider>
);

describe('useProgressStore', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ exists: false, state: null }),
      })
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('migrates legacy v1 module IDs to v2 layout', () => {
    const migrated = migrateLegacyProgress({
      xp: 320,
      completedModules: ['21', '17b', '38', '20', '21'],
      completedChapters: {
        '21': ['21-ch-1', '21-ch-2'],
        '17b': ['17b-ch-1'],
      },
      questionStats: {
        '17b-q5': { rating: 'known', updatedAt: 1000 },
        '38-q12': { rating: 'wrong', updatedAt: 2000 },
      },
      gameResults: {
        '20': { completed: true, stars: 3, mistakes: 0, updatedAt: 3000 },
      },
    });

    expect(migrated.xp).toBe(320);
    expect(migrated.completedModules).toEqual(['02', '36', '24', '27']);
    expect(migrated.completedChapters['02']).toEqual(['02-ch-1', '02-ch-2']);
    expect(migrated.completedChapters['36']).toEqual(['36-ch-1']);
    expect(migrated.questionStats['36-q5']).toEqual({ rating: 'known', updatedAt: 1000 });
    expect(migrated.questionStats['24-q12']).toEqual({ rating: 'wrong', updatedAt: 2000 });
    expect(migrated.gameResults['27']).toEqual({
      completed: true,
      stars: 3,
      mistakes: 0,
      updatedAt: 3000,
    });
    expect(migrated.garageBalance).toBe(DEFAULT_STATE.garageBalance);
  });

  it('awards XP and completes module on final subchapter (idempotently)', async () => {
    const { result } = renderHook(() => useProgress(), { wrapper });
    await waitFor(() => expect(result.current.syncStatus).not.toBe('loading'));

    act(() => {
      result.current.completeSubchapter('01', '01-ch-1', 2);
    });
    expect(result.current.state.xp).toBe(10);
    expect(result.current.state.completedModules).toEqual([]);

    // Repeat same chapter -> no extra XP
    act(() => {
      result.current.completeSubchapter('01', '01-ch-1', 2);
    });
    expect(result.current.state.xp).toBe(10);

    // Final chapter -> +10 chapter + 50 module bonus
    act(() => {
      result.current.completeSubchapter('01', '01-ch-2', 2);
    });
    expect(result.current.state.xp).toBe(70);
    expect(result.current.state.completedModules).toEqual(['01']);
  });

  it('awards question rating XP only once per question', async () => {
    const { result } = renderHook(() => useProgress(), { wrapper });
    await waitFor(() => expect(result.current.syncStatus).not.toBe('loading'));

    act(() => {
      result.current.rateQuestion('01-q1', 'known');
      result.current.rateQuestion('01-q2', 'unsure');
      result.current.rateQuestion('01-q3', 'wrong');
    });
    expect(result.current.state.xp).toBe(18);

    act(() => {
      result.current.rateQuestion('01-q1', 'wrong');
      result.current.rateQuestion('01-q2', 'known');
    });
    expect(result.current.state.xp).toBe(18);
  });

  it('tracks game rewards, upgrades 2->3 stars, and updates rank', async () => {
    const { result } = renderHook(() => useProgress(), { wrapper });
    await waitFor(() => expect(result.current.syncStatus).not.toBe('loading'));

    act(() => {
      result.current.recordGameResult('01', 2, 1);
    });
    expect(result.current.state.xp).toBe(60);
    expect(result.current.state.garageBalance).toBe(52500);
    expect(result.current.state.gameResults['01'].stars).toBe(2);

    // Upgrading 2 -> 3 stars grants +20 XP / +1000 RUB and keeps best stats
    act(() => {
      result.current.recordGameResult('01', 3, 0);
    });
    expect(result.current.state.xp).toBe(80);
    expect(result.current.state.garageBalance).toBe(53500);
    expect(result.current.state.gameResults['01'].stars).toBe(3);
    expect(result.current.state.gameResults['01'].mistakes).toBe(0);

    // Boss rewards once and pushes XP above 250 threshold (rank 2)
    act(() => {
      result.current.completeLevelBoss(1);
      result.current.completeLevelBoss(1);
      result.current.completeLevelBoss(2);
    });
    expect(result.current.state.xp).toBe(380);
    expect(result.current.state.garageBalance).toBe(68500);
    expect(result.current.rank.title).toBe('Ученик автоэлектрика');
  });

  it('toggles theme without calling PUT /api/progress', async () => {
    const fetchMock = vi.mocked(fetch);
    const { result } = renderHook(() => useProgress(), { wrapper });
    await waitFor(() => expect(result.current.syncStatus).not.toBe('loading'));

    const initialTheme = result.current.state.theme;
    const callsBefore = fetchMock.mock.calls.filter(
      ([, init]) => (init as RequestInit | undefined)?.method === 'PUT'
    ).length;

    act(() => {
      result.current.toggleTheme();
    });
    expect(result.current.state.theme).toBe(initialTheme === 'dark' ? 'light' : 'dark');

    await new Promise((resolve) => setTimeout(resolve, 400));
    const callsAfter = fetchMock.mock.calls.filter(
      ([, init]) => (init as RequestInit | undefined)?.method === 'PUT'
    ).length;
    expect(callsAfter).toBe(callsBefore);
  });
});
