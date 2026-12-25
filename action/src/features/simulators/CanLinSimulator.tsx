import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Network, RotateCcw, WifiOff } from 'lucide-react';

export type CanLinFault =
  | 'none'
  | 'open-can-h'
  | 'short-h-gnd'
  | 'short-h-vbat'
  | 'short-h-l'
  | 'branch-open';

export interface CanLinState {
  busMode: 'can-hs' | 'lin';
  terminators: 0 | 1 | 2;
  fault: CanLinFault;
  busLoadPct: number;
}

const DEFAULT_STATE: CanLinState = {
  busMode: 'can-hs',
  terminators: 2,
  fault: 'none',
  busLoadPct: 35,
};

export interface CanLinCalc {
  resistanceOhm: number | null; // null = OL (∞)
  canHRecessiveV: number;
  canLRecessiveV: number;
  canHDominantV: number;
  canLDominantV: number;
  diffV: number;
  status: 'ok' | 'warn' | 'fault';
  statusLabel: string;
  diagnosis: string;
  nodesOnline: { id: string; name: string; online: boolean }[];
}

export function calculateCanLin(state: CanLinState): CanLinCalc {
  const baseNodes = [
    { id: 'ECM', name: 'ЭБУ ДВС (ECM)' },
    { id: 'ABS', name: 'ABS / ESP' },
    { id: 'BCM', name: 'BCM / Комфорт' },
    { id: 'IPC', name: 'Приборная панель' },
  ];

  if (state.busMode === 'lin') {
    const isShortGnd = state.fault === 'short-h-gnd';
    const isShortVbat = state.fault === 'short-h-vbat';
    const isOpen = state.fault === 'open-can-h' || state.fault === 'branch-open';

    const recessiveV = isShortGnd ? 0.1 : 12.2;
    const dominantV = isShortVbat ? 12.2 : 0.8;
    const status = isShortGnd || isShortVbat ? 'fault' : isOpen ? 'warn' : 'ok';

    return {
      resistanceOhm: null,
      canHRecessiveV: recessiveV,
      canLRecessiveV: 0,
      canHDominantV: dominantV,
      canLDominantV: 0,
      diffV: Number(Math.abs(recessiveV - dominantV).toFixed(2)),
      status,
      statusLabel:
        status === 'ok'
          ? 'LIN-шина в норме (1 провод)'
          : status === 'warn'
            ? 'Обрыв ветки LIN'
            : isShortGnd
              ? 'КЗ LIN на массу (0 В)'
              : 'КЗ LIN на +12 В (нет просадки)',
      diagnosis:
        status === 'ok'
          ? 'Однопроводная шина LIN (19.2 кбит/с): мастер подтягивает линию к ~12 В (рецессив) и сажает к ~0.8 В (доминант). Терминаторы 120 Ом не используются.'
          : isShortGnd
            ? 'Линия LIN прижата к массе (~0.1 В): все ведомые узлы (генератор, датчики, стеклоподъёмники) не отвечают мастеру.'
            : isShortVbat
              ? 'Линия LIN постоянно на +12 В без импульсов доминанта: ведомые блоки не получают команды.'
              : 'Обрыв отвода к одному из ведомых узлов: остальные узлы на шине продолжают работать.',
      nodesOnline: baseNodes.map((n, idx) => ({
        ...n,
        online: status === 'ok' || (status === 'warn' && idx < 3),
      })),
    };
  }

  let resistanceOhm: number | null =
    state.terminators === 2 ? 60 : state.terminators === 1 ? 120 : null;
  let canHRecessiveV = 2.5;
  let canLRecessiveV = 2.5;
  let canHDominantV = 3.5;
  let canLDominantV = 1.5;
  let status: 'ok' | 'warn' | 'fault' = 'ok';
  let statusLabel = 'CAN-шина в норме (60 Ом)';
  let diagnosis =
    'Два терминатора по 120 Ом в параллели дают 60 Ом. Дифференциальное напряжение в доминанте ~2.0 В (CAN-H 3.5 В, CAN-L 1.5 В), связь стабильна.';

  if (state.fault === 'short-h-l') {
    resistanceOhm = 1.2;
    canHRecessiveV = 2.5;
    canLRecessiveV = 2.5;
    canHDominantV = 2.5;
    canLDominantV = 2.5;
    status = 'fault';
    statusLabel = 'КЗ CAN-H ↔ CAN-L (~1 Ом)';
    diagnosis =
      'Провода CAN-H и CAN-L замкнуты между собой: дифференциальный сигнал = 0 В, шина полностью лежит (массовые ошибки U0100/U0121).';
  } else if (state.fault === 'short-h-gnd') {
    canHRecessiveV = 0.05;
    canHDominantV = 0.05;
    canLRecessiveV = 0.2;
    canLDominantV = 0.2;
    status = 'fault';
    statusLabel = 'КЗ CAN-H на массу (0 В)';
    diagnosis =
      'CAN-H замкнут на массу: трансиверы не могут поднять дифференциальный сигнал, связь по шине потеряна.';
  } else if (state.fault === 'short-h-vbat') {
    canHRecessiveV = 12.1;
    canHDominantV = 12.1;
    canLRecessiveV = 11.4;
    canLDominantV = 11.4;
    status = 'fault';
    statusLabel = 'КЗ CAN-H на +12 В';
    diagnosis =
      'На шину пришло напряжение АКБ (~12 В): трансиверы уходят в защиту, диагностический сканер не видит блоки.';
  } else if (state.fault === 'open-can-h') {
    resistanceOhm = state.terminators === 2 ? 120 : null;
    canHRecessiveV = 0.0;
    canHDominantV = 0.0;
    status = 'fault';
    statusLabel = 'Обрыв магистрали CAN-H';
    diagnosis =
      'Магистраль разорвана: сопротивление на OBD-II выросло до 120 Ом (виден только один терминатор), часть блоков за обрывом пропала.';
  } else if (state.fault === 'branch-open') {
    status = 'warn';
    statusLabel = 'Обрыв отвода к одному ЭБУ';
    diagnosis =
      'Магистраль 60 Ом цела, но оторван отвод к одному блоку (например, ABS): остальные блоки на связи и фиксируют U0121.';
  } else if (state.terminators === 1) {
    status = 'warn';
    statusLabel = 'Нет одного терминатора (120 Ом)';
    diagnosis =
      'Сопротивление шины 120 Ом вместо 60 Ом: отражения сигнала на высокой скорости вызывают плавающие ошибки U-кодов.';
  } else if (state.terminators === 0) {
    status = 'fault';
    statusLabel = 'Нет терминаторов (OL / ∞ Ом)';
    diagnosis =
      'Оба терминатора отсутствуют или отключены: сильные звоны на фронтах, устойчивый обмен на 500 кбит/с невозможен.';
  }

  const diffV = Number(Math.abs(canHDominantV - canLDominantV).toFixed(2));
  const nodesOnline = baseNodes.map((n, idx) => {
    if (status === 'ok' || (status === 'warn' && state.fault === 'none')) {
      return { ...n, online: true };
    }
    if (state.fault === 'branch-open') return { ...n, online: idx !== 1 };
    if (state.fault === 'open-can-h') return { ...n, online: idx < 2 };
    return { ...n, online: false };
  });

  return {
    resistanceOhm,
    canHRecessiveV,
    canLRecessiveV,
    canHDominantV,
    canLDominantV,
    diffV,
    status,
    statusLabel,
    diagnosis,
    nodesOnline,
  };
}

const PRESETS: { id: string; label: string; values: CanLinState }[] = [
  { id: 'norm', label: 'CAN норма (60 Ом)', values: DEFAULT_STATE },
  {
    id: 'one-term',
    label: '1 терминатор (120 Ом)',
    values: { ...DEFAULT_STATE, terminators: 1 },
  },
  {
    id: 'short-hl',
    label: 'КЗ CAN-H ↔ CAN-L',
    values: { ...DEFAULT_STATE, fault: 'short-h-l' },
  },
  {
    id: 'short-vbat',
    label: 'КЗ CAN-H на +12 В',
    values: { ...DEFAULT_STATE, fault: 'short-h-vbat' },
  },
  {
    id: 'branch',
    label: 'Отвал одного блока (ABS)',
    values: { ...DEFAULT_STATE, fault: 'branch-open' },
  },
  {
    id: 'lin',
    label: 'Режим LIN (1 провод)',
    values: { busMode: 'lin', terminators: 0, fault: 'none', busLoadPct: 25 },
  },
];

export interface CanLinSimulatorProps {
  initialState?: Partial<CanLinState>;
  compact?: boolean;
}

export const CanLinSimulator: React.FC<CanLinSimulatorProps> = ({ initialState }) => {
  const mergedInitial = useMemo(
    () => ({ ...DEFAULT_STATE, ...(initialState || {}) }),
    [initialState]
  );
  const [state, setState] = useState<CanLinState>(mergedInitial);
  const calc = useMemo(() => calculateCanLin(state), [state]);

  const bits = [0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0];
  const mapY = (v: number) => {
    if (state.busMode === 'lin') return 140 - (Math.min(14, Math.max(0, v)) / 14) * 110;
    const clamped = Math.min(5, Math.max(0, v));
    return 140 - (clamped / 5) * 110;
  };

  const buildPath = (recV: number, domV: number) => {
    const step = 420 / bits.length;
    return bits
      .map((bit, i) => {
        const x1 = 45 + i * step;
        const x2 = x1 + step;
        const y = mapY(bit ? domV : recV);
        return `${i === 0 ? 'M' : 'L'} ${x1.toFixed(1)} ${y.toFixed(1)} L ${x2.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const pathH = buildPath(calc.canHRecessiveV, calc.canHDominantV);
  const pathL =
    state.busMode === 'can-hs' ? buildPath(calc.canLRecessiveV, calc.canLDominantV) : '';

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 md:p-6 space-y-5">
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
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Тип шины и терминаторы
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'can-hs', label: 'CAN-HS (2 провода)' },
                  { id: 'lin', label: 'LIN (1 провод)' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    setState((s) => ({
                      ...s,
                      busMode: m.id,
                      terminators: m.id === 'lin' ? 0 : s.terminators || 2,
                    }))
                  }
                  className={`px-3 py-2 rounded-lg text-xs font-extrabold border transition-colors ${
                    state.busMode === m.id
                      ? 'bg-sky-600 text-white border-sky-500'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {state.busMode === 'can-hs' && (
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Терминаторы 120 Ом на магистрали:
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([0, 1, 2] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setState((s) => ({ ...s, terminators: cnt }))}
                      className={`px-2 py-1.5 rounded-lg text-xs font-extrabold border ${
                        state.terminators === cnt
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {cnt} шт. ({cnt === 2 ? '60 Ω' : cnt === 1 ? '120 Ω' : 'OL'})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Внести неисправность
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { id: 'none', label: 'Нет (исправна)' },
                  { id: 'open-can-h', label: 'Обрыв магистрали' },
                  { id: 'branch-open', label: 'Обрыв отвода ЭБУ' },
                  { id: 'short-h-l', label: 'КЗ CAN-H ↔ CAN-L' },
                  { id: 'short-h-gnd', label: 'КЗ линии на массу' },
                  { id: 'short-h-vbat', label: 'КЗ линии на +12 В' },
                ] as { id: CanLinFault; label: string }[]
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setState((s) => ({ ...s, fault: f.id }))}
                  className={`px-2.5 py-2 rounded-lg text-xs font-bold border text-left transition-colors ${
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
              <div className="text-[11px] font-bold text-slate-400">Омметр (АКБ откл.)</div>
              <div className="text-lg font-black font-mono text-amber-400 mt-0.5">
                {calc.resistanceOhm === null ? 'OL (∞)' : `${calc.resistanceOhm} Ω`}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">
                {state.busMode === 'lin' ? 'LIN домин.' : 'CAN-H (дом.)'}
              </div>
              <div className="text-lg font-black font-mono text-sky-400 mt-0.5">
                {calc.canHDominantV.toFixed(2)} В
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">
                {state.busMode === 'lin' ? 'LIN рецес.' : 'CAN-L (дом.)'}
              </div>
              <div className="text-lg font-black font-mono text-emerald-400 mt-0.5">
                {state.busMode === 'lin'
                  ? `${calc.canHRecessiveV.toFixed(2)} В`
                  : `${calc.canLDominantV.toFixed(2)} В`}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800">
              <div className="text-[11px] font-bold text-slate-400">ΔU размах</div>
              <div className="text-lg font-black font-mono text-violet-400 mt-0.5">
                {calc.diffV.toFixed(2)} В
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3">
            <svg viewBox="0 0 490 165" className="w-full h-44">
              {[0, 1, 2, 3, 4, 5].map((tick) => {
                const y = 140 - (tick / 5) * 110;
                const label =
                  state.busMode === 'lin' ? `${Math.round((tick / 5) * 14)}V` : `${tick}V`;
                return (
                  <g key={tick}>
                    <line x1="40" y1={y} x2="470" y2={y} stroke="#1e293b" strokeDasharray="3 3" />
                    <text x="8" y={y + 4} fill="#64748b" fontSize="10" fontFamily="monospace">
                      {label}
                    </text>
                  </g>
                );
              })}
              <path d={pathH} fill="none" stroke="#38bdf8" strokeWidth="2.5" />
              {pathL && <path d={pathL} fill="none" stroke="#34d399" strokeWidth="2.5" />}
              <text x="48" y="18" fill="#38bdf8" fontSize="11" fontWeight="bold">
                {state.busMode === 'lin' ? 'LIN (0..12 В)' : 'CAN-H (2.5 → 3.5 В)'}
              </text>
              {state.busMode === 'can-hs' && (
                <text x="195" y="18" fill="#34d399" fontSize="11" fontWeight="bold">
                  CAN-L (2.5 → 1.5 В)
                </text>
              )}
            </svg>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {calc.nodesOnline.map((node) => (
              <div
                key={node.id}
                className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 ${
                  node.online
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/35 text-rose-700 dark:text-rose-300'
                }`}
              >
                {node.online ? (
                  <Network className="w-4 h-4 shrink-0" />
                ) : (
                  <WifiOff className="w-4 h-4 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-extrabold truncate">{node.id}</div>
                  <div className="text-[11px] opacity-80 truncate">
                    {node.online ? 'На связи' : 'Нет ответа'}
                  </div>
                </div>
              </div>
            ))}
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
