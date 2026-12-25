import { cleanup, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppRoutes } from './App';
import { resetCourseRepoCache } from './shared/api/courseRepo';
import { ProgressProvider } from './store/useProgressStore';
import type { BlindCase, CourseModule, CourseModuleIndexItem } from './types/course';

vi.mock('./features/car3d/CarScene3D', () => ({
  CarScene3D: () => <div data-testid="mock-car-scene-3d">3D Scene Mock</div>,
}));

const MOCK_INDEX: CourseModuleIndexItem[] = [
  {
    id: '01',
    fullTitle: 'Модуль 01. Основы электричества',
    shortTitle: 'Основы электричества',
    summary: 'Ток, напряжение и сопротивление.',
    level: 1,
    track: 'Фундамент',
    readingMinutes: 5,
    imageCount: 0,
    subchapterCount: 1,
    subchapterTitles: ['Введение'],
  },
];

const MOCK_MODULE_01: CourseModule = {
  id: '01',
  fullTitle: 'Модуль 01. Основы электричества',
  shortTitle: 'Основы электричества',
  summary: 'Ток, напряжение и сопротивление.',
  level: 1,
  track: 'Фундамент',
  readingMinutes: 5,
  images: [],
  content: '# Основы\n\nТекст модуля.',
  workOrder: {
    car: 'Lada Vesta',
    mileage: '50 000 км',
    rewardRub: 2500,
    complaint: 'Не горит лампа',
    liveData: [],
    wastedFix: 'Замена АКБ',
    rootCause: 'Окислена масса',
    decisiveMeasure: 'Падение напряжения',
  },
  connections: { prereqs: [], next: [] },
  subchapters: [
    {
      id: '01-ch-1',
      index: 1,
      title: 'Введение',
      content: '## Введение\n\nЗакон Ома.',
      readingMinutes: 2,
      riddle: { symptom: 'Симптом', question: 'Вопрос?', answer: 'Ответ.' },
      deepDives: [],
      questions: [],
    },
  ],
};

const MOCK_BLIND_CASES: BlindCase[] = [
  {
    id: 'case-1',
    number: 1,
    complaint: 'Не заводится на горячую',
    dtc: 'P0335',
    liveData: 'RPM = 0',
    measurements: ['Сопротивление ДПКВ'],
    diagnosis: 'ДПКВ',
    logic: 'Нет сигнала при прокрутке',
    rootCause: 'Обрыв датчика',
  },
];

const ROUTES = [
  '/course',
  '/course/01',
  '/quiz/01',
  '/simulators',
  '/tools',
  '/probe',
  '/garage-sim',
  '/scope',
  '/xray',
  '/mistakes',
  '/fuel-trims',
  '/hunt',
  '/workbench',
  '/car-3d',
];

describe('App routes smoke test', () => {
  beforeEach(() => {
    localStorage.clear();
    resetCourseRepoCache();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: string) => {
        if (url === '/data/course-index.json') {
          return { ok: true, json: async () => MOCK_INDEX };
        }
        if (url === '/data/modules/01.json') {
          return { ok: true, json: async () => MOCK_MODULE_01 };
        }
        if (url === '/data/blind-cases.json') {
          return { ok: true, json: async () => MOCK_BLIND_CASES };
        }
        if (url.startsWith('/data/quizzes/')) {
          return { ok: true, json: async () => ({ moduleId: '01', items: [] }) };
        }
        if (url === '/data/search-index.json') {
          return { ok: true, json: async () => [] };
        }
        return { ok: true, json: async () => ({ exists: false, state: null }) };
      })
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it.each(ROUTES)('renders route %s without crashing', async (route) => {
    const { container } = render(
      <ProgressProvider>
        <MemoryRouter initialEntries={[route]}>
          <AppRoutes />
        </MemoryRouter>
      </ProgressProvider>
    );

    await waitFor(
      () => {
        expect(container.querySelector('[aria-busy="true"]')).toBeNull();
        expect(container.textContent?.trim().length).toBeGreaterThan(0);
      },
      { timeout: 5000 }
    );
  });
});
