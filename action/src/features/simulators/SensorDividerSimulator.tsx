import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Cpu, RotateCcw } from 'lucide-react';

export type SensorType = 'ntc' | 'tps' | 'map';
export type SensorFault = 'none' | 'open-ground' | 'short-sig-gnd' | 'vref-sag' | 'open-signal';

export interface SensorDividerState {
  sensorType: SensorType;
  physicalValue: number;
  vrefV: number;
  pullUpOhm: number;
  fault: SensorFault;
}

const DEFAULT_STATE: SensorDividerState = {
  sensorType: 'ntc',
  physicalValue: 85,
  vrefV: 5.0,
  pullUpOhm: 2200,
  fault: 'none',
};

export interface SensorDividerCalc {
  sensorOhm: number | null;
  signalV: number;
  ecuReading: string;
  dtc: string | null;
  status: 'ok' | 'fault';
  diagnosis: string;
}

export function calculateSensorDivider(state: SensorDividerState): SensorDividerCalc {
  const effectiveVref = state.fault === 'vref-sag' ? 3.2 : state.vrefV;

  if (state.sensorType === 'ntc') {
    const tK = state.physicalValue + 273.15;
    const r25 = 2200;
    const beta = 3500;
    const sensorOhm = Math.round(r25 * Math.exp(beta * (1 / tK - 1 / 298.15)));

    let signalV = (effectiveVref * sensorOhm) / (state.pullUpOhm + sensorOhm);
    let dtc: string | null = null;
    let diagnosis = `Делитель +5 В → R_pullup (${state.pullUpOhm} Ом) → NTC (${sensorOhm} Ом) → масса датчика. Чем горячее мотор, тем ниже R и напряжение сигнала.`;

    if (state.fault === 'open-ground' || state.fault === 'open-signal') {
      signalV = effectiveVref;
      dtc = 'P0118 (Высокий уровень сигнала ДТОЖ)';
      diagnosis =
        'Обрыв массы или снята фишка: подтяжка ЭБУ тянет вход к +5.0 В. Сканер показывает −40 °C даже на горячем моторе → перелив топлива и трудный пуск!';
    } else if (state.fault === 'short-sig-gnd') {
      signalV = 0.02;
      dtc = 'P0117 (Низкий уровень сигнала ДТОЖ)';
      diagnosis =
        'Замыкание сигнального провода на массу (~0 В): ЭБУ видит +140 °C, включает вентилятор на максимум и обедняет смесь на холодном пуске.';
    } else if (state.fault === 'vref-sag') {
      dtc = 'P0641 (Просадка опорного напряжения 5 В)';
      diagnosis =
        'Опорные +5 В просели до 3.2 В (например, из-за КЗ в соседнем датчике давления): все датчики на этой шине врут одновременно!';
    }

    const ecuTemp =
      signalV >= 4.85
        ? '−40 °C'
        : signalV <= 0.12
          ? '+140 °C'
          : `${Math.round(state.physicalValue + (state.fault === 'vref-sag' ? 18 : 0))} °C`;

    return {
      sensorOhm,
      signalV: Number(signalV.toFixed(2)),
      ecuReading: ecuTemp,
      dtc,
      status: dtc ? 'fault' : 'ok',
      diagnosis,
    };
  }

  if (state.sensorType === 'tps') {
    const pct = Math.max(0, Math.min(100, state.physicalValue));
    let signalV = 0.45 + (pct / 100) * (effectiveVref - 0.9);
    let dtc: string | null = null;
    let diagnosis =
      'Потенциометр TPS делит опорные +5 В линейно: от ~0.45 В (закрыта) до ~4.55 В (полный газ). Крайние зоны < 0.2 В и > 4.8 В зарезервированы под диагностику обрыва/КЗ.';

    if (state.fault === 'open-ground') {
      signalV = effectiveVref;
      dtc = 'P0123 (Высокий уровень сигнала TPS)';
      diagnosis =
        'Оторвана масса потенциометра: вся дорожка подтянута к +5 В, ЭБУ видит 100 % газа и уходит в аварийный режим.';
    } else if (state.fault === 'short-sig-gnd' || state.fault === 'open-signal') {
      signalV = 0.03;
      dtc = 'P0122 (Низкий уровень сигнала TPS)';
      diagnosis =
        'Сигнал упал в 0 В (КЗ на массу или обрыв сигнального провода при pull-down): ЭБУ фиксирует P0122.';
    } else if (state.fault === 'vref-sag') {
      dtc = 'P0641 (Просадка опорных +5 В)';
      diagnosis =
        'При просадке Vref до 3.2 В максимальный сигнал TPS не дотягивает до нормы — мотор «тупит» при разгоне.';
    }

    return {
      sensorOhm: null,
      signalV: Number(signalV.toFixed(2)),
      ecuReading:
        signalV > 4.7 ? '100 % (Авария)' : signalV < 0.15 ? '0 % (Авария)' : `${Math.round(pct)} %`,
      dtc,
      status: dtc ? 'fault' : 'ok',
      diagnosis,
    };
  }

  const kpa = Math.max(20, Math.min(105, state.physicalValue));
  let signalV = 0.45 + ((kpa - 15) / 90) * (effectiveVref - 0.9);
  let dtc: string | null = null;
  let diagnosis =
    'Пьезорезистивный MAP с усилителем выдаёт ~1.2–1.5 В на ХХ (~32 кПа) и ~4.4–4.6 В при включённом зажигании (101 кПа).';

  if (state.fault === 'open-ground') {
    signalV = effectiveVref;
    dtc = 'P0108 (Высокий уровень сигнала MAP)';
    diagnosis =
      'Обрыв массы MAP поднимает выход почти до +5 В — ЭБУ считает, что нагрузка максимальна, и заливает свечи.';
  } else if (state.fault === 'short-sig-gnd' || state.fault === 'open-signal') {
    signalV = 0.02;
    dtc = 'P0107 (Низкий уровень сигнала MAP)';
    diagnosis =
      'КЗ сигнального провода на массу (0 В) — ЭБУ фиксирует P0107 и переходит на расчёт нагрузки по TPS.';
  } else if (state.fault === 'vref-sag') {
    dtc = 'P0641 (Просадка опорных +5 В)';
    diagnosis =
      'Просадка опорного питания занижает давление MAP, искажая расчёт наполнения цилиндров.';
  }

  return {
    sensorOhm: null,
    signalV: Number(signalV.toFixed(2)),
    ecuReading:
      signalV > 4.75 ? '105+ кПа (Авария)' : signalV < 0.15 ? '0 кПа (Авария)' : `${Math.round(kpa)} кПа`,
    dtc,
    status: dtc ? 'fault' : 'ok',
    diagnosis,
  };
}

export interface SensorDividerSimulatorProps {
  initialState?: Partial<SensorDividerState>;
  compact?: boolean;
}

export const SensorDividerSimulator: React.FC<SensorDividerSimulatorProps> = ({ initialState }) => {
  const mergedInitial = useMemo(
    () => ({ ...DEFAULT_STATE, ...(initialState || {}) }),
    [initialState]
  );
  const [state, setState] = useState<SensorDividerState>(mergedInitial);
  const calc = useMemo(() => calculateSensorDivider(state), [state]);

  const sliderConfig =
    state.sensorType === 'ntc'
      ? { label: 'Температура ОЖ', min: -30, max: 115, unit: '°C' }
      : state.sensorType === 'tps'
        ? { label: 'Угол дросселя', min: 0, max: 100, unit: '%' }
        : { label: 'Давление во впуске', min: 20, max: 105, unit: 'кПа' };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'ntc', label: 'ДТОЖ (NTC + Pull-Up)', defVal: 85 },
              { id: 'tps', label: 'ДПДЗ (Потенциометр 5 В)', defVal: 15 },
              { id: 'map', label: 'ДАД / MAP (кПа)', defVal: 33 },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() =>
                setState((s) => ({ ...s, sensorType: t.id, physicalValue: t.defVal, fault: 'none' }))
              }
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border ${
                state.sensorType === t.id
                  ? 'bg-sky-600 text-white border-sky-500'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              {t.label}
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
            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span>{sliderConfig.label}</span>
                <span className="font-mono text-sky-500">
                  {state.physicalValue} {sliderConfig.unit}
                </span>
              </div>
              <input
                type="range"
                min={sliderConfig.min}
                max={sliderConfig.max}
                value={state.physicalValue}
                onChange={(e) => setState((s) => ({ ...s, physicalValue: Number(e.target.value) }))}
                className="w-full accent-sky-500"
              />
            </label>

            <div className="space-y-1.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Внести неисправность в цепь
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'none', label: 'Цепь исправна' },
                    { id: 'open-ground', label: 'Обрыв массы датчика' },
                    { id: 'short-sig-gnd', label: 'КЗ сигнала на массу' },
                    { id: 'open-signal', label: 'Обрыв сигнала / фишки' },
                    { id: 'vref-sag', label: 'Просадка +5 В (3.2 В)' },
                  ] as { id: SensorFault; label: string }[]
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
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Вольтметр (сигнал)</div>
              <div className="text-xl font-black font-mono text-amber-400">{calc.signalV} В</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Сканер (Live Data)</div>
              <div className="text-lg font-black font-mono text-sky-400">{calc.ecuReading}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800 col-span-2 sm:col-span-1">
              <div className="text-[11px] font-bold text-slate-400">
                {calc.sensorOhm !== null ? 'Сопротивление NTC' : 'Опорное Vref'}
              </div>
              <div className="text-lg font-black font-mono text-emerald-400">
                {calc.sensorOhm !== null
                  ? `${calc.sensorOhm} Ω`
                  : `${state.fault === 'vref-sag' ? '3.2' : '5.0'} В`}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
            <svg viewBox="0 0 480 155" className="w-full h-40">
              <rect
                x="15"
                y="15"
                width="165"
                height="125"
                rx="10"
                fill="#0f172a"
                stroke="#38bdf8"
                strokeWidth="1.5"
              />
              <text x="28" y="34" fill="#38bdf8" fontSize="11" fontWeight="bold">
                ЭБУ (ECU Input)
              </text>
              <text x="28" y="54" fill="#fbbf24" fontSize="11" fontFamily="monospace">
                Vref = {state.fault === 'vref-sag' ? '3.2 В!' : '5.0 В'}
              </text>
              <rect x="65" y="64" width="60" height="18" rx="4" fill="#1e293b" stroke="#94a3b8" />
              <text x="72" y="77" fill="#e2e8f0" fontSize="10" fontFamily="monospace">
                {state.sensorType === 'ntc' ? '2.2 kΩ' : 'АЦП'}
              </text>
              <line
                x1="125"
                y1="73"
                x2="310"
                y2="73"
                stroke={state.fault === 'open-signal' ? '#f43f5e' : '#38bdf8'}
                strokeWidth="2.5"
                strokeDasharray={state.fault === 'open-signal' ? '6 6' : undefined}
              />
              <text x="200" y="65" fill="#fbbf24" fontSize="11" fontFamily="monospace" fontWeight="bold">
                U_sig = {calc.signalV} В
              </text>

              <rect
                x="310"
                y="35"
                width="145"
                height="90"
                rx="10"
                fill="#1e293b"
                stroke="#22c55e"
                strokeWidth="1.5"
              />
              <text x="324" y="57" fill="#22c55e" fontSize="11" fontWeight="bold">
                Датчик ({state.sensorType.toUpperCase()})
              </text>
              <text x="324" y="80" fill="#e2e8f0" fontSize="12" fontFamily="monospace">
                {state.physicalValue} {sliderConfig.unit}
              </text>
              {calc.sensorOhm !== null && (
                <text x="324" y="102" fill="#94a3b8" fontSize="11" fontFamily="monospace">
                  R = {calc.sensorOhm} Ω
                </text>
              )}

              <line
                x1="180"
                y1="118"
                x2="310"
                y2="118"
                stroke={state.fault === 'open-ground' ? '#f43f5e' : '#64748b'}
                strokeWidth="2.5"
                strokeDasharray={state.fault === 'open-ground' ? '6 6' : undefined}
              />
              <text
                x="205"
                y="135"
                fill={state.fault === 'open-ground' ? '#f43f5e' : '#94a3b8'}
                fontSize="10"
                fontFamily="monospace"
              >
                {state.fault === 'open-ground' ? 'ОБРЫВ МАССЫ!' : 'Масса датчика (SGND)'}
              </text>

              {state.fault === 'short-sig-gnd' && (
                <g>
                  <line x1="250" y1="73" x2="250" y2="118" stroke="#f43f5e" strokeWidth="3" />
                  <text x="256" y="100" fill="#f43f5e" fontSize="10" fontWeight="bold">
                    КЗ на массу
                  </text>
                </g>
              )}
            </svg>
          </div>

          <div
            className={`p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${
              calc.status === 'ok'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-500/10 border-rose-500/35 text-rose-800 dark:text-rose-200'
            }`}
          >
            {calc.status === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="font-extrabold flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                {calc.dtc ?? 'Ошибок DTC нет — сигнал в рабочем окне 0.2…4.8 В'}
              </div>
              <div className="leading-relaxed">{calc.diagnosis}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
