import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, Cpu, Gauge, Lock, Sliders, ToggleRight, Zap } from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { isModuleUnlocked } from '../course/courseSequence';
import { AutomotiveCircuitSimulator } from './AutomotiveCircuitSimulator';
import { ElectricMotorSimulator } from './ElectricMotorSimulator';
import { RelaySimulator } from './RelaySimulator';
import { SIMULATOR_TABS, type SimTab } from './simulatorsMeta';

const TAB_ICONS: Record<SimTab, React.ComponentType<{ className?: string }>> = {
  circuit: Zap,
  motor: Gauge,
  relay: ToggleRight,
};

function parseTab(raw: string | null): SimTab {
  if (raw === 'motor' || raw === 'relay' || raw === 'circuit') return raw;
  return 'circuit';
}

export const SimulatorsPage: React.FC = () => {
  const { state } = useProgress();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = parseTab(searchParams.get('tab'));
  const currentMeta = SIMULATOR_TABS.find((t) => t.id === activeTab) || SIMULATOR_TABS[0];
  const primaryUnlocked = isModuleUnlocked(currentMeta.moduleId, state);

  const handleTabChange = (tab: SimTab) => {
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-wrap items-center gap-2 mb-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30">
            <Sliders className="w-3.5 h-3.5" />
            Интерактивные симуляторы
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            <Cpu className="w-3.5 h-3.5" />
            Учебная упрощённая модель
          </span>
        </div>
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100">
          Симуляторы электротехники и цепей
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Проверяйте закон Ома, потери в проводах, работу реле и параметры трёхфазного двигателя в
          реальном времени. Модели учебные — не заменяют расчёт безопасности и заводские схемы.
        </p>

        {/* Вкладки */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-5">
          {SIMULATOR_TABS.map((tab) => {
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
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  <Icon className={`w-4 h-4 ${active ? 'text-amber-500' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{tab.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'circuit' && <AutomotiveCircuitSimulator />}
      {activeTab === 'motor' && <ElectricMotorSimulator />}
      {activeTab === 'relay' && <RelaySimulator />}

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
    </div>
  );
};
