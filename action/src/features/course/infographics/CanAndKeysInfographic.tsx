import React, { useState } from 'react';
import { ArrowLeftRight, Radio, Zap } from 'lucide-react';

export const CanAndKeysInfographic: React.FC = () => {
  const [tab, setTab] = useState<'can' | 'hbridge'>('can');
  const [noiseOn, setNoiseOn] = useState(true);
  const [termOpen, setTermOpen] = useState(false);

  const [driveMode, setDriveMode] = useState<'lowside-idle' | 'lowside-fire'>('lowside-idle');
  const [hDir, setHDir] = useState<'fwd' | 'stop' | 'rev'>('fwd');

  return (
    <div className="bg-slate-900 text-slate-100 border border-indigo-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-400">
            <Radio className="w-4 h-4" />
            Инфографика · Сети и силовые ключи ЭБУ
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Защита витой пары CAN от помех, Low-Side ключи и H-мост
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('can')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'can' ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            CAN против помех
          </button>
          <button
            type="button"
            onClick={() => setTab('hbridge')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'hbridge' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Low-Side и H-мост
          </button>
        </div>
      </div>

      {tab === 'can' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-300">
              Сравни одиночный провод и витую пару: помеха от катушки бьёт в оба провода одинаково — и при вычитании <strong>исчезает</strong>!
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setNoiseOn((v) => !v)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  noiseOn ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {noiseOn ? 'Помеха катушки: ВКЛ' : 'Включить помеху катушки'}
              </button>
              <button
                type="button"
                onClick={() => setTermOpen((v) => !v)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  termOpen ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {termOpen ? 'Терминатор: ОБРЫВ (120 Ом)' : 'Терминаторы: 60 Ом (модель)'}
              </button>
            </div>
          </div>

          <svg viewBox="0 0 480 175" className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800 select-none">
            {/* Single wire corrupted */}
            <text x="12" y="24" fill="#94a3b8" fontSize="12" fontWeight="bold">Обычный одиночный провод:</text>
            <path
              d={
                noiseOn
                  ? 'M 12 42 L 80 42 L 85 28 L 95 54 L 105 25 L 115 56 L 125 42 L 220 42 L 228 24 L 236 56 L 245 42 L 460 42'
                  : 'M 12 42 L 80 42 L 80 28 L 150 28 L 150 42 L 240 42 L 240 28 L 320 28 L 320 42 L 460 42'
              }
              fill="none"
              stroke={noiseOn ? '#ef4444' : '#38bdf8'}
              strokeWidth="2.5"
            />
            {noiseOn && <text x="350" y="24" fill="#f87171" fontSize="12" fontWeight="800">Сигнал испорчен помехой!</text>}

            {/* Twisted pair CAN-H & CAN-L */}
            <text x="12" y="80" fill="#fbbf24" fontSize="12" fontWeight="bold">CAN-H + CAN-L (витая пара):</text>
            <path
              d={
                noiseOn
                  ? 'M 12 96 L 90 96 L 95 82 L 105 104 L 115 80 L 125 96 L 225 96 L 232 82 L 240 96 L 460 96'
                  : 'M 12 96 L 80 96 L 80 84 L 150 84 L 150 96 L 240 96 L 240 84 L 320 84 L 320 96 L 460 96'
              }
              fill="none"
              stroke="#fbbf24"
              strokeWidth="2"
            />
            <path
              d={
                noiseOn
                  ? 'M 12 114 L 90 114 L 95 100 L 105 122 L 115 98 L 125 114 L 225 114 L 232 100 L 240 114 L 460 114'
                  : 'M 12 114 L 80 114 L 80 126 L 150 126 L 150 114 L 240 114 L 240 126 L 320 126 L 320 114 L 460 114'
              }
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2"
            />

            {/* Clean Differential result */}
            <text x="12" y="142" fill="#34d399" fontSize="12" fontWeight="bold">Результат в ЭБУ (CAN-H − CAN-L):</text>
            <path
              d="M 12 162 L 80 162 L 80 144 L 150 144 L 150 162 L 240 162 L 240 144 L 320 144 L 320 162 L 460 162"
              fill="none"
              stroke="#10b981"
              strokeWidth="3"
            />
            <text x="355" y="142" fill="#34d399" fontSize="12" fontWeight="800">Идеально чистый 0 и 1!</text>
          </svg>

          <div className="grid grid-cols-3 gap-2.5 text-center font-mono text-xs">
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-slate-400 font-sans">CAN-High</div>
              <div className="text-base font-black text-amber-400">{termOpen ? '2.5 → 4.6 В' : '2.5 → 3.5 В'}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-slate-400 font-sans">CAN-Low</div>
              <div className="text-base font-black text-sky-400">{termOpen ? '2.5 → 0.4 В' : '2.5 → 1.5 В'}</div>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
              <div className="text-slate-400 font-sans">Сопротивление (АКБ снята)</div>
              <div className={`text-base font-black ${termOpen ? 'text-rose-400' : 'text-emerald-400'}`}>
                {termOpen ? '120 Ом (модель: 1 путь)' : '60.2 Ом (модель)'}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'hbridge' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Low-side explanation */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold inline-flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                Low-Side (управление по массе)
              </span>
              <button
                type="button"
                onClick={() => setDriveMode((m) => (m === 'lowside-idle' ? 'lowside-fire' : 'lowside-idle'))}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  driveMode === 'lowside-fire' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {driveMode === 'lowside-fire' ? 'Ключ ЭБУ ЗАМКНУТ!' : 'Покой (ключ разомкнут)'}
              </button>
            </div>
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1.5 font-mono">
              <div>Пин 1 (от реле): <strong className="text-rose-400">+12.6 В постоянно</strong></div>
              <div>
                Пин 2 (к ЭБУ):{' '}
                <strong className={driveMode === 'lowside-fire' ? 'text-emerald-400' : 'text-rose-400'}>
                  {driveMode === 'lowside-fire' ? '0.1 В (ЭБУ замкнул на массу!)' : '+12.6 В (висит через обмотку!)'}
                </strong>
              </div>
            </div>
            <p className="text-[12px] text-slate-400">
              Вот почему в покое на обоих проводах форсунки мультиметр видит +12 В: тока нет, падения на обмотке нет!
            </p>
          </div>

          {/* H-Bridge */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold inline-flex items-center gap-1">
                <ArrowLeftRight className="w-3.5 h-3.5 text-sky-400" />
                H-мост (реверс дросселя / стекла)
              </span>
              <div className="flex gap-1">
                {(
                  [
                    { id: 'fwd', label: 'Открыть ▶' },
                    { id: 'stop', label: 'Стоп' },
                    { id: 'rev', label: '◀ Закрыть' },
                  ] as const
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setHDir(d.id)}
                    className={`px-2 py-1 rounded-lg text-[12px] font-bold ${
                      hDir === d.id ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1">
              <div>
                Активная диагональ:{' '}
                <strong className="font-mono text-sky-400">
                  {hDir === 'fwd' ? 'Q1 (+ левый) + Q4 (− правый)' : hDir === 'rev' ? 'Q2 (+ правый) + Q3 (− левый)' : 'Все 4 транзистора закрыты'}
                </strong>
              </div>
              <div className="text-[12px] text-slate-400">
                Полярность на моторчике: {hDir === 'fwd' ? '+ слева / − справа (вращение ↻)' : hDir === 'rev' ? '− слева / + справа (вращение ↺)' : 'Мотор остановлен'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
