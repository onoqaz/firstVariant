import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Flame, RotateCcw } from 'lucide-react';

export type IgnitionTopology = 'cop-3pin' | 'cop-2pin' | 'dis';
export type IgnitionFault =
  | 'none'
  | 'boot-short'
  | 'open-hv'
  | 'shorted-turns'
  | 'weak-ground'
  | 'lean-mixture';

export interface IgnitionLabState {
  topology: IgnitionTopology;
  dwellMs: number;
  sparkGapMm: number;
  rpm: number;
  fault: IgnitionFault;
}

const DEFAULT_STATE: IgnitionLabState = {
  topology: 'cop-3pin',
  dwellMs: 3.0,
  sparkGapMm: 1.0,
  rpm: 900,
  fault: 'none',
};

export interface IgnitionLabCalc {
  breakdownKv: number;
  burnKv: number;
  burnMs: number;
  dampingCycles: number;
  peakCurrentA: number;
  dwellBaselineV: number;
  status: 'ok' | 'warn' | 'fault';
  statusLabel: string;
  diagnosis: string;
}

export function calculateIgnitionLab(state: IgnitionLabState): IgnitionLabCalc {
  let breakdownKv = 7.5 + (state.sparkGapMm - 0.6) * 5.2;
  let burnKv = 1.6 + (state.sparkGapMm - 0.8) * 0.45;
  let burnMs = 1.45 + (state.dwellMs - 2.5) * 0.18;
  let dampingCycles = 4;
  // Toy current curve with limited growth; not a calibration model.
  let peakCurrentA = Number((8 * (1 - Math.exp(-state.dwellMs / 2))).toFixed(1));
  let dwellBaselineV = 0.2;
  let status: 'ok' | 'warn' | 'fault' = 'ok';
  let statusLabel = 'Опора синтетической модели';
  let diagnosis =
    'Выбран сценарий без заданного дефекта; значения не являются допусками и не доказывают исправность реальной катушки.';

  if (state.fault === 'boot-short') {
    breakdownKv = 4.2;
    burnKv = 0.9;
    burnMs = 0.55;
    dampingCycles = 2;
    status = 'fault';
    statusLabel = 'Пробой наконечника / изолятора свечи';
    diagnosis =
      'В заданном сценарии путь утечки снижает пик. В реальности сходный сигнал возможен при других причинах, включая компрессию и датчик.';
  } else if (state.fault === 'open-hv') {
    breakdownKv = 32;
    burnKv = 0;
    burnMs = 0.08;
    dampingCycles = 1;
    status = 'fault';
    statusLabel = 'Обрыв ВВ-провода / сгоревший резистор свечи';
    diagnosis =
      'Синтетический пример высокого пика без устойчивого разряда. Не воспроизводить обрыв ВВ-цепи: это опасно для человека и оборудования.';
  } else if (state.fault === 'shorted-turns') {
    breakdownKv = 6.2;
    burnKv = 1.3;
    burnMs = 0.7;
    dampingCycles = 0;
    peakCurrentA = Number((peakCurrentA * 1.45).toFixed(1));
    status = 'fault';
    statusLabel = 'Межвитковое замыкание обмотки катушки';
    diagnosis =
      'В данном сценарии выбрано межвитковое КЗ, но отсутствие колебаний не доказывает его в реальном сигнале: важны конструкция, тракт и независимый тест.';
  } else if (state.fault === 'weak-ground') {
    dwellBaselineV = 2.4;
    breakdownKv -= 1.8;
    burnMs *= 0.78;
    status = 'warn';
    statusLabel = 'Плохая масса / переходное сопротивление ключа';
    diagnosis =
      'Задано ухудшение первичной опоры. Реальная потеря питания и масса подтверждаются отдельно по схеме.';
  } else if (state.fault === 'lean-mixture') {
    breakdownKv += 3.2;
    burnKv = 2.9;
    burnMs = 0.85;
    status = 'warn';
    statusLabel = 'Бедная смесь (наклонная / задранная полка горения)';
    diagnosis =
      'В этом сценарии полка изменилась; форму также меняют условия в цилиндре и измерительный тракт.';
  } else if (state.sparkGapMm > 1.35) {
    status = 'warn';
    statusLabel = 'Больший зазор в модели';
    diagnosis =
      'При прочих равных увеличение зазора может повысить требование к пробивному напряжению. Пределы модели не являются допусками.';
  }

  return {
    breakdownKv: Number(breakdownKv.toFixed(1)),
    burnKv: Number(burnKv.toFixed(2)),
    burnMs: Number(Math.max(0.05, burnMs).toFixed(2)),
    dampingCycles,
    peakCurrentA,
    dwellBaselineV: Number(dwellBaselineV.toFixed(2)),
    status,
    statusLabel,
    diagnosis,
  };
}

const PRESETS: { id: string; label: string; values: IgnitionLabState }[] = [
  { id: 'norm', label: 'Опора COP', values: DEFAULT_STATE },
  { id: 'boot', label: 'Пробой наконечника', values: { ...DEFAULT_STATE, fault: 'boot-short' } },
  { id: 'open', label: 'Обрыв ВВ-провода', values: { ...DEFAULT_STATE, fault: 'open-hv' } },
  {
    id: 'turns',
    label: 'Межвитковое КЗ',
    values: { ...DEFAULT_STATE, fault: 'shorted-turns' },
  },
  { id: 'lean', label: 'Бедная смесь', values: { ...DEFAULT_STATE, fault: 'lean-mixture' } },
];

export interface IgnitionLabSimulatorProps {
  initialState?: Partial<IgnitionLabState>;
  compact?: boolean;
}

export const IgnitionLabSimulator: React.FC<IgnitionLabSimulatorProps> = ({ initialState }) => {
  const mergedInitial = useMemo(
    () => ({ ...DEFAULT_STATE, ...(initialState || {}) }),
    [initialState]
  );
  const [state, setState] = useState<IgnitionLabState>(mergedInitial);
  const calc = useMemo(() => calculateIgnitionLab(state), [state]);

  // Build SVG path for secondary waveform
  const baseY = 132 - calc.dwellBaselineV * 6;
  const spikeTopY = Math.max(14, baseY - Math.min(34, calc.breakdownKv) * 3.1);
  const burnY = baseY - calc.burnKv * 11;
  const burnEndY = state.fault === 'lean-mixture' ? burnY - 12 : burnY;
  const burnEndX = Math.min(340, 210 + calc.burnMs * 70);

  let wavePath = `M 25 ${baseY} L 95 ${baseY} L 105 ${baseY + 12} L 200 ${baseY + 4} L 206 ${spikeTopY} L 210 ${burnY} L ${burnEndX.toFixed(1)} ${burnEndY.toFixed(1)}`;
  let cx = burnEndX;
  for (let i = 0; i < calc.dampingCycles; i++) {
    const amp = 18 * Math.pow(0.62, i);
    wavePath += ` Q ${(cx + 8).toFixed(1)} ${(baseY - amp).toFixed(1)} ${(cx + 16).toFixed(1)} ${baseY.toFixed(1)}`;
    wavePath += ` Q ${(cx + 24).toFixed(1)} ${(baseY + amp * 0.85).toFixed(1)} ${(cx + 32).toFixed(1)} ${baseY.toFixed(1)}`;
    cx += 32;
  }
  wavePath += ` L 470 ${baseY}`;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setState(p.values)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-amber-500/15 dark:bg-slate-800 dark:hover:bg-amber-500/20 text-slate-700 dark:text-slate-200"
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setState(mergedInitial)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Сброс
        </button>
      </div>

      <p className="text-xs text-slate-500">Условные рассчитанные формы, не реальные измерения или настройки. Переключатель топологии показывает выбор архитектуры; модель не рассчитывает OEM-распиновку или все отличия DIS/COP. Не подключать обычный щуп к ВВ.</p>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'cop-3pin', label: 'COP 3-pin' },
                  { id: 'cop-2pin', label: 'COP 2-pin' },
                  { id: 'dis', label: 'DIS (2 искры)' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setState((s) => ({ ...s, topology: t.id }))}
                  className={`py-1.5 rounded-lg text-xs font-extrabold border ${
                    state.topology === t.id
                      ? 'bg-sky-600 text-white border-sky-500'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span>Время накопления (dwell)</span>
                <span className="font-mono text-sky-500">{state.dwellMs.toFixed(1)} мс</span>
              </div>
              <input
                type="range"
                min={1.5}
                max={5.5}
                step={0.1}
                value={state.dwellMs}
                onChange={(e) => setState((s) => ({ ...s, dwellMs: Number(e.target.value) }))}
                className="w-full accent-sky-500"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span>Зазор свечи</span>
                <span className="font-mono text-amber-500">{state.sparkGapMm.toFixed(1)} мм</span>
              </div>
              <input
                type="range"
                min={0.6}
                max={1.6}
                step={0.1}
                value={state.sparkGapMm}
                onChange={(e) => setState((s) => ({ ...s, sparkGapMm: Number(e.target.value) }))}
                className="w-full accent-amber-500"
              />
            </label>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Заданный сценарий
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'none', label: 'Без заданного дефекта' },
                  { id: 'boot-short', label: 'Пробой наконечника' },
                  { id: 'open-hv', label: 'Обрыв ВВ-цепи' },
                  { id: 'shorted-turns', label: 'Межвитковое КЗ' },
                  { id: 'weak-ground', label: 'Плохая масса ключа' },
                  { id: 'lean-mixture', label: 'Бедная смесь' },
                ] as { id: IgnitionFault; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setState((s) => ({ ...s, fault: f.id }))}
                  className={`px-2.5 py-2 rounded-lg text-xs font-bold border text-left ${
                    state.fault === f.id
                      ? f.id === 'none'
                        ? 'bg-emerald-600 text-white border-emerald-500'
                        : 'bg-rose-600 text-white border-rose-500'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Пик пробоя</div>
              <div className="text-lg font-black font-mono text-amber-400">
                {calc.breakdownKv} кВ
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Горение искры</div>
              <div className="text-lg font-black font-mono text-sky-400">{calc.burnMs} мс</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Полка (U_гор)</div>
              <div className="text-lg font-black font-mono text-emerald-400">{calc.burnKv} кВ</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Затух. колеб.</div>
              <div
                className={`text-lg font-black font-mono ${
                  calc.dampingCycles === 0 ? 'text-rose-400' : 'text-violet-400'
                }`}
              >
                {calc.dampingCycles} шт.
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
            <svg viewBox="0 0 490 165" className="w-full h-44">
              {[20, 60, 100, 132].map((y) => (
                <line key={y} x1="20" y1={y} x2="475" y2={y} stroke="#1e293b" strokeDasharray="3 3" />
              ))}
              <path d={wavePath} fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinejoin="round" />
              <text x="115" y="156" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                Время dwell модели · {state.dwellMs.toFixed(1)} мс
              </text>
              <text x="215" y={Math.max(12, spikeTopY + 12)} fill="#fbbf24" fontSize="10" fontWeight="bold">
                {calc.breakdownKv} кВ
              </text>
              <text x="335" y="22" fill="#38bdf8" fontSize="10" fontFamily="monospace">
                Первичный ток модели: {calc.peakCurrentA} A
              </text>
            </svg>
          </div>

          <div
            className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
              calc.status === 'ok'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                : calc.status === 'warn'
                  ? 'bg-amber-500/10 border-amber-500/35 text-amber-800 dark:text-amber-200'
                  : 'bg-rose-500/10 border-rose-500/35 text-rose-800 dark:text-rose-200'
            }`}
          >
            {calc.status === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : calc.status === 'warn' ? (
              <Flame className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div>
              <div className="font-extrabold">{calc.statusLabel}</div>
              <div className="mt-0.5 leading-relaxed">{calc.diagnosis}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
