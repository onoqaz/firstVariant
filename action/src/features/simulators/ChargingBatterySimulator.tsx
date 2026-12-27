import React, { useMemo, useState } from 'react';
import { AlertTriangle, BatteryCharging, CheckCircle2, RotateCcw } from 'lucide-react';

export type ChargingFault =
  | 'none'
  | 'diode-short'
  | 'worn-brushes'
  | 'oxidized-bplus'
  | 'parasitic-bcm'
  | '24v-imbalance';

export interface ChargingBatteryState {
  systemV: '12v' | '24v';
  engineRunning: boolean;
  socPct: number;
  tempC: number;
  loadA: number;
  fuseRatingA: 5 | 10 | 15 | 20 | 30;
  fault: ChargingFault;
}

const DEFAULT_STATE: ChargingBatteryState = {
  systemV: '12v',
  engineRunning: true,
  socPct: 80,
  tempC: 20,
  loadA: 15,
  fuseRatingA: 10,
  fault: 'none',
};

// Fictional resistances, not a conversion chart for vehicle fuses.
const FUSE_SHUNT_MOHM: Record<5 | 10 | 15 | 20 | 30, number> = {
  5: 19.0,
  10: 8.5,
  15: 5.5,
  20: 4.1,
  30: 2.6,
};

export interface ChargingBatteryCalc {
  batteryVoltageV: number;
  batteryAV: number;
  batteryBV: number | null;
  acRippleMv: number;
  bPlusDropV: number;
  parasiticMa: number;
  fuseDropMv: number;
  chargeCurrentA: number;
  status: 'ok' | 'warn' | 'fault';
  statusLabel: string;
  diagnosis: string;
}

export function calculateChargingBattery(state: ChargingBatteryState): ChargingBatteryCalc {
  const is24 = state.systemV === '24v';
  const mult = is24 ? 2 : 1;

  // Fictional OCV curve for this exercise only; no real SOC inference.
  const ocv12 = 11.8 + (state.socPct / 100) * 0.9 - (state.tempC < 0 ? Math.abs(state.tempC) * 0.008 : 0);
  let batteryVoltageV = state.engineRunning ? (is24 ? 28.0 : 14.1) : ocv12 * mult;
  let acRippleMv = state.engineRunning ? 35 : 0;
  let bPlusDropV = state.engineRunning ? 0.08 : 0;
  let parasiticMa = 28;
  // Positive means current into the model battery, negative means discharge.
  let chargeCurrentA = state.engineRunning ? Math.min(6, 51 - state.loadA) : 0;
  let batteryAV = is24 ? batteryVoltageV / 2 : batteryVoltageV;
  let batteryBV: number | null = is24 ? batteryVoltageV / 2 : null;
  let status: 'ok' | 'warn' | 'fault' = 'ok';
  let statusLabel = state.engineRunning
    ? `Эталон модели (${batteryVoltageV.toFixed(1)} В)`
    : `Покой / НРЦ (${batteryVoltageV.toFixed(1)} В)`;
  let diagnosis = state.engineRunning
    ? 'Синтетический эталон: 35 мВ AC и 0,08 В падения B+ при заданном режиме; спецификация реального авто может отличаться.'
    : 'Модель выключена и считается спящей. Эталон 28 мА задан условием; реальное время сна и нормы различны.';

  if (state.engineRunning && state.loadA > 45) {
    batteryVoltageV -= 0.45 * mult;
    status = 'warn'; statusLabel = 'Повышенная нагрузка в модели';
    diagnosis = 'Сравните заданный режим, ток батареи и напряжение. Учебная кривая не является характеристикой генератора.';
  }

  if (state.fault === 'diode-short' && state.engineRunning) {
    batteryVoltageV -= 0.9 * mult;
    acRippleMv = 680 * mult;
    chargeCurrentA = Math.min(0, 22 - state.loadA);
    status = 'fault';
    statusLabel = `Пробит диод моста (AC пульсации ${acRippleMv} мВ!)`;
    diagnosis =
      'Модель задаёт дефект выпрямителя. Реально нужны форма, полоса, режим измерения, нагрузка и другие проверки; амплитуда одна не доказывает диод.';
  } else if (state.fault === 'worn-brushes' && state.engineRunning) {
    batteryVoltageV = ocv12 * mult - 0.15;
    chargeCurrentA = -state.loadA;
    acRippleMv = 5;
    status = 'fault';
    statusLabel = 'Нет зарядки — изношены щётки / реле-регулятор';
    diagnosis =
      'В модели источник не поддерживает нагрузку; отрицательный ток означает разряд батареи. Реально проверяйте также привод, команду и кабели.';
  } else if (state.fault === 'oxidized-bplus' && state.engineRunning) {
    bPlusDropV = 1.45;
    batteryVoltageV -= bPlusDropV;
    chargeCurrentA = Math.min(0, chargeCurrentA);
    status = 'fault';
    statusLabel = `Падение ΔU = ${bPlusDropV.toFixed(2)} В на кабеле B+`;
    diagnosis =
      'В модели задана дополнительная потеря на положительной ветви. В реальности сравнивают точки и ток в одном режиме, проверяют оба пути.';
  } else if (state.fault === 'parasitic-bcm' && !state.engineRunning) {
    parasiticMa = 180;
    status = 'warn';
    statusLabel = 'Повышенная утечка покоя (180 мА — не уснул BCM)';
    diagnosis =
      '180 мА вместо 28 мА в учебном сне: 4,32 А·ч в сутки. Сравнивают общий ток, режим и калиброванное падение; неисправность ветви ещё требует доказательства.';
  } else if (state.fault === '24v-imbalance' && is24) {
    batteryAV = state.engineRunning ? 12 : 11.4;
    batteryBV = state.engineRunning ? 16 : 13.8;
    batteryVoltageV = batteryAV + batteryBV;
    status = 'fault';
    statusLabel = `Перекос модели: АКБ-A ${batteryAV.toFixed(1)} В / АКБ-B ${batteryBV.toFixed(1)} В`;
    diagnosis =
      'Разные напряжения при общей сумме. Модель задаёт дисбаланс; реальная причина требует проверки обеих батарей и схемы. Нагрев — повод остановиться.';
  }

  if (batteryVoltageV < (is24 ? 23.6 : 11.9) && status === 'ok') {
    status = 'warn';
    statusLabel = 'Сильный разряд АКБ';
    diagnosis = 'Низкое значение в условной модели. Реальная оценка требует химии, температуры и документации.';
  }

  if (is24 && state.fault !== '24v-imbalance') {
    batteryAV = batteryVoltageV / 2;
    batteryBV = batteryVoltageV / 2;
  } else if (!is24) { batteryAV = batteryVoltageV; }

  const fuseDropMv = Number(((parasiticMa / 1000) * FUSE_SHUNT_MOHM[state.fuseRatingA]).toFixed(2));

  return {
    batteryVoltageV: Number(batteryVoltageV.toFixed(2)),
    batteryAV: Number(batteryAV.toFixed(2)),
    batteryBV: batteryBV === null ? null : Number(batteryBV.toFixed(2)),
    acRippleMv: Math.round(acRippleMv),
    bPlusDropV: Number(bPlusDropV.toFixed(2)),
    parasiticMa,
    fuseDropMv,
    chargeCurrentA: Number(chargeCurrentA.toFixed(1)),
    status,
    statusLabel,
    diagnosis,
  };
}

const PRESETS: { id: string; label: string; values: ChargingBatteryState }[] = [
  { id: 'norm', label: '12 В зарядка норма', values: DEFAULT_STATE },
  {
    id: 'diode',
    label: 'Пробой диода (AC)',
    values: { ...DEFAULT_STATE, fault: 'diode-short' },
  },
  {
    id: 'bplus',
    label: 'Окислен кабель B+',
    values: { ...DEFAULT_STATE, fault: 'oxidized-bplus' },
  },
  {
    id: 'leak',
    label: 'Утечка 180 мА (мВ)',
    values: { ...DEFAULT_STATE, engineRunning: false, fault: 'parasitic-bcm' },
  },
  {
    id: 'truck24',
    label: 'Перекос 24 В (2×12 В)',
    values: { ...DEFAULT_STATE, systemV: '24v', engineRunning: false, fault: '24v-imbalance' },
  },
];

export interface ChargingBatterySimulatorProps {
  initialState?: Partial<ChargingBatteryState>;
  compact?: boolean;
}

export const ChargingBatterySimulator: React.FC<ChargingBatterySimulatorProps> = ({
  initialState,
}) => {
  const mergedInitial = useMemo(
    () => ({ ...DEFAULT_STATE, ...(initialState || {}) }),
    [initialState]
  );
  const [state, setState] = useState<ChargingBatteryState>(mergedInitial);
  const calc = useMemo(() => calculateChargingBattery(state), [state]);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-6 space-y-5">
      <p className="text-xs font-semibold text-slate-500">Синтетическая учебная модель: заданные кривые, ток и сопротивления, не нормы конкретной машины. Ток сна показан только в выключенном режиме.</p>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-4">
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: '12v', label: 'Легковая 12 В' },
                  { id: '24v', label: 'Грузовая 24 В' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setState((s) => ({ ...s, systemV: m.id }))}
                  className={`px-3 py-2 rounded-lg text-xs font-extrabold border ${
                    state.systemV === m.id
                      ? 'bg-sky-600 text-white border-sky-500'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setState((s) => ({ ...s, engineRunning: !s.engineRunning }))}
              className={`w-full px-3 py-2 rounded-lg text-xs font-extrabold border inline-flex items-center justify-center gap-1.5 ${
                state.engineRunning
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-slate-200 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
              }`}
            >
              <BatteryCharging className="w-4 h-4" />
              {state.engineRunning ? 'Двигатель ЗАВЕДЁН (генератор работает)' : 'Модель выключена (заданный сон / НРЦ)'}
            </button>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span>Заряд АКБ (SOC)</span>
                <span className="font-mono text-sky-500">{state.socPct} %</span>
              </div>
              <input
                type="range"
                min={20}
                max={100}
                step={5}
                value={state.socPct}
                onChange={(e) => setState((s) => ({ ...s, socPct: Number(e.target.value) }))}
                className="w-full accent-sky-500"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span>Температура АКБ</span>
                <span className="font-mono text-sky-500">{state.tempC} °C</span>
              </div>
              <input
                type="range"
                min={-25}
                max={25}
                step={5}
                value={state.tempC}
                onChange={(e) => setState((s) => ({ ...s, tempC: Number(e.target.value) }))}
                className="w-full accent-sky-500"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span>Нагрузка потребителей</span>
                <span className="font-mono text-sky-500">{state.loadA} А</span>
              </div>
              <input
                type="range"
                min={0}
                max={65}
                step={5}
                value={state.loadA}
                onChange={(e) => setState((s) => ({ ...s, loadA: Number(e.target.value) }))}
                className="w-full accent-amber-500"
              />
            </label>

            <div className="space-y-1">
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Пресет условной вставки (R задано в модели):
              </div>
              <div className="grid grid-cols-5 gap-1">
                {([5, 10, 15, 20, 30] as const).map((rating) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => setState((s) => ({ ...s, fuseRatingA: rating }))}
                    className={`py-1 rounded text-xs font-extrabold border ${
                      state.fuseRatingA === rating
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {rating}A
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Неисправность
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'none', label: 'Исправна' },
                  { id: 'diode-short', label: 'Пробой диода (AC)' },
                  { id: 'worn-brushes', label: 'Нет зарядки (щётки)' },
                  { id: 'oxidized-bplus', label: 'Окислен кабель B+' },
                  { id: 'parasitic-bcm', label: 'Утечка покоя 180 мА' },
                  { id: '24v-imbalance', label: 'Перекос 24 В' },
                ] as { id: ChargingFault; label: string }[]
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
              <div className="text-[11px] font-bold text-slate-400">Вольтметр DC</div>
              <div className="text-lg font-black font-mono text-amber-400">
                {calc.batteryVoltageV.toFixed(2)} В
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Пульсации AC</div>
              <div
                className={`text-lg font-black font-mono ${
                  calc.acRippleMv > 200 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {calc.acRippleMv} мВ
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Ток сна / ΔU</div>
              <div className="text-lg font-black font-mono text-sky-400">
                {state.engineRunning ? '—' : calc.parasiticMa} мА
              </div>
              <div className="text-[10px] font-mono text-slate-400">
                {state.engineRunning ? 'Не режим сна' : `≈ ${calc.fuseDropMv} мВ · R=${FUSE_SHUNT_MOHM[state.fuseRatingA]} мОм`}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Падение на B+</div>
              <div
                className={`text-lg font-black font-mono ${
                  calc.bPlusDropV > 0.4 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {calc.bPlusDropV.toFixed(2)} В
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
            <p className="text-xs text-slate-300">Условный ток АКБ при работе: {state.engineRunning ? calc.chargeCurrentA.toFixed(1)+" А (+ заряд / − разряд)" : "—"}</p>
            <svg viewBox="0 0 490 155" className="w-full h-40">
              {/* Alternator */}
              <circle cx="80" cy="78" r="36" fill="#0f172a" stroke="#38bdf8" strokeWidth="2.5" />
              <text x="64" y="75" fill="#38bdf8" fontSize="11" fontWeight="bold">
                ГЕН
              </text>
              <text x="53" y="92" fill="#e2e8f0" fontSize="10" fontFamily="monospace">
                {state.engineRunning ? 'DC' : 'СТОП'}
              </text>

              {/* B+ wire */}
              <line
                x1="116"
                y1="62"
                x2="265"
                y2="62"
                stroke={calc.bPlusDropV > 0.4 ? '#f43f5e' : '#f59e0b'}
                strokeWidth="3"
              />
              <text x="148" y="54" fill={calc.bPlusDropV > 0.4 ? '#f43f5e' : '#fbbf24'} fontSize="10" fontFamily="monospace">
                B+ ΔU={calc.bPlusDropV.toFixed(2)} В
              </text>

              {/* Fuse shunt */}
              <rect x="200" y="92" width="52" height="24" rx="5" fill="#1e293b" stroke="#94a3b8" />
              <text x="208" y="108" fill="#e2e8f0" fontSize="10" fontFamily="monospace">
                F {state.fuseRatingA}A
              </text>
              <text x="176" y="132" fill="#38bdf8" fontSize="10" fontFamily="monospace">
                {state.engineRunning ? 'Сон: не измерен' : `ΔU = ${calc.fuseDropMv} мВ (${calc.parasiticMa} мА)`}
              </text>

              {/* Battery A */}
              <rect x="270" y="42" width="88" height="72" rx="8" fill="#0f172a" stroke="#22c55e" strokeWidth="2" />
              <text x="284" y="64" fill="#22c55e" fontSize="11" fontWeight="bold">
                АКБ {state.systemV === '24v' ? 'A' : ''}
              </text>
              <text x="282" y="88" fill="#f8fafc" fontSize="13" fontFamily="monospace" fontWeight="bold">
                {calc.batteryAV.toFixed(2)} В
              </text>

              {/* Battery B (24V only) */}
              {calc.batteryBV !== null && (
                <>
                  <line x1="358" y1="78" x2="380" y2="78" stroke="#94a3b8" strokeWidth="2.5" />
                  <rect
                    x="380"
                    y="42"
                    width="88"
                    height="72"
                    rx="8"
                    fill="#0f172a"
                    stroke={state.fault === '24v-imbalance' ? '#f43f5e' : '#22c55e'}
                    strokeWidth="2"
                  />
                  <text x="394" y="64" fill="#22c55e" fontSize="11" fontWeight="bold">
                    АКБ B
                  </text>
                  <text x="392" y="88" fill="#f8fafc" fontSize="13" fontFamily="monospace" fontWeight="bold">
                    {calc.batteryBV.toFixed(2)} В
                  </text>
                </>
              )}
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
