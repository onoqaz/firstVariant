import React, { useMemo, useState } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export interface MotorState {
  voltageV: number;
  currentA: number;
  powerFactor: number;
  efficiencyPct: number;
  speedRpm: number;
  syncRpm: number;
}

const DEFAULT_STATE: MotorState = {
  voltageV: 400,
  currentA: 10,
  powerFactor: 0.85,
  efficiencyPct: 90,
  speedRpm: 1440,
  syncRpm: 1500,
};

const PRESETS: { id: string; label: string; values: MotorState }[] = [
  { id: 'nominal', label: 'Номинал (1440 об/мин)', values: DEFAULT_STATE },
  {
    id: 'heavy',
    label: 'Тяжёлая нагрузка (1380 об/мин)',
    values: { ...DEFAULT_STATE, currentA: 14.5, powerFactor: 0.88, efficiencyPct: 86, speedRpm: 1380 },
  },
  {
    id: 'stalled',
    label: 'Заклинивание (0 об/мин)',
    values: { ...DEFAULT_STATE, speedRpm: 0 },
  },
];

function fmt(val: number, digits = 4): string {
  if (!Number.isFinite(val)) return '0';
  return Number(val.toFixed(digits)).toLocaleString('ru-RU', {
    maximumFractionDigits: digits,
  });
}

function clamp(val: number, min: number, max?: number): number {
  if (!Number.isFinite(val)) return min;
  const lo = Math.max(min, val);
  return max !== undefined ? Math.min(max, lo) : lo;
}

export interface ElectricMotorSimulatorProps {
  initialState?: Partial<MotorState>;
  compact?: boolean;
}

export const ElectricMotorSimulator: React.FC<ElectricMotorSimulatorProps> = ({
  initialState,
}) => {
  const mergedInitial = useMemo(
    () => ({ ...DEFAULT_STATE, ...(initialState || {}) }),
    [initialState]
  );
  const [state, setState] = useState<MotorState>(mergedInitial);

  const calc = useMemo(() => {
    const pIn = Math.sqrt(3) * state.voltageV * state.currentA * state.powerFactor;
    const isStalled = state.speedRpm <= 0;
    const pOut = isStalled ? 0 : pIn * (state.efficiencyPct / 100);
    const omega = (2 * Math.PI * state.speedRpm) / 60;
    const torqueNm = isStalled || omega <= 0 ? 0 : pOut / omega;
    const effShown = isStalled ? 0 : state.efficiencyPct;
    const slipPct =
      state.syncRpm > 0 ? ((state.syncRpm - state.speedRpm) / state.syncRpm) * 100 : 0;

    return {
      isStalled,
      pIn,
      pOut,
      torqueNm,
      effShown,
      slipPct,
    };
  }, [state]);

  // Позиция стрелки на полукруглой шкале 0–3000 об/мин
  const ratio = Math.min(1, Math.max(0, state.speedRpm / 3000));
  const needleAngleRad = Math.PI - ratio * Math.PI; // от π (лево) до 0 (право)
  const gaugeCx = 200;
  const gaugeCy = 266;
  const needleLen = 58;
  const needleX = gaugeCx + needleLen * Math.cos(needleAngleRad);
  const needleY = gaugeCy - needleLen * Math.sin(needleAngleRad);

  const accent = calc.isStalled ? '#ef4444' : '#06b6d4';

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            Трёхфазный электродвигатель
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Расчёт подводимой мощности, мощности на валу, крутящего момента и скольжения по
            параметрам сети и скорости вращения.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setState(mergedInitial)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Сброс
        </button>
      </div>

      {/* Пресеты */}
      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => setState(preset.values)}
            className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-amber-500/60 hover:text-amber-600 dark:hover:text-amber-400 text-slate-700 dark:text-slate-300 transition-colors"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Левая колонка — SVG */}
        <div className="xl:col-span-7 flex flex-col gap-3">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
            <svg viewBox="0 0 640 310" className="w-full h-auto" role="img" aria-label="Схема трёхфазного электродвигателя">
              {/* Корпус двигателя M */}
              <circle
                cx="145"
                cy="115"
                r="62"
                className="fill-white dark:fill-slate-900"
                stroke={accent}
                strokeWidth="4"
              />
              <circle
                cx="145"
                cy="115"
                r="48"
                fill="none"
                stroke={accent}
                strokeOpacity="0.28"
                strokeWidth="2"
                strokeDasharray="6 5"
              />
              <text
                x="145"
                y="128"
                textAnchor="middle"
                fontSize="40"
                fontWeight="900"
                fill={accent}
              >
                M
              </text>
              <text
                x="145"
                y="40"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                className="fill-slate-700 dark:fill-slate-300"
              >
                3~ {fmt(state.voltageV, 0)} В · {fmt(state.currentA, 1)} А
              </text>

              {/* Выходной вал */}
              <line x1="207" y1="115" x2="340" y2="115" stroke="#94a3b8" strokeWidth="8" strokeLinecap="round" />
              <line x1="207" y1="115" x2="340" y2="115" stroke={accent} strokeWidth="2.5" strokeDasharray="8 6" />
              <circle
                cx="340"
                cy="115"
                r="14"
                className="fill-white dark:fill-slate-900"
                stroke={accent}
                strokeWidth="3.5"
              />
              {/* Стрелка момента */}
              <path
                d="M 318 82 A 38 38 0 0 1 368 96"
                fill="none"
                stroke={accent}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <polygon points="373,101 360,99 369,89" fill={accent} />
              <text
                x="340"
                y="62"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill={accent}
              >
                Момент
              </text>

              {/* Полукруглая шкала оборотов 0–3000 */}
              <path
                d={`M ${gaugeCx - 72} ${gaugeCy} A 72 72 0 0 1 ${gaugeCx + 72} ${gaugeCy}`}
                fill="none"
                stroke="#334155"
                strokeOpacity="0.35"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d={`M ${gaugeCx - 72} ${gaugeCy} A 72 72 0 0 1 ${gaugeCx + 72} ${gaugeCy}`}
                fill="none"
                stroke={accent}
                strokeOpacity="0.55"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <line
                x1={gaugeCx}
                y1={gaugeCy}
                x2={needleX}
                y2={needleY}
                stroke={calc.isStalled ? '#ef4444' : '#f59e0b'}
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle cx={gaugeCx} cy={gaugeCy} r="7" fill={accent} />
              <text x={gaugeCx - 78} y={gaugeCy + 20} textAnchor="middle" fontSize="11" className="fill-slate-500 dark:fill-slate-400">
                0
              </text>
              <text x={gaugeCx} y={gaugeCy - 84} textAnchor="middle" fontSize="11" className="fill-slate-500 dark:fill-slate-400">
                1500
              </text>
              <text x={gaugeCx + 80} y={gaugeCy + 20} textAnchor="middle" fontSize="11" className="fill-slate-500 dark:fill-slate-400">
                3000
              </text>
              <text
                x={gaugeCx}
                y={gaugeCy + 26}
                textAnchor="middle"
                fontSize="14"
                fontWeight="800"
                fill={accent}
              >
                {fmt(state.speedRpm, 0)} об/мин
              </text>

              {/* Правая карточка телеметрии без перекрытия */}
              <rect
                x="412"
                y="46"
                width="208"
                height="230"
                rx="14"
                className="fill-white dark:fill-slate-900"
                stroke="#334155"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              <text x="430" y="74" fontSize="11" fontWeight="800" className="fill-slate-500 dark:fill-slate-400">
                ТЕЛЕМЕТРИЯ ВАЛА
              </text>

              <text x="430" y="106" fontSize="12" className="fill-slate-500 dark:fill-slate-400">
                P_вх (сеть)
              </text>
              <text x="430" y="125" fontSize="15" fontWeight="800" className="fill-slate-900 dark:fill-slate-100">
                {fmt(calc.pIn, 1)} Вт
              </text>

              <text x="430" y="154" fontSize="12" className="fill-slate-500 dark:fill-slate-400">
                P_вала (мех.)
              </text>
              <text x="430" y="173" fontSize="15" fontWeight="800" fill={accent}>
                {fmt(calc.pOut, 1)} Вт
              </text>

              <text x="430" y="202" fontSize="12" className="fill-slate-500 dark:fill-slate-400">
                Момент на валу
              </text>
              <text x="430" y="221" fontSize="15" fontWeight="800" fill={accent}>
                {fmt(calc.torqueNm, 2)} Н·м
              </text>

              <text x="430" y="249" fontSize="12" className="fill-slate-500 dark:fill-slate-400">
                Скольжение (s)
              </text>
              <text x="598" y="249" textAnchor="end" fontSize="14" fontWeight="800" className="fill-slate-900 dark:fill-slate-100">
                {fmt(calc.slipPct, 2)} %
              </text>
            </svg>
          </div>

          <div className="inline-flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Статус:
            </span>
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                calc.isStalled
                  ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
              }`}
            >
              {calc.isStalled ? 'Заклинен (0 об/мин)' : 'Норма'}
            </span>
          </div>

          {calc.isStalled && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Скорость вала равна 0 об/мин: двигатель заклинен. Мощность на валу и момент показаны
                как нулевые; в реальности пусковой/заторможенный ток в разы превышает рабочий!
              </span>
            </div>
          )}
        </div>

        {/* Правая колонка — управление и результаты */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/50">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Управление
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Напряжение питания (В)
                </span>
                <input
                  type="number"
                  min={0.1}
                  step={1}
                  value={state.voltageV}
                  onChange={(e) =>
                    setState((s) => ({ ...s, voltageV: clamp(Number(e.target.value), 0.1) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Ток фазы (А)
                </span>
                <input
                  type="number"
                  min={0.1}
                  step={0.1}
                  value={state.currentA}
                  onChange={(e) =>
                    setState((s) => ({ ...s, currentA: clamp(Number(e.target.value), 0.1) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Коэфф. мощности (cos φ)
                </span>
                <input
                  type="number"
                  min={0.01}
                  max={1}
                  step={0.01}
                  value={state.powerFactor}
                  onChange={(e) =>
                    setState((s) => ({ ...s, powerFactor: clamp(Number(e.target.value), 0.01, 1) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  КПД (%)
                </span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  step={1}
                  value={state.efficiencyPct}
                  onChange={(e) =>
                    setState((s) => ({ ...s, efficiencyPct: clamp(Number(e.target.value), 1, 100) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Обороты вала (об/мин)
                </span>
                <input
                  type="number"
                  min={0}
                  step={10}
                  value={state.speedRpm}
                  onChange={(e) =>
                    setState((s) => ({ ...s, speedRpm: clamp(Number(e.target.value), 0) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Синхронная скорость (об/мин)
                </span>
                <input
                  type="number"
                  min={1}
                  step={10}
                  value={state.syncRpm}
                  onChange={(e) =>
                    setState((s) => ({ ...s, syncRpm: clamp(Number(e.target.value), 1) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Результаты расчёта
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Подводимая мощность
                </div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                  {fmt(calc.pIn)} Вт
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Мощность на валу
                </div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                  {fmt(calc.pOut)} Вт
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Крутящий момент
                </div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                  {fmt(calc.torqueNm)} Н·м
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Скольжение
                </div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                  {fmt(calc.slipPct, 2)} %
                </div>
              </div>
              <div className="col-span-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  КПД
                </span>
                <span className="text-sm font-black font-mono text-emerald-600 dark:text-emerald-400">
                  {fmt(calc.effShown, 1)} %
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-xs text-sky-900 dark:text-sky-200">
        <span className="font-extrabold">Формулы модели:</span>{' '}
        <code className="font-mono">P_вх = √3 × U × I × cos φ</code> ·{' '}
        <code className="font-mono">P_вала = P_вх × (η / 100)</code> ·{' '}
        <code className="font-mono">M = P_вала / (2π × n / 60)</code> ·{' '}
        <code className="font-mono">s = (n_синхр − n) / n_синхр × 100%</code>.
      </div>
    </div>
  );
};
