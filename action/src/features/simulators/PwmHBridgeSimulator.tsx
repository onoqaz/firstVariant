import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';

export type HBridgeCommand = 'forward' | 'reverse' | 'brake' | 'coast';
export type PwmFault = 'none' | 'mechanical-jam' | 'mosfet-open';

export interface PwmHBridgeState {
  dutyPct: number;
  freqHz: number;
  command: HBridgeCommand;
  supplyV: number;
  loadOhm: number;
  fault: PwmFault;
}

const DEFAULT_STATE: PwmHBridgeState = {
  dutyPct: 60,
  freqHz: 500,
  command: 'forward',
  supplyV: 12.6,
  loadOhm: 3.0,
  fault: 'none',
};

export interface PwmHBridgeCalc {
  avgVoltageV: number;
  avgCurrentA: number;
  powerW: number;
  mosfetLossW: number;
  directionLabel: string;
  activeFets: string[];
  ocpTripped: boolean;
  status: 'ok' | 'warn' | 'fault';
  diagnosis: string;
}

export function calculatePwmHBridge(state: PwmHBridgeState): PwmHBridgeCalc {
  const duty = Math.max(0, Math.min(100, state.dutyPct)) / 100;
  const activeFets: string[] = [];
  let directionLabel = 'Выбег (обесточен)';
  let effectiveDuty = duty;
  let ocpTripped = false;
  let status: 'ok' | 'warn' | 'fault' = 'ok';
  let diagnosis =
    'Среднее напряжение на нагрузке пропорционально скважности ШИМ (U_ср = U_пит × D). Ключи работают в ключевом режиме, минимальный нагрев.';

  if (state.command === 'forward') {
    activeFets.push('Q1', 'Q4');
    directionLabel = 'Вперёд (Q1 + Q4 открыты)';
  } else if (state.command === 'reverse') {
    activeFets.push('Q2', 'Q3');
    directionLabel = 'Реверс (Q2 + Q3 открыты)';
  } else if (state.command === 'brake') {
    activeFets.push('Q3', 'Q4');
    directionLabel = 'Динамический тормоз (Q3 + Q4)';
    effectiveDuty = 0;
  } else {
    effectiveDuty = 0;
  }

  let effectiveOhm = state.loadOhm;
  if (state.fault === 'mosfet-open' && state.command === 'reverse') {
    activeFets.length = 0;
    effectiveDuty = 0;
    directionLabel = 'Нет движения в реверсе (обрыв Q2)';
    status = 'fault';
    diagnosis =
      'Пробит в обрыв один из верхних ключей (Q2): мотор крутится вперёд, но при подаче реверса ток через обмотку не идёт.';
  } else if (state.fault === 'mechanical-jam' && effectiveDuty > 0) {
    effectiveOhm = 0.8;
    status = 'fault';
    diagnosis =
      'Механическое заклинивание (нет противо-ЭДС): ток взлетает в несколько раз. Драйвер фиксирует перегрузку (OCP) и отключает ключ или перегревает его.';
  }

  const avgVoltageV = state.supplyV * effectiveDuty;
  let avgCurrentA = avgVoltageV / effectiveOhm;
  if (state.fault === 'mechanical-jam' && avgCurrentA > 12) {
    ocpTripped = true;
    avgCurrentA = 12; // Current limit clamp
  }
  const powerW = avgVoltageV * avgCurrentA;
  const mosfetLossW = avgCurrentA * avgCurrentA * 0.08 + state.freqHz * 0.0005 * avgCurrentA;

  if (mosfetLossW > 8 && status === 'ok') {
    status = 'warn';
    diagnosis = 'Высокие потери на ключах — проверьте охлаждение драйвера и частоту ШИМ.';
  }

  return {
    avgVoltageV: Number(avgVoltageV.toFixed(2)),
    avgCurrentA: Number(avgCurrentA.toFixed(2)),
    powerW: Number(powerW.toFixed(1)),
    mosfetLossW: Number(mosfetLossW.toFixed(2)),
    directionLabel,
    activeFets,
    ocpTripped,
    status,
    diagnosis,
  };
}

export interface PwmHBridgeSimulatorProps {
  initialState?: Partial<PwmHBridgeState>;
  compact?: boolean;
}

export const PwmHBridgeSimulator: React.FC<PwmHBridgeSimulatorProps> = ({ initialState }) => {
  const mergedInitial = useMemo(
    () => ({ ...DEFAULT_STATE, ...(initialState || {}) }),
    [initialState]
  );
  const [state, setState] = useState<PwmHBridgeState>(mergedInitial);
  const calc = useMemo(() => calculatePwmHBridge(state), [state]);

  // Build 4 PWM cycles SVG path
  const cycles = 4;
  const cycleW = 105;
  const onW = (state.dutyPct / 100) * cycleW;
  let pwmPath = '';
  for (let i = 0; i < cycles; i++) {
    const x = 35 + i * cycleW;
    if (state.dutyPct === 0) {
      pwmPath += `${i === 0 ? 'M' : 'L'} ${x} 86 L ${x + cycleW} 86 `;
    } else if (state.dutyPct === 100) {
      pwmPath += `${i === 0 ? 'M' : 'L'} ${x} 24 L ${x + cycleW} 24 `;
    } else {
      pwmPath += `${i === 0 ? 'M' : 'L'} ${x} 86 L ${x} 24 L ${(x + onW).toFixed(1)} 24 L ${(x + onW).toFixed(1)} 86 L ${x + cycleW} 86 `;
    }
  }

  const fetColor = (id: string) => (calc.activeFets.includes(id) ? '#22c55e' : '#334155');

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'forward', label: 'Вперёд (Q1+Q4)' },
              { id: 'reverse', label: 'Реверс (Q2+Q3)' },
              { id: 'brake', label: 'Тормоз (Q3+Q4)' },
              { id: 'coast', label: 'Выбег (OFF)' },
            ] as { id: HBridgeCommand; label: string }[]
          ).map((cmd) => (
            <button
              key={cmd.id}
              type="button"
              onClick={() => setState((s) => ({ ...s, command: cmd.id }))}
              className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border ${
                state.command === cmd.id
                  ? 'bg-sky-600 text-white border-sky-500'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              {cmd.label}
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
                <span>Скважность ШИМ (Duty Cycle)</span>
                <span className="font-mono text-amber-500">{state.dutyPct} %</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={state.dutyPct}
                onChange={(e) => setState((s) => ({ ...s, dutyPct: Number(e.target.value) }))}
                className="w-full accent-amber-500"
              />
            </label>

            <label className="block space-y-1">
              <div className="flex justify-between text-xs font-bold">
                <span>Частота ШИМ</span>
                <span className="font-mono text-sky-500">{state.freqHz} Гц</span>
              </div>
              <input
                type="range"
                min={100}
                max={2000}
                step={100}
                value={state.freqHz}
                onChange={(e) => setState((s) => ({ ...s, freqHz: Number(e.target.value) }))}
                className="w-full accent-sky-500"
              />
            </label>

            <div className="space-y-1.5 pt-1">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Неисправность
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'none', label: 'Норма' },
                    { id: 'mechanical-jam', label: 'Клин (OCP)' },
                    { id: 'mosfet-open', label: 'Обрыв Q2' },
                  ] as { id: PwmFault; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setState((s) => ({ ...s, fault: f.id }))}
                    className={`py-2 px-2 rounded-lg text-xs font-bold border ${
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
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">U среднее</div>
              <div className="text-lg font-black font-mono text-amber-400">
                {calc.avgVoltageV} В
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Ток нагрузки</div>
              <div
                className={`text-lg font-black font-mono ${
                  calc.ocpTripped ? 'text-rose-400' : 'text-sky-400'
                }`}
              >
                {calc.avgCurrentA} A
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Мощность</div>
              <div className="text-lg font-black font-mono text-emerald-400">{calc.powerW} Вт</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">Нагрев ключей</div>
              <div className="text-lg font-black font-mono text-violet-400">
                {calc.mosfetLossW} Вт
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* H-Bridge schematic */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <svg viewBox="0 0 240 135" className="w-full h-32">
                <line x1="60" y1="15" x2="180" y2="15" stroke="#f59e0b" strokeWidth="2.5" />
                <text x="100" y="12" fill="#fbbf24" fontSize="10" fontFamily="monospace">
                  +{state.supplyV}V
                </text>
                <line x1="60" y1="120" x2="180" y2="120" stroke="#64748b" strokeWidth="2.5" />
                <text x="110" y="132" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                  GND
                </text>

                <rect x="42" y="28" width="36" height="22" rx="4" fill={fetColor('Q1')} />
                <text x="53" y="43" fill="#fff" fontSize="10" fontWeight="bold">
                  Q1
                </text>
                <rect x="162" y="28" width="36" height="22" rx="4" fill={state.fault === 'mosfet-open' ? '#ef4444' : fetColor('Q2')} />
                <text x="173" y="43" fill="#fff" fontSize="10" fontWeight="bold">
                  Q2
                </text>
                <rect x="42" y="86" width="36" height="22" rx="4" fill={fetColor('Q3')} />
                <text x="53" y="101" fill="#fff" fontSize="10" fontWeight="bold">
                  Q3
                </text>
                <rect x="162" y="86" width="36" height="22" rx="4" fill={fetColor('Q4')} />
                <text x="173" y="101" fill="#fff" fontSize="10" fontWeight="bold">
                  Q4
                </text>

                <line x1="60" y1="50" x2="60" y2="86" stroke="#94a3b8" strokeWidth="2" />
                <line x1="180" y1="50" x2="180" y2="86" stroke="#94a3b8" strokeWidth="2" />
                <line x1="60" y1="68" x2="180" y2="68" stroke="#38bdf8" strokeWidth="2.5" />
                <circle cx="120" cy="68" r="18" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
                <text x="115" y="72" fill="#38bdf8" fontSize="12" fontWeight="bold">
                  M
                </text>
              </svg>
            </div>

            {/* PWM wave */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
              <svg viewBox="0 0 470 110" className="w-full h-32">
                <line x1="30" y1="86" x2="455" y2="86" stroke="#334155" strokeDasharray="3 3" />
                <line x1="30" y1="24" x2="455" y2="24" stroke="#334155" strokeDasharray="3 3" />
                <path d={pwmPath} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
                <text x="36" y="16" fill="#38bdf8" fontSize="11" fontWeight="bold">
                  PWM {state.freqHz} Гц · {state.dutyPct} %
                </text>
                <text x="3" y="28" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                  12V
                </text>
                <text x="8" y="90" fill="#94a3b8" fontSize="9" fontFamily="monospace">
                  0V
                </text>
              </svg>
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
              <div className="font-extrabold">
                {calc.directionLabel}
                {calc.ocpTripped ? ' · СРАБОТАЛА ЗАЩИТА OCP (ограничение 12 A)' : ''}
              </div>
              <div className="mt-0.5 leading-relaxed">{calc.diagnosis}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
