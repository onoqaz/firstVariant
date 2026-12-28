import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Gauge, Lightbulb, Zap } from 'lucide-react';
import { useProgressActions, useProgressState } from '../../../store/useProgressStore';
import {
  checkDeltaUFuse,
  checkDeltaUGnd,
  checkUDivider,
  checkULamp,
} from '../model/workbenchModel';

export const BenchValidatorSection: React.FC = () => {
  const { state } = useProgressState();
  const { toggleLabComplete, completeMission } = useProgressActions();

  const [valULamp, setValULamp] = useState('');
  const [valDeltaGnd, setValDeltaGnd] = useState('');
  const [valUDivider, setValUDivider] = useState('');
  const [valDeltaFuse, setValDeltaFuse] = useState('');

  const rULamp = useMemo(() => checkULamp(valULamp), [valULamp]);
  const rDeltaGnd = useMemo(() => checkDeltaUGnd(valDeltaGnd), [valDeltaGnd]);
  const rUDivider = useMemo(() => checkUDivider(valUDivider), [valUDivider]);
  const rDeltaFuse = useMemo(() => checkDeltaUFuse(valDeltaFuse), [valDeltaFuse]);

  const verifiedValidatorCount = [rULamp, rDeltaGnd, rUDivider, rDeltaFuse].filter(
    (r) => r.status === 'ok'
  ).length;

  useEffect(() => {
    if (verifiedValidatorCount >= 2 && !state.completedMissions.includes('workbench-verified-2')) {
      completeMission('workbench-verified-2', 30);
    }
  }, [verifiedValidatorCount, state.completedMissions, completeMission]);

  const validatorRows = [
    {
      key: 'u_lamp',
      labId: 'm21-lab-1',
      label: 'U_лампы (Лаб 1: на горящей лампе H4)',
      placeholder: 'Например: 12.2',
      unit: 'В',
      hint: 'Предел 20V DC, замер прямо на контактах колодки лампы H4.',
      value: valULamp,
      setValue: setValULamp,
      result: rULamp,
    },
    {
      key: 'du_gnd',
      labId: 'm21-lab-2',
      label: 'ΔU_массы (Лаб 2: падение на плохой массе 1–1.5 Ом)',
      placeholder: 'Например: 4.2',
      unit: 'В',
      hint: 'Красный щуп на минусовой контакт лампы, чёрный на минус АКБ при включённой лампе.',
      value: valDeltaGnd,
      setValue: setValDeltaGnd,
      result: rDeltaGnd,
    },
    {
      key: 'u_div',
      labId: 'm21-lab-5',
      label: 'U_делителя (Лаб 5: средняя точка при 1 кОм / 1 кОм)',
      placeholder: 'Например: 6.0',
      unit: 'В',
      hint: 'Верхний резистор 1 кОм, нижний потенциометр 1 кОм от +12 В (или от +5 В).',
      value: valUDivider,
      setValue: setValUDivider,
      result: rUDivider,
    },
    {
      key: 'du_fuse',
      labId: 'm21-lab-10',
      label: 'ΔU_предохранителя (Лаб 10: ATO 10А при резисторе 100 Ом)',
      placeholder: 'Например: 1.0',
      unit: 'мВ',
      hint: 'Предел 200 mV DC, щупы прямо на металлические точки сверху предохранителя 10А.',
      value: valDeltaFuse,
      setValue: setValDeltaFuse,
      result: rDeltaFuse,
    },
  ];

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
          <Gauge className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold">Проверь свои реальные замеры со стола</h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Соберите схему из Модуля 21, снимите показания настоящим мультиметром и введите цифры
            ниже — валидатор проверит физический допуск и подскажет, если перепутаны В/мВ или точка
            замера.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {validatorRows.map((row) => {
          const done = state.completedLabs.includes(row.labId);
          return (
            <div
              key={row.key}
              className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="text-sm font-extrabold">{row.label}</label>
                  {done && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                </div>
                <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">{row.hint}</p>

                <div className="mt-2.5 flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={row.value}
                    onChange={(e) => row.setValue(e.target.value)}
                    placeholder={row.placeholder}
                    className="flex-1 px-3 py-2 rounded-xl text-sm font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
                  />
                  <span className="px-2.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold">
                    {row.unit}
                  </span>
                </div>

                {row.result.status !== 'idle' && (
                  <div
                    className={`mt-2.5 p-2.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2 ${
                      row.result.status === 'ok'
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                        : row.result.status === 'warn'
                          ? 'bg-amber-500/10 border-amber-500/40 text-amber-700 dark:text-amber-300'
                          : 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {row.result.status === 'ok' ? (
                      <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <span>{row.result.message}</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => toggleLabComplete(row.labId)}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                  done
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40'
                    : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                {done
                  ? 'Лабораторка выполнена (+30 XP начислено)'
                  : 'Отметить лабораторку выполненной (+30 XP)'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
