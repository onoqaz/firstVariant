import React, { useMemo, useState } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

const COPPER_RESISTIVITY = 1.7241e-8; // Ом·м при 20 °C

export interface CircuitState {
  batteryV: number;
  fuseRatingA: number;
  loadResistanceOhm: number;
  wireLengthM: number;
  wireAreaMm2: number;
  switchOn: boolean;
}

const DEFAULT_STATE: CircuitState = {
  batteryV: 12.6,
  fuseRatingA: 10,
  loadResistanceOhm: 2.4,
  wireLengthM: 3,
  wireAreaMm2: 1.5,
  switchOn: true,
};

type Preset = {
  id: string;
  label: string;
  values: CircuitState;
};

const PRESETS: Preset[] = [
  { id: 'normal', label: 'Штатная лампа', values: DEFAULT_STATE },
  {
    id: 'thin-wire',
    label: 'Тонкий провод 0.5 мм²',
    values: { ...DEFAULT_STATE, wireLengthM: 6, wireAreaMm2: 0.5 },
  },
  {
    id: 'overload',
    label: 'Перегрузка > 10 А',
    values: { ...DEFAULT_STATE, loadResistanceOhm: 1.0 },
  },
  {
    id: 'short',
    label: 'КЗ нагрузки (0.02 Ом)',
    values: { ...DEFAULT_STATE, loadResistanceOhm: 0.02 },
  },
];

type CircuitStatus = 'normal' | 'open' | 'blown-short' | 'blown-overcurrent';

function fmt(val: number, digits = 4): string {
  if (!Number.isFinite(val)) return '0';
  return Number(val.toFixed(digits)).toLocaleString('ru-RU', {
    maximumFractionDigits: digits,
  });
}

function safeNumber(raw: string, min: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, n);
}

export interface AutomotiveCircuitSimulatorProps {
  initialState?: Partial<CircuitState>;
  compact?: boolean;
}

export const AutomotiveCircuitSimulator: React.FC<AutomotiveCircuitSimulatorProps> = ({
  initialState,
}) => {
  const mergedInitial = useMemo(
    () => ({ ...DEFAULT_STATE, ...(initialState || {}) }),
    [initialState]
  );
  const [state, setState] = useState<CircuitState>(mergedInitial);

  const calc = useMemo(() => {
    const safeArea = Math.max(0.05, state.wireAreaMm2);
    const safeFuse = Math.max(0.1, state.fuseRatingA);
    const rWire = (COPPER_RESISTIVITY * 2 * state.wireLengthM * 1e6) / safeArea;

    if (!state.switchOn) {
      return {
        status: 'open' as CircuitStatus,
        statusLabel: 'Разомкнуто',
        rWire,
        loadCurrentA: 0,
        prospectiveCurrentA: 0,
        loadVoltageV: 0,
        wireDropV: 0,
        wireLossW: 0,
        fuseLoadPct: 0,
        message: 'Выключатель разомкнут: цепь разорвана, ток не течёт.',
      };
    }

    if (state.loadResistanceOhm <= 0.05) {
      return {
        status: 'blown-short' as CircuitStatus,
        statusLabel: 'Предохранитель перегорел (КЗ)',
        rWire,
        loadCurrentA: 0,
        prospectiveCurrentA: 0,
        loadVoltageV: 0,
        wireDropV: 0,
        wireLossW: 0,
        fuseLoadPct: 100,
        message:
          'Обнаружено короткое замыкание на нагрузке (≤ 0.05 Ом). Считается, что предохранитель перегорает мгновенно; бесконечный ток не отображается.',
      };
    }

    const totalR = rWire + state.loadResistanceOhm;
    const iProspective = totalR > 0 ? state.batteryV / totalR : 0;

    if (iProspective > safeFuse) {
      return {
        status: 'blown-overcurrent' as CircuitStatus,
        statusLabel: 'Предохранитель перегорел (перегрузка)',
        rWire,
        loadCurrentA: 0,
        prospectiveCurrentA: iProspective,
        loadVoltageV: 0,
        wireDropV: 0,
        wireLossW: 0,
        fuseLoadPct: (iProspective / safeFuse) * 100,
        message:
          'Расчётный ток превышает номинал предохранителя — предохранитель перегорает и размыкает цепь.',
      };
    }

    const wireDropV = iProspective * rWire;
    const loadVoltageV = Math.max(0, state.batteryV - wireDropV);
    const wireLossW = iProspective * iProspective * rWire;
    const fuseLoadPct = (iProspective / safeFuse) * 100;

    return {
      status: 'normal' as CircuitStatus,
      statusLabel: 'Норма',
      rWire,
      loadCurrentA: iProspective,
      prospectiveCurrentA: iProspective,
      loadVoltageV,
      wireDropV,
      wireLossW,
      fuseLoadPct,
      message: '',
    };
  }, [state]);

  const isEnergized = calc.status === 'normal';
  const isBlown = calc.status === 'blown-short' || calc.status === 'blown-overcurrent';
  const isOpen = calc.status === 'open';

  const statusBadgeClass = isEnergized
    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
    : isOpen
      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40'
      : 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40';

  const activeStroke = isEnergized ? '#06b6d4' : '#64748b';
  const lampGlowOpacity = isEnergized
    ? Math.min(0.65, Math.max(0.15, calc.loadVoltageV / Math.max(1, state.batteryV) * 0.6))
    : 0;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            Автомобильная цепь
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            АКБ, предохранитель, выключатель, медный провод туда-обратно и лампа-нагрузка. Оцените
            падение напряжения и защиту цепи.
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

      {/* Быстрые пресеты */}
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
        {/* Левая колонка — SVG-схема */}
        <div className="xl:col-span-7 flex flex-col gap-3">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
            <svg viewBox="0 0 640 310" className="w-full h-auto" role="img" aria-label="Схема автомобильной цепи">
              <defs>
                <radialGradient id="autoLampGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#facc15" stopOpacity={lampGlowOpacity} />
                  <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Нижняя обратная линия (масса) */}
              <polyline
                points="100,200 100,248 530,248 530,190"
                fill="none"
                stroke={activeStroke}
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              {/* Верхняя плюсовая линия до предохранителя */}
              <polyline
                points="100,120 100,76 170,76"
                fill="none"
                stroke={isOpen ? '#64748b' : '#06b6d4'}
                strokeWidth="3.5"
                strokeLinejoin="round"
              />
              {/* Линия между предохранителем и выключателем */}
              <line
                x1="244"
                y1="76"
                x2="346"
                y2="76"
                stroke={isBlown || isOpen ? '#64748b' : '#06b6d4'}
                strokeWidth="3.5"
              />
              {/* Стрелка тока */}
              {isEnergized && (
                <polygon points="299,76 289,70 289,82" fill="#06b6d4" />
              )}
              {/* Линия от выключателя к лампе */}
              <polyline
                points="414,76 530,76 530,130"
                fill="none"
                stroke={activeStroke}
                strokeWidth="3.5"
                strokeLinejoin="round"
              />

              {/* Символ АКБ */}
              <line x1="76" y1="146" x2="124" y2="146" stroke="#ef4444" strokeWidth="4" />
              <line x1="88" y1="158" x2="112" y2="158" stroke="#94a3b8" strokeWidth="4" />
              <line x1="76" y1="170" x2="124" y2="170" stroke="#ef4444" strokeWidth="4" />
              <line x1="88" y1="182" x2="112" y2="182" stroke="#94a3b8" strokeWidth="4" />
              <line x1="100" y1="120" x2="100" y2="146" stroke="#64748b" strokeWidth="3.5" />
              <line x1="100" y1="182" x2="100" y2="200" stroke="#64748b" strokeWidth="3.5" />
              <text x="114" y="138" fontSize="13" fontWeight="700" fill="#ef4444">+</text>
              <text x="114" y="198" fontSize="14" fontWeight="700" fill="#94a3b8">−</text>
              <text x="58" y="160" textAnchor="end" fontSize="13" fontWeight="700" fill="#f8fafc" className="fill-slate-800 dark:fill-slate-100">
                АКБ
              </text>
              <text x="58" y="178" textAnchor="end" fontSize="12" className="fill-slate-600 dark:fill-slate-400">
                {fmt(state.batteryV, 1)} В
              </text>

              {/* Предохранитель */}
              <rect
                x="170"
                y="58"
                width="74"
                height="36"
                rx="6"
                className="fill-white dark:fill-slate-900"
                stroke={isBlown ? '#ef4444' : isEnergized ? '#06b6d4' : '#64748b'}
                strokeWidth="3"
              />
              {!isBlown ? (
                <line
                  x1="178"
                  y1="76"
                  x2="236"
                  y2="76"
                  stroke={isEnergized ? '#06b6d4' : '#94a3b8'}
                  strokeWidth="2.5"
                />
              ) : (
                <>
                  <line x1="178" y1="88" x2="236" y2="64" stroke="#ef4444" strokeWidth="3" />
                  <text x="207" y="42" textAnchor="middle" fontSize="14" fontWeight="900" fill="#ef4444">
                    ✕
                  </text>
                </>
              )}
              <text x="207" y="112" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-slate-700 dark:fill-slate-200">
                Пред {fmt(state.fuseRatingA, 1)} А
              </text>

              {/* Выключатель */}
              <circle cx="346" cy="76" r="5" fill={isOpen ? '#64748b' : '#06b6d4'} />
              <circle cx="414" cy="76" r="5" fill={activeStroke} />
              <line
                x1="346"
                y1="76"
                x2={state.switchOn ? '414' : '405'}
                y2={state.switchOn ? '76' : '46'}
                stroke={state.switchOn ? activeStroke : '#f59e0b'}
                strokeWidth="4"
                strokeLinecap="round"
              />
              <text x="380" y="112" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-slate-700 dark:fill-slate-200">
                Выключатель
              </text>
              {isOpen && (
                <text x="380" y="34" textAnchor="middle" fontSize="12" fontWeight="800" fill="#f59e0b">
                  Разомкнуто
                </text>
              )}

              {/* Лампа-нагрузка */}
              {isEnergized && (
                <circle cx="530" cy="160" r="58" fill="url(#autoLampGlow)" />
              )}
              <circle
                cx="530"
                cy="160"
                r="30"
                className="fill-white dark:fill-slate-900"
                stroke={
                  calc.status === 'blown-short'
                    ? '#ef4444'
                    : isEnergized
                      ? '#eab308'
                      : '#64748b'
                }
                strokeWidth="3.5"
              />
              <line
                x1="510"
                y1="140"
                x2="550"
                y2="180"
                stroke={isEnergized ? '#eab308' : '#64748b'}
                strokeWidth="3"
              />
              <line
                x1="550"
                y1="140"
                x2="510"
                y2="180"
                stroke={isEnergized ? '#eab308' : '#64748b'}
                strokeWidth="3"
              />
              <text x="530" y="118" textAnchor="middle" fontSize="12" fontWeight="700" className="fill-slate-700 dark:fill-slate-200">
                Лампа ({fmt(state.loadResistanceOhm, 2)} Ом)
              </text>

              {/* Разнесённые подписи без наложения */}
              <text
                x="530"
                y="222"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                className="fill-slate-800 dark:fill-slate-100"
              >
                {isBlown
                  ? 'Предохранитель перегорел'
                  : isOpen
                    ? 'Нет тока (обрыв)'
                    : `Нагрузка: ${fmt(calc.loadVoltageV, 2)} В / ${fmt(calc.loadCurrentA, 2)} А`}
              </text>
              <text
                x="315"
                y="272"
                textAnchor="middle"
                fontSize="12"
                fontWeight="700"
                fill={calc.wireDropV > 0.5 ? '#f59e0b' : '#06b6d4'}
              >
                Провод туда-обратно: R = {fmt(calc.rWire, 4)} Ом · ΔU = {fmt(calc.wireDropV, 3)} В
              </text>
              <text
                x="315"
                y="291"
                textAnchor="middle"
                fontSize="11"
                className="fill-slate-500 dark:fill-slate-400"
              >
                Длина в 1 сторону: {fmt(state.wireLengthM, 1)} м · Сечение: {fmt(state.wireAreaMm2, 1)} мм²
              </text>
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Статус:
              </span>
              <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${statusBadgeClass}`}>
                {calc.statusLabel}
              </span>
            </div>
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              R_провода = {fmt(calc.rWire, 4)} Ом
            </div>
          </div>

          {calc.message && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 ${
                isBlown
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{calc.message}</span>
            </div>
          )}
        </div>

        {/* Правая колонка — управление и расчёты */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/50">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Управление
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Напряжение АКБ (В)
                </span>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={state.batteryV}
                  onChange={(e) =>
                    setState((s) => ({ ...s, batteryV: safeNumber(e.target.value, 0) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Номинал предохранителя (А)
                </span>
                <input
                  type="number"
                  min={0.1}
                  step={1}
                  value={state.fuseRatingA}
                  onChange={(e) =>
                    setState((s) => ({ ...s, fuseRatingA: safeNumber(e.target.value, 0.1) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Сопротивление нагрузки (Ом)
                </span>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={state.loadResistanceOhm}
                  onChange={(e) =>
                    setState((s) => ({ ...s, loadResistanceOhm: safeNumber(e.target.value, 0) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Длина провода в 1 сторону (м)
                </span>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={state.wireLengthM}
                  onChange={(e) =>
                    setState((s) => ({ ...s, wireLengthM: safeNumber(e.target.value, 0) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Сечение провода (мм²)
                </span>
                <input
                  type="number"
                  min={0.1}
                  step={0.1}
                  value={state.wireAreaMm2}
                  onChange={(e) =>
                    setState((s) => ({ ...s, wireAreaMm2: safeNumber(e.target.value, 0.1) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="flex items-center gap-2.5 pt-5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={state.switchOn}
                  onChange={(e) => setState((s) => ({ ...s, switchOn: e.target.checked }))}
                  className="w-4 h-4 rounded accent-amber-500"
                />
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Выключатель замкнут
                </span>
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
                  Ток нагрузки
                </div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                  {fmt(calc.loadCurrentA)} А
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Напряжение нагрузки
                </div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                  {fmt(calc.loadVoltageV)} В
                </div>
              </div>

              {calc.status === 'blown-overcurrent' ? (
                <>
                  <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30">
                    <div className="text-[11px] font-bold uppercase text-rose-600 dark:text-rose-400">
                      Расчётный ток (до обрыва)
                    </div>
                    <div className="text-sm font-black font-mono text-rose-700 dark:text-rose-300 mt-0.5">
                      {fmt(calc.prospectiveCurrentA)} А
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30">
                    <div className="text-[11px] font-bold uppercase text-rose-600 dark:text-rose-400">
                      Номинал предохранителя
                    </div>
                    <div className="text-sm font-black font-mono text-rose-700 dark:text-rose-300 mt-0.5">
                      {fmt(state.fuseRatingA, 1)} А
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Падение ΔU в проводе
                    </div>
                    <div className="text-sm font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                      {fmt(calc.wireDropV)} В
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                      Потери в проводе
                    </div>
                    <div className="text-sm font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                      {fmt(calc.wireLossW)} Вт
                    </div>
                  </div>
                  {isEnergized && (
                    <div className="col-span-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                        Загрузка предохранителя
                      </span>
                      <span
                        className={`text-sm font-black font-mono ${
                          calc.fuseLoadPct > 80
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {fmt(calc.fuseLoadPct, 2)} %
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
        <span className="font-extrabold">Допущения модели:</span> предохранитель перегорает строго
        выше номинала. Нагрев провода, внутреннее сопротивление АКБ и время-токовые кривые
        предохранителя не моделируются. Удельное сопротивление меди принято при 20 °C (
        <code className="font-mono">ρ = 1.7241 × 10⁻⁸ Ом·м</code>).
      </div>
    </div>
  );
};
