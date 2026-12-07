import React, { useState } from 'react';
import { Flame, Zap } from 'lucide-react';

type SparkFault = 'ok' | 'gap' | 'short-coil' | 'fouled';

const SPARK_DATA: Record<
  SparkFault,
  {
    label: string;
    kv: string;
    burnMs: string;
    path: string;
    color: string;
    verdict: string;
  }
> = {
  ok: {
    label: 'Норма',
    kv: '10 кВ',
    burnMs: '1.5 мс',
    path: 'M 10 92 L 70 92 L 70 82 L 155 82 L 155 18 L 161 72 L 245 70 L 248 92 Q 258 68, 268 92 Q 278 76, 288 92 Q 298 84, 308 92 L 390 92',
    color: '#10b981',
    verdict: 'Чёткий пик пробоя 10 кВ, ровная полка горения 1.5 мс и 3–4 затухающих колебания — катушка и свеча идеальны.',
  },
  gap: {
    label: 'Большой зазор / бедная смесь',
    kv: '24 кВ',
    burnMs: '0.6 мс',
    path: 'M 10 92 L 70 92 L 70 82 L 155 82 L 155 6 L 161 62 L 198 60 L 202 92 Q 212 72, 222 92 Q 232 82, 242 92 L 390 92',
    color: '#f59e0b',
    verdict: 'Высокое пробивное напряжение 24 кВ (искра с трудом пробивает широкий зазор) и очень короткая полка горения 0.6 мс — скорый пробой катушки!',
  },
  'short-coil': {
    label: 'Межвитковое КЗ катушки',
    kv: '8 кВ',
    burnMs: '0.7 мс',
    path: 'M 10 92 L 70 92 L 70 82 L 155 82 L 155 34 L 161 76 L 210 78 L 214 92 L 390 92',
    color: '#ef4444',
    verdict: 'Обрати внимание на хвост после полки горения: ЗАТУХАЮЩИЕ КОЛЕБАНИЯ ИСЧЕЗЛИ! Это 100% межвитковое КЗ внутри катушки.',
  },
  fouled: {
    label: 'Пробой наконечника / залитая свеча',
    kv: '3 кВ',
    burnMs: '—',
    path: 'M 10 92 L 70 92 L 70 82 L 155 82 L 155 58 L 175 78 L 235 86 L 250 92 L 390 92',
    color: '#38bdf8',
    verdict: 'Искра стекает по трещине наконечника или мокрому изолятору на головку блока — напряжение пробоя падает до 3–4 кВ, полка завалена.',
  },
};

export const IgnitionSparkInfographic: React.FC = () => {
  const [tab, setTab] = useState<'scope' | 'cop'>('scope');
  const [fault, setFault] = useState<SparkFault>('short-coil');
  const [copPins, setCopPins] = useState<2 | 3 | 4>(4);
  const d = SPARK_DATA[fault];

  return (
    <div className="bg-slate-900 text-slate-100 border border-amber-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-400">
            <Flame className="w-4 h-4" />
            Инфографика · Система зажигания
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Осциллограмма искры (как читать дефект) и распиновка катушек COP 2/3/4-pin
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('scope')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'scope' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Осциллограмма искры
          </button>
          <button
            type="button"
            onClick={() => setTab('cop')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'cop' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Катушки 2 / 3 / 4-pin
          </button>
        </div>
      </div>

      {tab === 'scope' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(SPARK_DATA) as SparkFault[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setFault(k)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                  fault === k ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {SPARK_DATA[k].label}
              </button>
            ))}
          </div>

          <svg viewBox="0 0 400 115" className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800 select-none">
            <line x1="10" y1="92" x2="390" y2="92" stroke="#334155" strokeWidth="1" />
            <text x="95" y="76" fill="#94a3b8" fontSize="12">Накопление (Dwell)</text>
            <text x="172" y="22" fill="#fbbf24" fontSize="12" fontWeight="bold">Пробой: {d.kv}</text>
            <text x="275" y="64" fill="#94a3b8" fontSize="12">Затухание</text>
            <path d={d.path} fill="none" stroke={d.color} strokeWidth="3" strokeLinejoin="round" />
          </svg>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-slate-200 font-semibold">{d.verdict}</span>
            <span className="font-mono text-amber-300 shrink-0 font-bold">
              Пробой: {d.kv} · Горение: {d.burnMs}
            </span>
          </div>
        </div>
      )}

      {tab === 'cop' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {([2, 3, 4] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setCopPins(p)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
                  copPins === p ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                Катушка {p}-pin
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs font-mono">
            <div className="p-3 rounded-xl bg-slate-950 border border-rose-500/40">
              <div className="text-rose-400 font-bold">Пин 1: +12 В (IGN)</div>
              <div className="font-sans text-slate-400 mt-1">Силовое питание с главного реле или преда.</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-sky-500/40">
              <div className="text-sky-400 font-bold">
                Пин 2: {copPins === 2 ? 'Силовой ключ В ЭБУ' : 'Сигнал IGT (5 В от ЭБУ)'}
              </div>
              <div className="font-sans text-slate-400 mt-1">
                {copPins === 2
                  ? 'Здесь ЭБУ сам рвёт силовой ток — видны выбросы 300–400 В!'
                  : 'Слаботочный импульс 5 В: силовой транзистор IGBT спрятан внутри катушки.'}
              </div>
            </div>
            {copPins >= 3 && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-700">
                <div className="text-slate-200 font-bold">Пин 3: Масса GND</div>
                <div className="font-sans text-slate-400 mt-1">Силовая масса встроенного ключа на ГБЦ/кузов.</div>
              </div>
            )}
            {copPins === 4 && (
              <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/40">
                <div className="text-emerald-400 font-bold">Пин 4: Обратная связь (IGF)</div>
                <div className="font-sans text-slate-400 mt-1">
                  На Toyota/Lexus: если катушка не прислала IGF, ЭБУ через 2 секунды отрубает форсунки!
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
