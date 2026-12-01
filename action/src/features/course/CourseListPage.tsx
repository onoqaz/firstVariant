import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  CheckSquare,
  Clock,
  Image as ImageIcon,
  Layers,
  Search,
  X,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import courseData from '../../data/courseData.json';
import quizzesData from '../../data/quizzes.json';
import type { CourseModule, ModuleQuiz } from '../../types/course';

const modules = courseData as CourseModule[];
const quizzes = quizzesData as ModuleQuiz[];

type LevelFilter = 'all' | 1 | 2 | 3;

export const CourseListPage: React.FC = () => {
  const { state } = useProgress();
  const [levelFilter, setLevelFilter] = useState<LevelFilter>('all');
  const [trackFilter, setTrackFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');

  const tracks = useMemo(() => {
    const set = new Set<string>();
    for (const m of modules) {
      if (levelFilter === 'all' || m.level === levelFilter) {
        set.add(m.track);
      }
    }
    return Array.from(set);
  }, [levelFilter]);

  const quizByModule = useMemo(() => {
    const map = new Map<string, ModuleQuiz>();
    for (const q of quizzes) {
      map.set(q.moduleId, q);
    }
    return map;
  }, []);

  const filteredModules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return modules.filter((m) => {
      if (levelFilter !== 'all' && m.level !== levelFilter) return false;
      if (trackFilter !== 'all' && m.track !== trackFilter) return false;
      if (!q) return true;
      return (
        m.id.toLowerCase().includes(q) ||
        m.shortTitle.toLowerCase().includes(q) ||
        m.fullTitle.toLowerCase().includes(q) ||
        m.summary.toLowerCase().includes(q) ||
        m.track.toLowerCase().includes(q)
      );
    });
  }, [levelFilter, trackFilter, search]);

  const handleLevelChange = (next: LevelFilter) => {
    setLevelFilter(next);
    setTrackFilter('all');
  };

  return (
    <div className="space-y-6">
      {/* Заголовок */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400">
              <Layers className="w-4 h-4" />
              Учебник автоэлектрика
            </div>
            <h1 className="text-2xl font-extrabold mt-1">
              Все {modules.length} модулей курса
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Изучено модулей: {state.completedModules.length} из {modules.length}. В каждом модуле — теория, SVG-схемы и тест на 20 вопросов.
            </p>
          </div>
          <Link
            to="/quizzes"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
          >
            <CheckSquare className="w-4 h-4 text-emerald-500" />
            <span>Перейти ко всем тестам</span>
          </Link>
        </div>

        {/* Фильтры */}
        <div className="mt-5 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
            {/* Уровень */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleLevelChange('all')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  levelFilter === 'all'
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Все ({modules.length})
              </button>
              <button
                type="button"
                onClick={() => handleLevelChange(1)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  levelFilter === 1
                    ? 'bg-sky-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Уровень 1: Ядро ({modules.filter((m) => m.level === 1).length})
              </button>
              <button
                type="button"
                onClick={() => handleLevelChange(2)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  levelFilter === 2
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Уровень 2: Специализации ({modules.filter((m) => m.level === 2).length})
              </button>
              <button
                type="button"
                onClick={() => handleLevelChange(3)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                  levelFilter === 3
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                Уровень 3: Диагност ({modules.filter((m) => m.level === 3).length})
              </button>
            </div>

            {/* Поиск */}
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Поиск модуля по теме или номеру..."
                className="w-full pl-9 pr-8 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label="Очистить поиск"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Треки */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 mr-1">
              Трек:
            </span>
            <button
              type="button"
              onClick={() => setTrackFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                trackFilter === 'all'
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              Все треки
            </button>
            {tracks.map((track) => (
              <button
                key={track}
                type="button"
                onClick={() => setTrackFilter(track)}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  trackFilter === track
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800/80 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {track}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Сетка модулей */}
      {filteredModules.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
          <div className="text-lg font-bold">Модули не найдены</div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Попробуйте сбросить фильтры или изменить поисковый запрос.
          </p>
          <button
            type="button"
            onClick={() => {
              setLevelFilter('all');
              setTrackFilter('all');
              setSearch('');
            }}
            className="px-4 py-2 rounded-xl text-sm font-bold bg-sky-600 text-white hover:bg-sky-500"
          >
            Сбросить фильтры
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredModules.map((mod) => {
            const isCompleted = state.completedModules.includes(mod.id);
            const quiz = quizByModule.get(mod.id);
            const totalQ = quiz?.items.length ?? 20;
            const knownQ = quiz
              ? quiz.items.filter(
                  (item) => state.questionStats[item.id]?.rating === 'known'
                ).length
              : 0;
            const quizPct = totalQ > 0 ? Math.round((knownQ / totalQ) * 100) : 0;

            return (
              <article
                key={mod.id}
                className={`bg-white dark:bg-slate-900 border rounded-2xl p-5 flex flex-col justify-between transition-colors ${
                  isCompleted
                    ? 'border-emerald-500/40'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                          isCompleted
                            ? 'bg-emerald-500 text-white'
                            : 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                        }`}
                      >
                        Модуль {mod.id}
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {mod.track}
                      </span>
                    </div>
                    {isCompleted && (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-500 shrink-0">
                        <CheckCircle2 className="w-4 h-4" />
                        Изучен
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 text-lg font-extrabold leading-snug">
                    {mod.shortTitle}
                  </h2>

                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                    {mod.summary || mod.fullTitle}
                  </p>
                </div>

                <div className="mt-4 pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {mod.readingMinutes} мин
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ImageIcon className="w-3.5 h-3.5" />
                      {mod.images.length} SVG-схем
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Тест: {knownQ}/{totalQ}
                    </span>
                  </div>

                  <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 transition-all duration-300"
                      style={{ width: `${quizPct}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <Link
                      to={`/course/${mod.id}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Читать</span>
                    </Link>
                    <Link
                      to={`/quiz/${mod.id}`}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <CheckSquare className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Тест</span>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
