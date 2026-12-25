import React, { Suspense, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  BatteryCharging,
  BookOpen,
  Cpu,
  ExternalLink,
  Flame,
  Gauge,
  Lock,
  Network,
  Sliders,
  ToggleRight,
  Wind,
  Wrench,
  Zap,
} from 'lucide-react';
import { PageSkeleton } from '../../components/PageSkeleton';
import { useProgress } from '../../store/useProgressStore';
import { isModuleUnlocked } from '../course/courseSequence';
import { ENGINE_LOADERS } from './embedded/engineLoaders';
import { SIMULATOR_TABS, STANDALONE_LABS, type SimTab } from './simulatorsMeta';

const TAB_ICONS: Record<SimTab, React.ComponentType<{ className?: string }>> = {
  circuit: Zap,
  relay: ToggleRight,
  motor: Gauge,
  'can-lin': Network,
  vacuum: Wind,
  sensor: Cpu,
  charging: BatteryCharging,
  ignition: Flame,
  pwm: Activity,
};

const VALID_TABS = new Set<SimTab>(SIMULATOR_TABS.map((t) => t.id));

function parseTab(raw: string | null): SimTab {
  if (raw && VALID_TABS.has(raw as SimTab)) return raw as SimTab;
  return 'circuit';
}

export const SimulatorsPage: React.FC = () => {
  const { state } = useProgress();
  const [searchParams, setSearchParams] = useSearchParams();
  const [levelFilter, setLevelFilter] = useState<'all' | 1 | 2 | 3 | 4>('all');
  const activeTab = parseTab(searchParams.get('tab'));
  const currentMeta = SIMULATOR_TABS.find((t) => t.id === activeTab) || SIMULATOR_TABS[0];
  const primaryUnlocked = isModuleUnlocked(currentMeta.moduleId, state);

  const visibleTabs = useMemo(
    () =>
      levelFilter === 'all'
        ? SIMULATOR_TABS
        : SIMULATOR_TABS.filter((t) => t.level === levelFilter),
    [levelFilter]
  );

  const handleTabChange = (tab: SimTab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const ActiveSimulator = ENGINE_LOADERS[activeTab];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
              <Sliders className="w-3.5 h-3.5" />
              {SIMULATOR_TABS.length} симуляторов · {STANDALONE_LABS.length} лабораторий
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              <Cpu className="w-3.5 h-3.5" />
              Учебные интерактивные модели
            </span>
          </div>

          <div className="flex flex-wrap gap-1">
            {(['all', 1, 2, 3, 4] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevelFilter(lvl)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                  levelFilter === lvl
                    ? 'bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {lvl === 'all' ? `Все (${SIMULATOR_TABS.length})` : `Ур. ${lvl}`}
              </button>
            ))}
          </div>
        </div>

        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100">
          Центр симуляторов и лабораторий
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Проверяйте цепи, реле, ШИМ, АКБ/утечки, датчики, шины CAN/LIN, зажигание и вакуум в
          реальном времени. Модели учебные — не заменяют расчёт безопасности и заводские схемы.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 mt-5">
          {visibleTabs.map((tab) => {
            const Icon = TAB_ICONS[tab.id];
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleTabChange(tab.id)}
                className={`text-left p-3.5 rounded-xl border transition-all ${
                  active
                    ? 'bg-amber-500/10 border-amber-500 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-extrabold text-sm min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? 'text-amber-500' : 'text-slate-400'}`}
                    />
                    <span className="truncate">{tab.label}</span>
                  </div>
                  <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-500 dark:text-slate-400 shrink-0">
                    Ур. {tab.level}
                  </span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{tab.desc}</div>
              </button>
            );
          })}
          {visibleTabs.length === 0 && (
            <div className="col-span-full p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-500 text-center">
              Для этого уровня пока нет встроенных вкладок — выберите «Все» или откройте профильную лабораторию ниже.
            </div>
          )}
        </div>
      </div>

      <Suspense fallback={<PageSkeleton />}>
        <ActiveSimulator key={activeTab} />
      </Suspense>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-xs text-slate-600 dark:text-slate-400 space-y-2">
          <div>
            <div className="font-extrabold text-slate-800 dark:text-slate-200 mb-0.5">
              Границы модели и теория
            </div>
            Симулятор использует установившиеся расчёты без тепловых переходных процессов. Для
            практических проверок на автомобиле изучите профильный модуль курса.
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-slate-500 dark:text-slate-400">Связанные модули:</span>
            {currentMeta.relatedModules.map((m) =>
              isModuleUnlocked(m.id, state) ? (
                <Link
                  key={m.id}
                  to={`/course/${m.id}`}
                  className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/15 hover:text-sky-600 dark:hover:text-sky-400 font-bold transition-colors"
                >
                  {m.label}
                </Link>
              ) : (
                <span
                  key={m.id}
                  title="Модуль откроется по ходу курса"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 font-bold cursor-not-allowed"
                >
                  <Lock className="w-3 h-3" />
                  {m.label}
                </span>
              )
            )}
          </div>
        </div>
        {primaryUnlocked ? (
          <Link
            to={`/course/${currentMeta.moduleId}`}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-extrabold bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 hover:opacity-90 transition-opacity shrink-0"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {currentMeta.moduleLabel}
          </Link>
        ) : (
          <span
            title="Модуль откроется по ходу курса"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 cursor-not-allowed shrink-0"
          >
            <Lock className="w-3.5 h-3.5" />
            {currentMeta.moduleLabel} (откроется по ходу курса)
          </span>
        )}
      </div>

      {/* Unified catalog of standalone labs & 3D cutaways */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-600 dark:text-sky-400">
            <Wrench className="w-3.5 h-3.5" />
            Полный каталог тренажёров
          </div>
          <h2 className="text-lg font-extrabold mt-0.5">Лаборатории и интерактивные 3D-разрезы</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {STANDALONE_LABS.map((lab) => {
            const cardBody = (
              <>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
                    {lab.title}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-sky-500/15 text-sky-700 dark:text-sky-300 shrink-0">
                    {lab.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed">
                  {lab.desc}
                </p>
                <div className="mt-3 flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                  <span>Уровень {lab.level}</span>
                  <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400">
                    Открыть <ExternalLink className="w-3 h-3" />
                  </span>
                </div>
              </>
            );
            const cls =
              'flex flex-col justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 hover:border-sky-500/50 transition-colors';

            return lab.external ? (
              <a
                key={lab.id}
                href={lab.to}
                target="_blank"
                rel="noopener noreferrer"
                className={cls}
              >
                {cardBody}
              </a>
            ) : (
              <Link key={lab.id} to={lab.to} className={cls}>
                {cardBody}
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};
