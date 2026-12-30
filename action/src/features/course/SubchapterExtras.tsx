import { workOrderReward } from './workOrderReward';
import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Factory,
  FlaskConical,
  HelpCircle,
  Lightbulb,
  Lock,
  ScrollText,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { isModuleUnlocked } from './courseSequence';
import type {
  ModuleConnections,
  RealWorkOrder,
  SubchapterDeepDive,
  SubchapterRiddle,
} from '../../types/course';

export const ModuleConnectionsStrip: React.FC<{ connections?: ModuleConnections }> = ({
  connections,
}) => {
  const { state } = useProgress();
  if (!connections) return null;
  if (connections.prereqs.length === 0 && connections.next.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-3 border-t border-slate-200 dark:border-slate-800 text-[12px]">
      {connections.prereqs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-bold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
            <ArrowLeft className="w-3 h-3" /> Опирается на:
          </span>
          {connections.prereqs.map((p) => {
            const unlocked = isModuleUnlocked(p.moduleId, state);
            return unlocked ? (
              <Link
                key={`${p.moduleId}-${p.topic}`}
                to={`/course/${p.moduleId}`}
                className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-sky-500/15 hover:text-sky-600 dark:hover:text-sky-400 font-semibold transition-colors"
              >
                М{p.moduleId} · {p.topic}
              </Link>
            ) : (
              <span
                key={`${p.moduleId}-${p.topic}`}
                title="Модуль откроется после изучения предыдущих модулей"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 font-semibold cursor-not-allowed"
              >
                <Lock className="w-3 h-3" />
                М{p.moduleId} · {p.topic}
              </span>
            );
          })}
        </div>
      )}

      {connections.next.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-bold text-slate-500 dark:text-slate-400 inline-flex items-center gap-1">
            <ArrowRight className="w-3 h-3" /> Встретится дальше:
          </span>
          {connections.next.map((n) => {
            const unlocked = isModuleUnlocked(n.moduleId, state);
            return unlocked ? (
              <Link
                key={`${n.moduleId}-${n.topic}`}
                to={`/course/${n.moduleId}`}
                className="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-700 dark:text-sky-300 hover:bg-sky-500/20 font-semibold transition-colors"
              >
                М{n.moduleId} · {n.topic}
              </Link>
            ) : (
              <span
                key={`${n.moduleId}-${n.topic}`}
                title="Модуль откроется после изучения предыдущих модулей"
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100/70 dark:bg-slate-800/40 text-slate-400 font-semibold cursor-not-allowed"
              >
                <Lock className="w-3 h-3" />
                М{n.moduleId} · {n.topic}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const RealWorkOrderPanel: React.FC<{ workOrder?: RealWorkOrder }> = ({ workOrder }) => {
  const [open, setOpen] = useState(false);
  if (!workOrder) return null;
  const reward = workOrderReward(workOrder.rewardRub);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 md:px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-500 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold flex flex-wrap items-center gap-2">
              <span>Заказ-наряд на посту: {workOrder.car}</span>
              <span className={`px-2 py-0.5 rounded-md text-[11px] font-black whitespace-nowrap ${reward.hasReward ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                {reward.label}
              </span>
            </div>
            <p className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
              {workOrder.mileage} · «{workOrder.complaint}»
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-600 dark:text-sky-400 shrink-0">
          <span className="hidden sm:inline">{open ? 'Свернуть' : 'Данные СТО'}</span>
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {open && (
        <div className="px-4 md:px-5 pb-5 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table className="w-full text-xs">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                <tr>
                  <th className="text-left px-3 py-2 font-extrabold">Параметр (Live Data / Замер)</th>
                  <th className="text-left px-3 py-2 font-extrabold">Факт</th>
                  <th className="text-left px-3 py-2 font-extrabold">Эталон</th>
                </tr>
              </thead>
              <tbody>
                {workOrder.liveData.map((row) => (
                  <tr
                    key={row.param}
                    className={`border-t border-slate-200 dark:border-slate-800 ${
                      row.bad ? 'bg-rose-500/10' : ''
                    }`}
                  >
                    <td className="px-3 py-2 font-medium">{row.param}</td>
                    <td
                      className={`px-3 py-2 font-mono font-black ${
                        row.bad ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {row.value}
                    </td>
                    <td className="px-3 py-2 font-mono text-slate-500">{row.norm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30">
              <div className="font-extrabold text-rose-700 dark:text-rose-300 mb-1">
                Зря поменяли до нас
              </div>
              <p className="text-slate-700 dark:text-slate-200">{workOrder.wastedFix}</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30">
              <div className="font-extrabold text-amber-700 dark:text-amber-300 mb-1">
                Настоящая причина
              </div>
              <p className="text-slate-700 dark:text-slate-200">{workOrder.rootCause}</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
              <div className="font-extrabold text-emerald-700 dark:text-emerald-300 mb-1">
                Решающий замер мастера
              </div>
              <p className="text-slate-700 dark:text-slate-200">{workOrder.decisiveMeasure}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const SubchapterRiddleBanner: React.FC<{ riddle?: SubchapterRiddle }> = ({ riddle }) => {
  if (!riddle) return null;
  return (
    <div className="rounded-xl p-4 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-sky-500/10 border border-amber-500/40 space-y-1.5">
      <div className="inline-flex items-center gap-1.5 text-[12px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-400">
        <HelpCircle className="w-3.5 h-3.5" />
        Загадка у капота — подумай перед чтением
      </div>
      <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 leading-relaxed">
        {riddle.symptom}
      </p>
      <p className="text-xs font-extrabold text-amber-800 dark:text-amber-300">
        Вопрос: {riddle.question}
      </p>
    </div>
  );
};

export const SubchapterRiddleAnswer: React.FC<{ riddle?: SubchapterRiddle }> = ({ riddle }) => {
  const [open, setOpen] = useState(false);
  if (!riddle) return null;

  return (
    <div className="rounded-xl border border-amber-500/35 bg-amber-500/5 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-4 py-3 flex items-center justify-between gap-2 text-xs font-extrabold text-amber-800 dark:text-amber-300 hover:bg-amber-500/10 transition-colors"
      >
        <span className="inline-flex items-center gap-2">
          <Lightbulb className="w-4 h-4 text-amber-500" />
          {open ? 'Разгадка загадки из начала подглавы' : 'Проверить свою догадку: разгадка мастера'}
        </span>
        {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
      </button>
      {open && (
        <div className="px-4 pb-3.5 pt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed border-t border-amber-500/20">
          {riddle.answer}
        </div>
      )}
    </div>
  );
};

const DIVE_META: Record<
  SubchapterDeepDive['kind'],
  { label: string; Icon: React.ComponentType<{ className?: string }>; cls: string; badge: string }
> = {
  physics: {
    label: 'Как это устроено физически',
    Icon: FlaskConical,
    cls: 'border-sky-500/35 bg-sky-500/5',
    badge: 'text-sky-600 dark:text-sky-400',
  },
  vendors: {
    label: 'Нестандартные решения вендоров',
    Icon: Factory,
    cls: 'border-violet-500/35 bg-violet-500/5',
    badge: 'text-violet-600 dark:text-violet-400',
  },
  history: {
    label: 'Историческая справка и опыт бокса',
    Icon: ScrollText,
    cls: 'border-amber-500/35 bg-amber-500/5',
    badge: 'text-amber-600 dark:text-amber-400',
  },
};

export const SubchapterDeepDivesAccordion: React.FC<{ deepDives?: SubchapterDeepDive[] }> = ({
  deepDives,
}) => {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  if (!deepDives || deepDives.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="text-[12px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        Дополнительный разбор
      </div>
      {deepDives.map((dive, idx) => {
        const meta = DIVE_META[dive.kind] ?? DIVE_META.physics;
        const Icon = meta.Icon;
        const isOpen = openIdx === idx;
        return (
          <div key={`${dive.kind}-${idx}`} className={`rounded-xl border overflow-hidden ${meta.cls}`}>
            <button
              type="button"
              onClick={() => setOpenIdx(isOpen ? null : idx)}
              className="w-full px-4 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-extrabold hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${meta.badge}`} />
                <span className="truncate">
                  <span className={meta.badge}>{meta.label}: </span>
                  {dive.title}
                </span>
              </span>
              {isOpen ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
            </button>
            {isOpen && (
              <div className="px-4 pb-3.5 pt-1 text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed border-t border-slate-200/40 dark:border-slate-700/40">
                {dive.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
