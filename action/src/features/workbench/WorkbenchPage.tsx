import React, { useState } from 'react';
import { CheckCircle2, Flame } from 'lucide-react';
import { useProgressActions, useProgressState } from '../../store/useProgressStore';
import { BenchValidatorSection } from './components/BenchValidatorSection';
import {
  Lab4HBridge,
  Lab5NtcDivider,
  Lab6PullUpEcu,
} from './components/ControlSensorLabs';
import {
  Lab1OhmLamp,
  Lab2VoltageDrop,
  Lab3RelayPinout,
} from './components/PowerRelayLabs';
import {
  checkDeltaUFuse,
  checkDeltaUGnd,
  checkUDivider,
  checkULamp,
  LABS,
  type LabId,
} from './model/workbenchModel';

export { checkDeltaUFuse, checkDeltaUGnd, checkUDivider, checkULamp };

export const WorkbenchPage: React.FC = () => {
  const { state } = useProgressState();
  const { toggleLabComplete } = useProgressActions();
  const [activeLab, setActiveLab] = useState<LabId>('lab1');

  const currentLabMeta = LABS.find((l) => l.id === activeLab)!;
  const isCurrentLabDone = state.completedLabs.includes(currentLabMeta.storeId);
  const completedLabsCount = LABS.filter((l) => state.completedLabs.includes(l.storeId)).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-bold bg-orange-500/15 text-orange-600 dark:text-orange-400 mb-2">
              <Flame className="w-3.5 h-3.5" />
              Модуль 21 · Домашний стенд
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Виртуальная макетка и валидатор замеров со стола
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              6 интерактивных лабораторок перед сборкой реального стенда + проверка реальных цифр с
              вашего мультиметра.
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold shrink-0">
            Выполнено лабораторок: <span className="text-emerald-500">{completedLabsCount}/6</span>
          </div>
        </div>

        {/* 6 Lab tabs */}
        <div className="mt-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
          {LABS.map((lab) => {
            const done = state.completedLabs.includes(lab.storeId);
            const active = activeLab === lab.id;
            return (
              <button
                key={lab.id}
                type="button"
                onClick={() => setActiveLab(lab.id)}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  active
                    ? 'bg-sky-500/15 border-sky-500 text-sky-700 dark:text-sky-300 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold truncate">{lab.shortTitle}</span>
                  {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Virtual Lab Stage */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold">{currentLabMeta.title}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {currentLabMeta.goal}
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleLabComplete(currentLabMeta.storeId)}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
              isCurrentLabDone
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {isCurrentLabDone ? 'Лабораторка зачтена (+30 XP)' : 'Отметить выполненной (+30 XP)'}
          </button>
        </div>

        {activeLab === 'lab1' && <Lab1OhmLamp />}
        {activeLab === 'lab2' && <Lab2VoltageDrop />}
        {activeLab === 'lab3' && <Lab3RelayPinout />}
        {activeLab === 'lab4' && <Lab4HBridge />}
        {activeLab === 'lab5' && <Lab5NtcDivider />}
        {activeLab === 'lab6' && <Lab6PullUpEcu />}
      </div>

      <BenchValidatorSection />
    </div>
  );
};
