import { useCallback, useEffect, useState } from 'react';
import type {
  BlindCase,
  CourseModule,
  CourseModuleIndexItem,
  CourseSearchEntry,
  ModuleQuiz,
} from '../../types/course';

let courseIndexCache: CourseModuleIndexItem[] | null = null;
let courseIndexPromise: Promise<CourseModuleIndexItem[]> | null = null;

let searchIndexCache: CourseSearchEntry[] | null = null;
let searchIndexPromise: Promise<CourseSearchEntry[]> | null = null;

let blindCasesCache: BlindCase[] | null = null;
let blindCasesPromise: Promise<BlindCase[]> | null = null;

const moduleCache = new Map<string, CourseModule>();
const modulePromises = new Map<string, Promise<CourseModule>>();

const quizCache = new Map<string, ModuleQuiz>();
const quizPromises = new Map<string, Promise<ModuleQuiz>>();

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Ошибка загрузки ${url}: HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export function getCourseIndexSync(): CourseModuleIndexItem[] {
  return courseIndexCache ?? [];
}

export function seedCourseIndexCache(items: CourseModuleIndexItem[]): void {
  courseIndexCache = items;
  courseIndexPromise = null;
}

export function resetCourseRepoCache(): void {
  courseIndexCache = null;
  courseIndexPromise = null;
  searchIndexCache = null;
  searchIndexPromise = null;
  blindCasesCache = null;
  blindCasesPromise = null;
  moduleCache.clear();
  modulePromises.clear();
  quizCache.clear();
  quizPromises.clear();
}

export function getCourseIndex(): Promise<CourseModuleIndexItem[]> {
  if (courseIndexCache) return Promise.resolve(courseIndexCache);
  if (courseIndexPromise) return courseIndexPromise;

  const p = fetchJson<CourseModuleIndexItem[]>('/data/course-index.json')
    .then((data) => {
      courseIndexCache = data;
      return data;
    })
    .finally(() => {
      courseIndexPromise = null;
    });

  courseIndexPromise = p;
  return p;
}

export function getSearchIndex(): Promise<CourseSearchEntry[]> {
  if (searchIndexCache) return Promise.resolve(searchIndexCache);
  if (searchIndexPromise) return searchIndexPromise;

  const p = fetchJson<CourseSearchEntry[]>('/data/search-index.json')
    .then((data) => {
      searchIndexCache = data;
      return data;
    })
    .finally(() => {
      searchIndexPromise = null;
    });

  searchIndexPromise = p;
  return p;
}

export function getModule(id: string): Promise<CourseModule> {
  const cached = moduleCache.get(id);
  if (cached) return Promise.resolve(cached);

  const pending = modulePromises.get(id);
  if (pending) return pending;

  const p = fetchJson<CourseModule>(`/data/modules/${encodeURIComponent(id)}.json`)
    .then((data) => {
      moduleCache.set(id, data);
      return data;
    })
    .finally(() => {
      modulePromises.delete(id);
    });

  modulePromises.set(id, p);
  return p;
}

export function getQuiz(id: string): Promise<ModuleQuiz> {
  const cached = quizCache.get(id);
  if (cached) return Promise.resolve(cached);

  const pending = quizPromises.get(id);
  if (pending) return pending;

  const p = fetchJson<ModuleQuiz>(`/data/quizzes/${encodeURIComponent(id)}.json`)
    .then((data) => {
      quizCache.set(id, data);
      return data;
    })
    .finally(() => {
      quizPromises.delete(id);
    });

  quizPromises.set(id, p);
  return p;
}

export function getBlindCases(): Promise<BlindCase[]> {
  if (blindCasesCache) return Promise.resolve(blindCasesCache);
  if (blindCasesPromise) return blindCasesPromise;

  const p = fetchJson<BlindCase[]>('/data/blind-cases.json')
    .then((data) => {
      blindCasesCache = data;
      return data;
    })
    .finally(() => {
      blindCasesPromise = null;
    });

  blindCasesPromise = p;
  return p;
}

export function useCourseIndex() {
  const [data, setData] = useState<CourseModuleIndexItem[]>(() => courseIndexCache ?? []);
  const [loading, setLoading] = useState<boolean>(!courseIndexCache);
  const [error, setError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const reload = useCallback(() => {
    courseIndexCache = null;
    courseIndexPromise = null;
    setLoading(true);
    setError(null);
    setReloadTick((t) => t + 1);
  }, []);

  useEffect(() => {
    if (courseIndexCache) {
      setData(courseIndexCache);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    getCourseIndex()
      .then((items) => {
        if (!cancelled) {
          setData(items);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Не удалось загрузить индекс курса');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  return { data, loading, error, reload };
}

export function useModule(id: string | undefined) {
  const [data, setData] = useState<CourseModule | null>(() =>
    id ? (moduleCache.get(id) ?? null) : null
  );
  const [loading, setLoading] = useState<boolean>(() =>
    Boolean(id && !moduleCache.has(id))
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }

    const cached = moduleCache.get(id);
    if (cached) {
      setData(cached);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setData(null);
    setLoading(true);
    setError(null);

    getModule(id)
      .then((mod) => {
        if (!cancelled) {
          setData(mod);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Не удалось загрузить модуль');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  return { data, loading, error };
}

export function useBlindCases() {
  const [data, setData] = useState<BlindCase[]>(() => blindCasesCache ?? []);
  const [loading, setLoading] = useState<boolean>(!blindCasesCache);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (blindCasesCache) {
      setData(blindCasesCache);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    getBlindCases()
      .then((cases) => {
        if (!cancelled) {
          setData(cases);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Не удалось загрузить кейсы');
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return { data, loading, error };
}
