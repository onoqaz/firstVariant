import React, { useMemo, useState } from 'react';
import { AlertTriangle, Info, RotateCcw } from 'lucide-react';

export interface RelayState {
  controlOn: boolean;
  coilVoltageV: number;
  coilResistanceOhm: number;
  pickupVoltageV: number;
  loadSupplyV: number;
  loadResistanceOhm: number;
}

const DEFAULT_STATE: RelayState = {
  controlOn: true,
  coilVoltageV: 12,
  coilResistanceOhm: 100,
  pickupVoltageV: 9,
  loadSupplyV: 12,
  loadResistanceOhm: 24,
};

const PRESETS: { id: string; label: string; values: RelayState }[] = [
  { id: 'normal', label: 'Норма 12 В', values: DEFAULT_STATE },
  {
    id: 'low-pickup',
    label: 'Просадка ниже порога (7.5 В)',
    values: { ...DEFAULT_STATE, coilVoltageV: 7.5 },
  },
  {
    id: 'coil-short',
    label: 'КЗ катушки (0 Ом)',
    values: { ...DEFAULT_STATE, coilResistanceOhm: 0 },
  },
  {
    id: 'load-short',
    label: 'КЗ нагрузки (0 Ом)',
    values: { ...DEFAULT_STATE, loadResistanceOhm: 0 },
  },
];

type RelayStatus = 'normal' | 'open-off' | 'open-pickup' | 'short-coil' | 'short-load';

function fmt(val: number, digits = 4): string {
  if (!Number.isFinite(val)) return '0';
  return Number(val.toFixed(digits)).toLocaleString('ru-RU', {
    maximumFractionDigits: digits,
  });
}

function safeMin(raw: string, min: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, n);
}

export interface RelaySimulatorProps {
  initialState?: Partial<RelayState>;
  compact?: boolean;
}

export const RelaySimulator: React.FC<RelaySimulatorProps> = ({ initialState }) => {
  const mergedInitial = useMemo(
    () => ({ ...DEFAULT_STATE, ...(initialState || {}) }),
    [initialState]
  );
  const [state, setState] = useState<RelayState>(mergedInitial);

  const calc = useMemo(() => {
    if (!state.controlOn) {
      return {
        status: 'open-off' as RelayStatus,
        statusLabel: 'Разомкнуто',
        coilCurrentA: 0,
        coilPowerW: 0,
        contactsClosed: false,
        loadCurrentA: 0,
        loadPowerW: 0,
        message: 'Управляющий сигнал выключен: обмотка обесточена, контакты 30–87 разомкнуты.',
      };
    }

    if (state.coilResistanceOhm <= 0) {
      return {
        status: 'short-coil' as RelayStatus,
        statusLabel: 'КЗ катушки (0 Ом)',
        coilCurrentA: 0,
        coilPowerW: 0,
        contactsClosed: false,
        loadCurrentA: 0,
        loadPowerW: 0,
        message:
          'Короткое замыкание обмотки реле (0 Ом). Модель фиксирует аварию без вывода бесконечного тока; контакты остаются разомкнутыми.',
      };
    }

    const coilCurrentA = state.coilVoltageV / state.coilResistanceOhm;
    const coilPowerW = coilCurrentA * state.coilVoltageV;

    if (state.coilVoltageV < state.pickupVoltageV) {
      return {
        status: 'open-pickup' as RelayStatus,
        statusLabel: 'Разомкнуто (ниже порога)',
        coilCurrentA,
        coilPowerW,
        contactsClosed: false,
        loadCurrentA: 0,
        loadPowerW: 0,
        message:
          'Напряжение на катушке ниже порога срабатывания: магнитного поля недостаточно, контакты 30–87 остаются разомкнутыми.',
      };
    }

    if (state.loadResistanceOhm <= 0) {
      return {
        status: 'short-load' as RelayStatus,
        statusLabel: 'КЗ нагрузки (0 Ом)',
        coilCurrentA,
        coilPowerW,
        contactsClosed: true,
        loadCurrentA: 0,
        loadPowerW: 0,
        message:
          'Контакты 30–87 замкнулись на короткое замыкание (0 Ом). Немедленно нужен предохранитель на линии 30!',
      };
    }

    const loadCurrentA = state.loadSupplyV / state.loadResistanceOhm;
    const loadPowerW = loadCurrentA * state.loadSupplyV;

    return {
      status: 'normal' as RelayStatus,
      statusLabel: 'Норма (контакты замкнуты)',
      coilCurrentA,
      coilPowerW,
      contactsClosed: true,
      loadCurrentA,
      loadPowerW,
      message: '',
    };
  }, [state]);

  const isCoilActive =
    state.controlOn && state.coilResistanceOhm > 0 && state.coilVoltageV > 0;
  const isLoadActive = calc.status === 'normal';
  const isShort = calc.status === 'short-coil' || calc.status === 'short-load';

  const statusBadgeClass = isLoadActive
    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40'
    : isShort
      ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/40'
      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/40';

  const coilColor =
    calc.status === 'short-coil' ? '#ef4444' : isCoilActive ? '#06b6d4' : '#64748b';
  const loadWireColor =
    calc.status === 'short-load' ? '#ef4444' : isLoadActive ? '#06b6d4' : '#64748b';

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-6 space-y-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-slate-100">
            Автомобильное реле (обмотка 85–86 → контакт 30–87)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">
            Слабый управляющий ток намагничивает обмотку и замыкает отдельный силовой контакт для
            нагрузки.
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
        {/* SVG-схема */}
        <div className="xl:col-span-7 flex flex-col gap-3">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3">
            <svg viewBox="0 0 640 310" className="w-full h-auto" role="img" aria-label="Схема реле">
              <defs>
                <radialGradient id="relayLampGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#facc15" stopOpacity={isLoadActive ? 0.55 : 0} />
                  <stop offset="100%" stopColor="#facc15" stopOpacity="0" />
                </radialGradient>
              </defs>

              {/* Рамка корпуса реле */}
              <rect
                x="156"
                y="42"
                width="268"
                height="226"
                rx="16"
                fill="none"
                stroke="#64748b"
                strokeOpacity="0.4"
                strokeWidth="2"
                strokeDasharray="6 6"
              />
              <text x="290" y="64" textAnchor="middle" fontSize="11" fontWeight="800" className="fill-slate-500 dark:fill-slate-400">
                КОРПУС РЕЛЕ (4-PIN)
              </text>

              {/* ЛЕВЫЙ КОНТУР: УПРАВЛЕНИЕ */}
              <polyline
                points="68,125 68,94 212,94 212,118"
                fill="none"
                stroke={coilColor}
                strokeWidth="3.5"
              />
              <polyline
                points="68,185 68,226 212,226 212,196"
                fill="none"
                stroke={coilColor}
                strokeWidth="3.5"
              />

              {/* Источник U_упр */}
              <line x1="48" y1="145" x2="88" y2="145" stroke="#ef4444" strokeWidth="3.5" />
              <line x1="58" y1="158" x2="78" y2="158" stroke="#94a3b8" strokeWidth="3.5" />
              <line x1="48" y1="171" x2="88" y2="171" stroke="#ef4444" strokeWidth="3.5" />
              <line x1="58" y1="184" x2="78" y2="184" stroke="#94a3b8" strokeWidth="3.5" />
              <line x1="68" y1="125" x2="68" y2="145" stroke="#64748b" strokeWidth="3" />
              <text x="68" y="252" textAnchor="middle" fontSize="11.5" fontWeight="700" className="fill-slate-700 dark:fill-slate-300">
                U_упр = {state.controlOn ? `${fmt(state.coilVoltageV, 1)} В` : 'ВЫКЛ'}
              </text>

              {/* Катушка 85-86 */}
              <rect
                x="182"
                y="118"
                width="60"
                height="78"
                rx="8"
                className="fill-white dark:fill-slate-900"
                stroke={coilColor}
                strokeWidth="3.5"
              />
              <path
                d="M 192 134 C 204 134, 204 146, 212 146 C 220 146, 220 158, 212 158 C 204 158, 204 170, 212 170 C 220 170, 220 182, 232 182"
                fill="none"
                stroke={coilColor}
                strokeWidth="2.5"
              />
              <text x="172" y="108" textAnchor="end" fontSize="11" fontWeight="700" className="fill-slate-500 dark:fill-slate-400">
                86
              </text>
              <text x="172" y="218" textAnchor="end" fontSize="11" fontWeight="700" className="fill-slate-500 dark:fill-slate-400">
                85
              </text>
              <text x="212" y="246" textAnchor="middle" fontSize="11" fontWeight="700" className="fill-slate-700 dark:fill-slate-300">
                Катушка
              </text>
              <text x="212" y="261" textAnchor="middle" fontSize="10.5" className="fill-slate-500 dark:fill-slate-400">
                {fmt(state.coilResistanceOhm, 0)} Ом
              </text>

              {/* Пунктирная магнитная связь */}
              <line
                x1="242"
                y1="156"
                x2="338"
                y2="156"
                stroke={calc.contactsClosed ? '#06b6d4' : '#64748b'}
                strokeWidth="2.5"
                strokeDasharray="6 5"
              />

              {/* ПРАВЫЙ КОНТУР: СИЛОВАЯ ЦЕПЬ */}
              <polyline
                points="342,94 342,126"
                fill="none"
                stroke={loadWireColor}
                strokeWidth="3.5"
              />
              <polyline
                points="342,190 342,226 560,226 560,186"
                fill="none"
                stroke={loadWireColor}
                strokeWidth="3.5"
              />
              <polyline
                points="342,94 560,94 560,126"
                fill="none"
                stroke={loadWireColor}
                strokeWidth="3.5"
              />
              {isLoadActive && (
                <polygon points="468,94 456,88 456,100" fill="#06b6d4" />
              )}

              {/* Контакт 30-87 */}
              <circle cx="342" cy="190" r="5" fill={loadWireColor} />
              <circle cx="342" cy="126" r="5" fill={loadWireColor} />
              <line
                x1="342"
                y1="190"
                x2={calc.contactsClosed ? '342' : '372'}
                y2={calc.contactsClosed ? '126' : '134'}
                stroke={calc.contactsClosed ? loadWireColor : '#f59e0b'}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <text x="328" y="120" textAnchor="end" fontSize="11" fontWeight="700" className="fill-slate-500 dark:fill-slate-400">
                87
              </text>
              <text x="328" y="206" textAnchor="end" fontSize="11" fontWeight="700" className="fill-slate-500 dark:fill-slate-400">
                30
              </text>
              <text
                x="358"
                y="174"
                fontSize="11"
                fontWeight="800"
                fill={calc.contactsClosed ? '#06b6d4' : '#f59e0b'}
              >
                {calc.contactsClosed ? 'Замкнут' : 'Разомкнут'}
              </text>

              {/* Источник U_сил */}
              <line x1="432" y1="208" x2="432" y2="244" stroke="#ef4444" strokeWidth="3.5" />
              <line x1="444" y1="216" x2="444" y2="236" stroke="#94a3b8" strokeWidth="3.5" />
              <text x="438" y="264" textAnchor="middle" fontSize="11.5" fontWeight="700" className="fill-slate-700 dark:fill-slate-300">
                U_сил = {fmt(state.loadSupplyV, 1)} В
              </text>

              {/* Лампа-нагрузка */}
              {isLoadActive && <circle cx="560" cy="156" r="54" fill="url(#relayLampGlow)" />}
              <circle
                cx="560"
                cy="156"
                r="28"
                className="fill-white dark:fill-slate-900"
                stroke={
                  calc.status === 'short-load'
                    ? '#ef4444'
                    : isLoadActive
                      ? '#eab308'
                      : '#64748b'
                }
                strokeWidth="3.5"
              />
              <line
                x1="542"
                y1="138"
                x2="578"
                y2="174"
                stroke={isLoadActive ? '#eab308' : '#64748b'}
                strokeWidth="3"
              />
              <line
                x1="578"
                y1="138"
                x2="542"
                y2="174"
                stroke={isLoadActive ? '#eab308' : '#64748b'}
                strokeWidth="3"
              />
              <text x="560" y="114" textAnchor="middle" fontSize="11.5" fontWeight="700" className="fill-slate-700 dark:fill-slate-300">
                Нагрузка
              </text>
              <text
                x="560"
                y="214"
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="800"
                fill={calc.status === 'short-load' ? '#ef4444' : loadWireColor}
              >
                {calc.status === 'short-load'
                  ? 'КЗ!'
                  : `I = ${fmt(calc.loadCurrentA, 2)} А`}
              </text>
            </svg>
          </div>

          <div className="inline-flex items-center gap-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Статус:
            </span>
            <span className={`px-3 py-1 rounded-full text-xs font-extrabold border ${statusBadgeClass}`}>
              {calc.statusLabel}
            </span>
          </div>

          {calc.message && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium flex items-start gap-2 ${
                isShort
                  ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-800 dark:text-amber-300'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{calc.message}</span>
            </div>
          )}
        </div>

        {/* Правая колонка */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3 bg-slate-50/70 dark:bg-slate-950/50">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Управление
            </div>
            <label className="flex items-center gap-2.5 pb-1 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={state.controlOn}
                onChange={(e) => setState((s) => ({ ...s, controlOn: e.target.checked }))}
                className="w-4 h-4 rounded accent-amber-500"
              />
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Управляющий сигнал включён
              </span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Напряжение катушки (В)
                </span>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={state.coilVoltageV}
                  onChange={(e) =>
                    setState((s) => ({ ...s, coilVoltageV: safeMin(e.target.value, 0) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Сопротивление катушки (Ом)
                </span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={state.coilResistanceOhm}
                  onChange={(e) =>
                    setState((s) => ({ ...s, coilResistanceOhm: safeMin(e.target.value, 0) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Порог срабатывания (В)
                </span>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={state.pickupVoltageV}
                  onChange={(e) =>
                    setState((s) => ({ ...s, pickupVoltageV: safeMin(e.target.value, 0) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Напряжение силовой цепи (В)
                </span>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={state.loadSupplyV}
                  onChange={(e) =>
                    setState((s) => ({ ...s, loadSupplyV: safeMin(e.target.value, 0) }))
                  }
                  className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/50"
                />
              </label>

              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Сопротивление нагрузки (Ом)
                </span>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={state.loadResistanceOhm}
                  onChange={(e) =>
                    setState((s) => ({ ...s, loadResistanceOhm: safeMin(e.target.value, 0) }))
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
                  Ток катушки
                </div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                  {fmt(calc.coilCurrentA)} А
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                <div className="text-[11px] font-bold uppercase text-slate-500 dark:text-slate-400">
                  Мощность катушки
                </div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                  {fmt(calc.coilPowerW)} Вт
                </div>
              </div>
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
                  Мощность нагрузки
                </div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-slate-100 mt-0.5">
                  {fmt(calc.loadPowerW)} Вт
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-3 text-xs text-indigo-900 dark:text-indigo-200 flex items-start gap-2">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          <span className="font-extrabold">Памятка про защитный диод:</span> при выключении обмотки
          реле возникает всплеск ЭДС самоиндукции (до сотен вольт). На реальных автомобильных реле,
          управляемых ЭБУ, параллельно выводам 85–86 ставят демпферный резистор или диод (соблюдая
          полярность!).
        </span>
      </div>
    </div>
  );
};
