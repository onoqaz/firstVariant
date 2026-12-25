import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookMarked,
  Database,
  Download,
  Lock,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Search,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { getNavGroups } from '../app/routes';
import { useProgress } from '../store/useProgressStore';
import { GlossaryModal } from '../features/course/GlossaryModal';
import { getModuleSequenceInfo } from '../features/course/courseSequence';
import { getSearchIndex, useCourseIndex } from '../shared/api/courseRepo';
import type { CourseSearchEntry } from '../types/course';
import { PageSkeleton } from './PageSkeleton';

const SIDEBAR_STORAGE_KEY = 'autoelectric-lab-sidebar-collapsed';

export const Layout: React.FC = () => {
  const { state, rank, syncStatus, toggleTheme, resetAllProgress } = useProgress();
  const {
    data: modules,
    loading: indexLoading,
    error: indexError,
    reload: reloadIndex,
  } = useCourseIndex();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchEntries, setSearchEntries] = useState<CourseSearchEntry[] | null>(null);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fromModuleRaw = searchParams.get('fromModule');
  const fromModule =
    fromModuleRaw && modules.some((m) => m.id === fromModuleRaw) ? fromModuleRaw : null;

  const navGroups = useMemo(() => getNavGroups(modules.length), [modules.length]);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, sidebarCollapsed ? '1' : '0');
    } catch {
      // игнорируем ошибки хранилища
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    if (query.trim().length < 2 || searchEntries !== null) return;
    let cancelled = false;
    getSearchIndex()
      .then((entries) => {
        if (!cancelled) setSearchEntries(entries);
      })
      .catch(() => {
        // Fallback to index metadata search if full-text index fails
      });
    return () => {
      cancelled = true;
    };
  }, [query, searchEntries]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    const textById = searchEntries
      ? new Map(searchEntries.map((entry) => [entry.id, entry.text]))
      : null;
    return modules
      .filter(
        (m) =>
          m.shortTitle.toLowerCase().includes(q) ||
          m.fullTitle.toLowerCase().includes(q) ||
          m.summary.toLowerCase().includes(q) ||
          m.track.toLowerCase().includes(q) ||
          m.subchapterTitles.some((t) => t.toLowerCase().includes(q)) ||
          Boolean(m.workOrderSummary?.car.toLowerCase().includes(q)) ||
          Boolean(textById?.get(m.id)?.includes(q))
      )
      .slice(0, 6);
  }, [modules, query, searchEntries]);

  const xpProgress = rank.nextXp
    ? Math.min(100, Math.round(((state.xp - rank.minXp) / (rank.nextXp - rank.minXp)) * 100))
    : 100;

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100">
      {/* Затемнение фона на мобильных */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Левая колонка-меню */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 transform bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${
          sidebarCollapsed ? 'lg:fixed lg:-translate-x-full' : 'lg:static lg:translate-x-0'
        }`}
      >
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-500 shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-extrabold text-sm tracking-tight truncate">АвтоЭлектрик Lab</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {modules.length} модулей · Пошаговый курс
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            className="hidden lg:inline-flex p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0"
            title="Свернуть меню"
            aria-label="Свернуть меню"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 shrink-0"
            aria-label="Закрыть меню"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Карточка ранга */}
        <div className="p-3.5 mx-3 mt-3 rounded-xl bg-slate-50 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-amber-500">{rank.title}</span>
            <span className="text-slate-500 dark:text-slate-400">{state.xp} XP</span>
          </div>
          <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 to-sky-500 transition-all duration-300"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[12px] text-slate-500 dark:text-slate-400">
            <span>Модули: {state.completedModules.length}/{modules.length}</span>
            <span>Бюджет: {state.garageBalance.toLocaleString('ru-RU')} ₽</span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px]">
            <span
              className={`inline-flex items-center gap-1 font-semibold ${
                syncStatus === 'saved'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : syncStatus === 'saving'
                    ? 'text-amber-600 dark:text-amber-400'
                    : syncStatus === 'loading'
                      ? 'text-sky-600 dark:text-sky-400'
                      : 'text-slate-500 dark:text-slate-400'
              }`}
              title="Статус синхронизации с базой SQLite3"
            >
              <Database className="w-3 h-3 shrink-0" />
              {syncStatus === 'saved' && 'SQLite · Сохранено'}
              {syncStatus === 'saving' && 'SQLite · Сохранение...'}
              {syncStatus === 'loading' && 'SQLite · Загрузка...'}
              {syncStatus === 'offline' && 'Офлайн (локально)'}
            </span>
            <div className="flex items-center gap-1">
              <a
                href="/api/progress/export"
                download="autoelectric-progress.json"
                className="p-1 rounded-md hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400"
                title="Скачать бэкап прогресса (JSON)"
                aria-label="Скачать бэкап прогресса"
              >
                <Download className="w-3 h-3" />
              </a>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Сбросить весь сохранённый прогресс в базе SQLite3?')) {
                    resetAllProgress();
                  }
                }}
                className="p-1 rounded-md hover:bg-rose-500/15 text-slate-500 hover:text-rose-500 dark:text-slate-400"
                title="Сбросить прогресс"
                aria-label="Сбросить прогресс"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Поиск по курсу */}
        <div className="px-3 mt-3 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-6 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="course-sidebar-search"
            name="courseSearch"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по курсу..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-sky-500"
          />
          {searchResults.length > 0 && (
            <div className="absolute left-3 right-3 mt-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl overflow-y-auto max-h-72 z-50">
              {searchResults.map((m) => {
                const seq = getModuleSequenceInfo(m.id, state, modules);
                const unlocked = Boolean(seq?.unlocked);
                return unlocked ? (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      navigate(`/course/${m.id}`);
                      setQuery('');
                      setSidebarOpen(false);
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
                  >
                    <div className="text-sm font-semibold">
                      Модуль {m.id}. {m.shortTitle}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {m.track} · {m.imageCount} схем
                    </div>
                  </button>
                ) : (
                  <div
                    key={m.id}
                    className="w-full text-left px-3.5 py-2.5 bg-slate-50/70 dark:bg-slate-900/50 border-b last:border-b-0 border-slate-100 dark:border-slate-800 text-slate-400 cursor-not-allowed"
                  >
                    <div className="text-sm font-semibold flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Модуль {m.id}. {m.shortTitle}
                      </span>
                    </div>
                    <div className="text-xs truncate">
                      Закрыт · изучите М{seq?.blockingMod?.id}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Навигация */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
          {navGroups.map((group) => (
            <div key={group.title}>
              <div className="px-2.5 mb-1.5 text-[12px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between px-2.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                          isActive
                            ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30'
                            : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                    </NavLink>
                  );
                })}
                {group.title === 'Обучение' && (
                  <button
                    type="button"
                    onClick={() => {
                      setGlossaryOpen(true);
                      setSidebarOpen(false);
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors text-left"
                  >
                    <BookMarked className="w-4 h-4 shrink-0 text-sky-500" />
                    <span className="truncate">Словарь</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </nav>

        {/* Переключатель темы */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors"
          >
            {state.theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Светлая тема (Учебник)</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-sky-500" />
                <span>Тёмная тема (Гараж)</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Основная область */}
      <div className="flex-1 flex flex-col min-w-0">
        <header
          className={`sticky top-0 z-30 h-14 px-4 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0b1120]/90 backdrop-blur flex items-center gap-3 ${
            !sidebarCollapsed && !fromModule ? 'lg:hidden' : ''
          }`}
        >
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
            aria-label="Открыть меню"
          >
            <Menu className="w-5 h-5" />
          </button>

          {sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors shrink-0"
              title="Развернуть меню"
              aria-label="Развернуть меню"
            >
              <PanelLeftOpen className="w-4 h-4" />
              <span>Меню</span>
            </button>
          )}

          {fromModule && (
            <Link
              to={`/course/${fromModule}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30 hover:bg-sky-500/25 shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>К модулю {fromModule}</span>
            </Link>
          )}
        </header>

        <GlossaryModal open={glossaryOpen} onClose={() => setGlossaryOpen(false)} />

        <main
          className={`flex-1 p-4 md:p-6 lg:p-8 w-full mx-auto transition-all duration-200 ${
            sidebarCollapsed ? 'max-w-[1440px]' : 'max-w-6xl'
          }`}
        >
          {indexLoading && modules.length === 0 ? (
            <PageSkeleton />
          ) : indexError && modules.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-rose-500/40 rounded-2xl p-8 text-center space-y-4">
              <h1 className="text-xl font-extrabold">Не удалось загрузить индекс курса</h1>
              <p className="text-sm text-slate-600 dark:text-slate-400">{indexError}</p>
              <button
                type="button"
                onClick={reloadIndex}
                className="px-4 py-2 rounded-xl text-sm font-bold bg-sky-600 text-white hover:bg-sky-500"
              >
                Повторить
              </button>
            </div>
          ) : (
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          )}
        </main>
      </div>
    </div>
  );
};
