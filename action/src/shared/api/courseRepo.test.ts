import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getBlindCases,
  getCourseIndex,
  getModule,
  getQuiz,
  resetCourseRepoCache,
} from './courseRepo';

describe('courseRepo', () => {
  beforeEach(() => {
    resetCourseRepoCache();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('caches and deduplicates concurrent getCourseIndex requests', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => [{ id: '01', shortTitle: 'Основы', level: 1 }],
    });
    vi.stubGlobal('fetch', fetchMock);

    const [a, b] = await Promise.all([getCourseIndex(), getCourseIndex()]);
    const c = await getCourseIndex();

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith('/data/course-index.json');
    expect(a).toEqual(b);
    expect(c).toEqual(a);
  });

  it('fetches and caches module, quiz, and blind cases separately', async () => {
    const fetchMock = vi.fn().mockImplementation(async (url: string) => ({
      ok: true,
      json: async () => {
        if (url === '/data/modules/01.json') return { id: '01', shortTitle: 'Основы' };
        if (url === '/data/quizzes/01.json') return { moduleId: '01', items: [] };
        if (url === '/data/blind-cases.json') return [{ id: 'case-1', number: 1 }];
        return {};
      },
    }));
    vi.stubGlobal('fetch', fetchMock);

    const m1 = await getModule('01');
    const m2 = await getModule('01');
    const q1 = await getQuiz('01');
    const q2 = await getQuiz('01');
    const bc1 = await getBlindCases();
    const bc2 = await getBlindCases();

    expect(m1).toEqual(m2);
    expect(q1).toEqual(q2);
    expect(bc1).toEqual(bc2);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('throws descriptive error on HTTP failure and does not cache failure', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 404 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ id: '01', shortTitle: 'Recovered' }),
      });
    vi.stubGlobal('fetch', fetchMock);

    await expect(getModule('01')).rejects.toThrow(/HTTP 404/);
    const recovered = await getModule('01');
    expect(recovered.shortTitle).toBe('Recovered');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
