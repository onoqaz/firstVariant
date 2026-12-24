import React, { useMemo, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BookOpen,
  Box,
  CheckSquare,
  Compass,
  Cpu,
  Database,
  Download,
  Flame,
  Gauge,
  Menu,
  Moon,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Wrench,
  X,
  Zap,
  AlertTriangle,
  Cable,
} from 'lucide-react';
import { useProgress } from '../store/useProgressStore';
import courseData from '../data/courseData.json';
import quizzesData from '../data/quizzes.json';
import type { CourseModule, ModuleQuiz } from '../types/course';

const modules = courseData as CourseModule[];
const quizzes = quizzesData as ModuleQuiz[];
const totalQuestionsCount = quizzes.reduce((acc, q) => acc + q.items.length, 0);

interface NavItem {
  to: string;
  label: string;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: 'Обучение',
    items: [
      { to: '/', label: 'Карта навыков', icon: Compass },
      { to: '/course', label: `Учебник (${modules.length} модулей)`, icon: BookOpen },
      { to: '/quizzes', label: `Тесты (${totalQuestionsCount} вопросов)`, icon: CheckSquare },
      { to: '/review', label: 'Разбор долгов', icon: Sparkles },
    ],
  },
  {
    title: 'Тренажёры и симуляторы',
    items: [
      { to: '/car-3d', label: '3D Автомобиль (Three.js)', badge: '3D', icon: Box },
      { to: '/probe', label: 'Мультиметр на схеме', badge: 'Lab', icon: Zap },
      { to: '/garage-sim', label: 'Симулятор бокса', badge: '15', icon: Wrench },
      { to: '/scope', label: 'Веб-осциллограф', icon: Activity },
      { to: '/xray', label: 'Схемы X-Ray (3 школы)', icon: Cable },
      { to: '/fuel-trims', label: 'Тренажёр STFT / LTFT', icon: Gauge },
      { to: '/hunt', label: 'Охота: Утечка и CAN', icon: Cpu },
      { to: '/mistakes', label: 'Полигон факапов', icon: AlertTriangle },
      { to: '/workbench', label: 'Домашний стенд (М21)', icon: Flame },
    ],
  },
  {
    title: 'В гараже',
    items: [{ to: '/tools', label: 'Полевой режим (PWA)', icon: Award }],
  },
];

export const Layout: React.FC = () => {
  const { state, rank, syncStatus, toggleTheme, resetAllProgress } = useProgress();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const reviewCount = useMemo(
    () =>
      Object.values(state.questionStats).filter(
        (q) => q.rating === 'wrong' || q.rating === 'unsure'
      ).length,
    [state.questionStats]
  );

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return [];
    return modules
      .filter(
        (m) =>
          m.shortTitle.toLowerCase().includes(q) ||
          m.content.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [query]);

  const xpProgress = rank.nextXp
    ? Math.min(100, Math.round(((state.xp - rank.minXp) / (rank.nextXp - rank.minXp)) * 100))
    : 100;

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-900 dark:bg-[#0b1120] dark:text-slate-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 transform bg-white dark:bg-[#111827] border-r border-slate-200 dark:border-slate-800 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-500">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-sm tracking-tight">АвтоЭлектрик Lab</div>
              <div className="text-xs text-slate-500 dark:text-slate-400">{modules.length} модулей · 11 тренажёров</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
            aria-label="Закрыть меню"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Rank card */}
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
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
            <span>Модули: {state.completedModules.length}/{modules.length}</span>
            <span>Бюджет: {state.garageBalance.toLocaleString('ru-RU')} ₽</span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 text-[10px]">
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

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-5">
          {NAV_GROUPS.map((group) => (
            <div key={group.title}>
              <div className="px-2.5 mb-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {group.title}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const badge =
                    item.to === '/review' && reviewCount > 0 ? String(reviewCount) : item.badge;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/'}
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
                      {badge && (
                        <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold rounded-md bg-amber-500/20 text-amber-600 dark:text-amber-400">
                          {badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer theme switch */}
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

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-14 px-4 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0b1120]/90 backdrop-blur flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
            aria-label="Открыть меню"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Search */}
          <div className="relative flex-1 max-w-xl">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск по курсу: Common Rail, Voltage Drop, CAN, P0171, DIN..."
              className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-sky-500"
            />
            {searchResults.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden z-50">
                {searchResults.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      navigate(`/course/${m.id}`);
                      setQuery('');
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 border-b last:border-b-0 border-slate-100 dark:border-slate-800"
                  >
                    <div className="text-sm font-semibold">
                      Модуль {m.id}. {m.shortTitle}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {m.track} · {m.images.length} схем
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <span className="px-2 py-1 rounded-md bg-emerald-500/15 text-emerald-500">
              Offline Ready
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
