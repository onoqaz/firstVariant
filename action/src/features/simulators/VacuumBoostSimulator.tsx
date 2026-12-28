import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cloud, Gauge, RotateCcw } from 'lucide-react';

export type VacuumFault =
  | 'none'
  | 'intake-leak'
  | 'booster-torn'
  | 'pcv-stuck-open'
  | 'vnt-stuck-open'
  | 'clogged-exhaust';

export interface VacuumBoostState {
  engineType: 'na' | 'turbo';
  throttlePct: number;
  fault: VacuumFault;
  smokeTestOn: boolean;
  mityvacTest: boolean;
}

const DEFAULT_STATE: VacuumBoostState = {
  engineType: 'na',
  throttlePct: 0,
  fault: 'none',
  smokeTestOn: false,
  mityvacTest: false,
};

export interface VacuumBoostCalc {
  mapKpa: number;
  vacuumInHg: number;
  boostBar: number;
  mapVoltageV: number;
  stftPct: number;
  mityvacHolds: boolean;
  smokeLocation: string | null;
  status: 'ok' | 'warn' | 'fault';
  statusLabel: string;
  diagnosis: string;
}

export function calculateVacuumBoost(state: VacuumBoostState): VacuumBoostCalc {
  let mapKpa =
    state.engineType === 'na'
      ? 32 + (state.throttlePct / 100) * 66
      : 34 + (state.throttlePct / 100) * 176;

  let stftPct = 1;
  let mityvacHolds = true;
  let smokeLocation: string | null = null;
  let status: 'ok' | 'warn' | 'fault' = 'ok';
  let statusLabel =
    state.throttlePct < 15
      ? 'Разрежение на ХХ в норме'
      : state.engineType === 'turbo' && mapKpa > 110
        ? 'Наддув турбины в норме'
        : 'Наполнение в норме';
  let diagnosis =
    'Это эталон данной синтетической модели, не универсальный режим или допуск. Сравни MAP с местным BARO.';

  if (state.fault === 'intake-leak') {
    mapKpa = Math.min(98, mapKpa + (state.throttlePct < 30 ? 24 : 8));
    stftPct = state.throttlePct < 30 ? 22 : 6;
    smokeLocation = 'Гофра впуска / прокладка коллектора';
    status = 'fault';
    statusLabel = 'Подсос воздуха во впуск (бедная смесь P0171)';
    diagnosis =
      'В заданной модели MAP и коррекция увеличились. Локализованный отдельный архив поддерживает гипотезу утечки; один сигнал не доказывает деталь.';
  } else if (state.fault === 'booster-torn') {
    mapKpa = Math.min(96, mapKpa + 20);
    stftPct = 18;
    mityvacHolds = false;
    smokeLocation = null;
    status = 'fault';
    statusLabel = 'В модели нарушено усиление тормозов';
    diagnosis =
      'В отдельной записи не удерживается заданный резерв. Остановить эксплуатацию и передать квалифицированному специалисту; никакого реального допуска или отключения ветви.';
  } else if (state.fault === 'pcv-stuck-open') {
    mapKpa = Math.min(92, mapKpa + 16);
    stftPct = 15;
    smokeLocation = 'Клапан PCV / крышка маслозаливной горловины';
    status = 'warn';
    statusLabel = 'Заклинивший открытый клапан PCV';
    diagnosis =
      'В этой модели непредусмотренный поток PCV меняет MAP/STFT. Нужен независимый отчёт, не диагноз по крышке.';
  } else if (state.fault === 'vnt-stuck-open') {
    if (state.engineType === 'turbo' && state.throttlePct > 35) {
      mapKpa = Math.min(115, mapKpa * 0.58);
      status = 'fault';
      statusLabel = 'Недодув турбины (P0299) — утечка вакуума N75 / клин VNT';
      diagnosis =
        'В этом режиме ответ ниже синтетического эталона; сравни команду, источник и отклик. Не универсальная процедура.';
    } else {
      status = 'warn';
      statusLabel = 'Неисправность актуатора N75/VNT (проявится под нагрузкой)';
      diagnosis =
        'Выбери в модели другой режим для сопоставления архивов. Не выполняй процедуру на автомобиле.';
    }
    mityvacHolds = false;
    smokeLocation = 'Шланг клапана N75 / мембрана актуатора турбины';
  } else if (state.fault === 'clogged-exhaust') {
    if (state.throttlePct > 25) {
      mapKpa = Math.min(99, mapKpa + 32);
      status = 'fault';
      statusLabel = 'Забит катализатор / выпуск (противодавление)';
      diagnosis =
        'При большей условной нагрузке MAP меняется; ограниченный выпуск — одна гипотеза, нужен отдельный отчёт.';
    } else {
      mapKpa = Math.min(95, mapKpa + 8);
      status = 'warn';
      statusLabel = 'Повышенное противодавление на выпуске';
      diagnosis =
        'В модели отклонение сильнее в другом режиме; запись не определяет точную причину.';
    }
  }

  // Use one displayed MAP and explicit synthetic BARO for both relative scales.
  mapKpa = Math.round(mapKpa);
  const boostBar = Number(((mapKpa - 101.3) / 100).toFixed(2));
  const vacuumInHg = mapKpa < 101.3 ? Number(((101.3 - mapKpa) * 0.2953).toFixed(1)) : 0;
  const maxMap = state.engineType === 'turbo' ? 250 : 105;
  const mapVoltageV = Number((0.45 + (mapKpa / maxMap) * 4.25).toFixed(2));

  return {
    mapKpa: Math.round(mapKpa),
    vacuumInHg,
    boostBar,
    mapVoltageV,
    stftPct,
    mityvacHolds,
    smokeLocation,
    status,
    statusLabel,
    diagnosis,
  };
}

const PRESETS: { id: string; label: string; values: VacuumBoostState }[] = [
  { id: 'idle-ok', label: 'ХХ модели (32 кПа)', values: DEFAULT_STATE },
  {
    id: 'leak',
    label: 'Подсос впуска + дым',
    values: { ...DEFAULT_STATE, fault: 'intake-leak', smokeTestOn: true },
  },
  {
    id: 'booster',
    label: 'ВУТ: архив резерва',
    values: { ...DEFAULT_STATE, fault: 'booster-torn', mityvacTest: true },
  },
  {
    id: 'turbo-ok',
    label: 'Турбо наддув норма',
    values: {
      engineType: 'turbo',
      throttlePct: 80,
      fault: 'none',
      smokeTestOn: false,
      mityvacTest: false,
    },
  },
  {
    id: 'turbo-p0299',
    label: 'Недодув P0299 (N75/VNT)',
    values: {
      engineType: 'turbo',
      throttlePct: 80,
      fault: 'vnt-stuck-open',
      smokeTestOn: false,
      mityvacTest: true,
    },
  },
];

export interface VacuumBoostSimulatorProps {
  initialState?: Partial<VacuumBoostState>;
  compact?: boolean;
}

export const VacuumBoostSimulator: React.FC<VacuumBoostSimulatorProps> = ({ initialState }) => {
  const mergedInitial = useMemo(
    () => ({ ...DEFAULT_STATE, ...(initialState || {}) }),
    [initialState]
  );
  const [state, setState] = useState<VacuumBoostState>(mergedInitial);
  const calc = useMemo(() => calculateVacuumBoost(state), [state]);

  const clampedBar = Math.max(-1, Math.min(1.2, calc.boostBar));
  const needleDeg = clampedBar < 0 ? clampedBar * 120 : (clampedBar / 1.2) * 120;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-6 space-y-5">
      <p className="text-xs font-bold text-amber-700 dark:text-amber-300">Синтетические архивы, BARO 101,3 кПа. Тормозная ветвь: при жалобе прекратить эксплуатацию; эта модель не даёт допуска.</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setState(p.values)}
              className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-amber-500/15 dark:bg-slate-800 dark:hover:bg-amber-500/20 text-slate-700 dark:text-slate-200 transition-colors"
            >
              {p.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setState(mergedInitial)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Сброс
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'na', label: 'Атмосферный ДВС' },
                  { id: 'turbo', label: 'Турбонаддув (VNT)' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setState((s) => ({ ...s, engineType: m.id }))}
                  className={`px-3 py-2 rounded-lg text-xs font-extrabold border ${
                    state.engineType === m.id
                      ? 'bg-sky-600 text-white border-sky-500'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span>Открытие дросселя / нагрузка</span>
                <span className="font-mono text-sky-500">{state.throttlePct} %</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={state.throttlePct}
                onChange={(e) => setState((s) => ({ ...s, throttlePct: Number(e.target.value) }))}
                className="w-full accent-sky-500"
              />
            </label>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setState((s) => ({ ...s, smokeTestOn: !s.smokeTestOn }))}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold border ${
                  state.smokeTestOn
                    ? 'bg-violet-600 text-white border-violet-500'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Cloud className="w-3.5 h-3.5" />
                Дымогенератор
              </button>
              <button
                type="button"
                onClick={() => setState((s) => ({ ...s, mityvacTest: !s.mityvacTest }))}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-extrabold border ${
                  state.mityvacTest
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                <Gauge className="w-3.5 h-3.5" />
                Архив удержания
              </button>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Неисправность системы
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'none', label: 'Эталон модели' },
                  { id: 'intake-leak', label: 'Подсос на впуске' },
                  { id: 'booster-torn', label: 'Сценарий отказа ВУТ' },
                  { id: 'pcv-stuck-open', label: 'Заклинил PCV' },
                  { id: 'vnt-stuck-open', label: 'Утечка N75 / VNT' },
                  { id: 'clogged-exhaust', label: 'Забит катализатор' },
                ] as { id: VacuumFault; label: string }[]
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
              <div className="text-[11px] font-bold text-slate-400">MAP (абс.)</div>
              <div className="text-lg font-black font-mono text-sky-400">{calc.mapKpa} кПа</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Относительная шкала</div>
              <div className="text-lg font-black font-mono text-emerald-400">
                {calc.boostBar >= 0 ? `+${calc.boostBar} бар` : `−${calc.vacuumInHg} inHg`}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Сигнал MAP</div>
              <div className="text-lg font-black font-mono text-amber-400">{calc.mapVoltageV} В</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Коррекция STFT</div>
              <div
                className={`text-lg font-black font-mono ${
                  Math.abs(calc.stftPct) > 10 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {calc.stftPct > 0 ? `+${calc.stftPct}%` : `${calc.stftPct}%`}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 flex flex-col items-center justify-center">
              <svg viewBox="0 0 220 140" className="w-52 h-32">
                <path
                  d="M 30 120 A 80 80 0 0 1 190 120"
                  fill="none"
                  stroke="#334155"
                  strokeWidth="12"
                  strokeLinecap="round"
                />
                <path
                  d="M 30 120 A 80 80 0 0 1 110 40"
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <path
                  d="M 110 40 A 80 80 0 0 1 190 120"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <g transform={`translate(110, 120) rotate(${needleDeg})`}>
                  <line x1="0" y1="0" x2="0" y2="-66" stroke="#f43f5e" strokeWidth="3" />
                  <circle r="6" fill="#e2e8f0" />
                </g>
                <text x="18" y="136" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                  −1.0 бар
                </text>
                <text x="98" y="28" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                  0 бар
                </text>
                <text x="160" y="136" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                  +1.2 бар
                </text>
              </svg>
              <div className="text-xs font-mono text-slate-300">
                Отн. давление:{' '}
                <strong>{calc.boostBar >= 0 ? `+${calc.boostBar}` : calc.boostBar} бар</strong>
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2.5 text-xs">
              <div className="font-extrabold text-slate-700 dark:text-slate-200">
                Показания диагностических приборов
              </div>
              <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="font-bold text-violet-600 dark:text-violet-400">Архив дымовой проверки:</div>
                <div className="mt-0.5 text-slate-600 dark:text-slate-300">
                  {!state.smokeTestOn
                    ? 'Запись не открыта.'
                    : calc.smokeLocation
                      ? `Обнаружен выход дыма: ${calc.smokeLocation}!`
                      : 'Выход дыма не обнаружен в условиях этого архива; герметичность всех ветвей не доказана.'}
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="font-bold text-amber-600 dark:text-amber-400">
                  Архив удержания разрежения:
                </div>
                <div className="mt-0.5 text-slate-600 dark:text-slate-300">
                  {!state.mityvacTest
                    ? 'Запись не открыта.'
                    : calc.mityvacHolds
                      ? 'В заданных условиях удержание соответствует условному пределу; это не допуск.'
                      : 'В архиве резерв не удерживается; причина не локализована.'}
                </div>
              </div>
            </div>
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
