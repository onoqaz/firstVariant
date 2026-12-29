import React, { useState } from 'react';
import { Sliders, Wind } from 'lucide-react';

interface TurboAndPxInfographicProps {
  mode: 'turbo' | 'px';
}

export const TurboAndPxInfographic: React.FC<TurboAndPxInfographicProps> = ({ mode }) => {
  // Turbo states
  const [turboScene, setTurboScene] = useState<'idle' | 'wot' | 'liftoff' | 'leak'>('leak');

  // Px & Timing states
  const [pxTab, setPxTab] = useState<'px' | 'chain'>('px');
  const [pxFault, setPxFault] = useState<'ok' | 'clogged-cat' | 'bad-timing'>('clogged-cat');
  const [crankDeg, setCrankDeg] = useState(360);
  const [stretchDeg, setStretchDeg] = useState(2);

  // Piston height from crankDeg (0=TDC compression, 180=BDC power, 360=TDC overlap, 540=BDC intake, 720=TDC)
  const pistonOffset = Math.round(((1 - Math.cos((crankDeg * Math.PI) / 180)) / 2) * 34);
  const strokeName =
    crankDeg < 180
      ? 'Рабочий ход (расширение)'
      : crankDeg < 360
        ? 'Выпуск ОГ'
        : crankDeg < 540
          ? 'Впуск воздуха'
          : 'Сжатие';

  return (
    <div className="bg-slate-900 text-slate-100 border border-emerald-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      {mode === 'turbo' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-400">
                <Wind className="w-4 h-4" />
                Инфографика · Наддув, Вестгейт, Байпас DV и Опрессовка
              </div>
              <div className="text-sm sm:text-base font-extrabold mt-0.5">
                Куда дует воздух и зачем турбине два разных клапана
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'idle', label: 'Холостой ход' },
                { id: 'wot', label: 'Газ в пол (Вестгейт)' },
                { id: 'liftoff', label: 'Бросили газ (Байпас DV)' },
                { id: 'leak', label: 'Трещина интеркулера (P0299)' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setTurboScene(s.id)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                  turboScene === s.id ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <svg viewBox="0 0 490 155" className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800 select-none">
            {/* Air Intake -> Compressor -> Intercooler -> Throttle -> Engine */}
            <rect x="14" y="22" width="76" height="32" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
            <text x="52" y="42" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="bold">Фильтр</text>
            <path d="M 90 38 L 138 38" stroke="#38bdf8" strokeWidth="4" />

            <circle cx="164" cy="38" r="22" fill="#1e293b" stroke="#38bdf8" strokeWidth="2.5" />
            <text x="164" y="42" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="900">Холод.</text>

            {/* Boost pipe to Throttle */}
            <path d="M 186 38 L 350 38" stroke={turboScene === 'wot' ? '#f59e0b' : '#38bdf8'} strokeWidth="6" />
            <rect x="225" y="16" width="88" height="20" rx="4" fill="#0f172a" stroke="#64748b" />
            <text x="269" y="30" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="bold">Интеркулер</text>

            {/* Leak smoke */}
            {turboScene === 'leak' && (
              <g>
                <path d="M 269 38 L 269 8" stroke="#fb923c" strokeWidth="4" />
                <text x="269" y="12" textAnchor="middle" fill="#fb923c" fontSize="12" fontWeight="900">СВИСТ / ДЫМ!</text>
              </g>
            )}

            {/* Bypass DV */}
            <rect
              x="210"
              y="62"
              width="76"
              height="28"
              rx="6"
              fill={turboScene === 'liftoff' ? '#064e3b' : '#0f172a'}
              stroke={turboScene === 'liftoff' ? '#10b981' : '#475569'}
              strokeWidth="2"
            />
            <text x="248" y="80" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="bold">
              {turboScene === 'liftoff' ? 'DV ОТКРЫТ ↺' : 'Байпас DV'}
            </text>
            <path d="M 286 38 L 286 76 M 210 76 L 120 76 L 120 38" fill="none" stroke={turboScene === 'liftoff' ? '#10b981' : '#334155'} strokeWidth="2.5" />

            {/* Throttle & Engine */}
            <circle cx="362" cy="38" r="12" fill={turboScene === 'liftoff' ? '#ef4444' : '#22c55e'} />
            <text x="362" y="18" textAnchor="middle" fill="#94a3b8" fontSize="11">
              {turboScene === 'liftoff' ? 'Заслонка ЗАКР' : 'Дроссель'}
            </text>
            <rect x="394" y="22" width="82" height="114" rx="10" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
            <text x="435" y="70" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900">ДВС</text>
            <text x="435" y="90" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="bold">
              {turboScene === 'idle' ? '0.3 бар abs (модель)' : turboScene === 'wot' ? '2.1 бар abs' : turboScene === 'leak' ? '1.2 бар abs' : 'Сброс'}
            </text>

            {/* Exhaust + Hot Turbine + Wastegate */}
            <path d="M 394 114 L 186 114" stroke="#f97316" strokeWidth="5" />
            <circle cx="164" cy="114" r="22" fill="#431407" stroke="#f97316" strokeWidth="2.5" />
            <text x="164" y="118" textAnchor="middle" fill="#fed7aa" fontSize="11" fontWeight="900">Горяч.</text>
            <rect
              x="215"
              y="124"
              width="98"
              height="24"
              rx="6"
              fill={turboScene === 'wot' ? '#7c2d12' : '#0f172a'}
              stroke="#f97316"
              strokeWidth="2"
            />
            <text x="264" y="140" textAnchor="middle" fill="#fed7aa" fontSize="11" fontWeight="bold">
              {turboScene === 'wot' ? 'Вестгейт сбросил!' : 'Вестгейт (N75)'}
            </text>
          </svg>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200">
            {turboScene === 'idle' && 'Холостой ход: выхлопных газов мало, крыльчатка крутится лениво — во впуске лёгкое разрежение (~0.3 бар abs (модель) абс.).'}
            {turboScene === 'wot' && 'В модели запрос растёт. Реальный предел, стратегия и положение wastegate по изготовителю.'}
            {turboScene === 'liftoff' && 'Резко бросили педаль: дроссель захлопнулся! Байпас (DV) сбрасывает воздух по кругу обратно до турбины, спасая вал от помпажа.'}
            {turboScene === 'leak' && 'В модели отдельный отчёт подтверждает трещину после турбины; P0299 сам не доказывает её. Давление испытания по изготовителю.'}
          </div>
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                <Sliders className="w-4 h-4" />
                Инфографика · Мотор-тестер (Px и ДПКВ+ДПРВ)
              </div>
              <div className="text-sm sm:text-base font-extrabold mt-0.5">
                Как сравнивать условные давления и фазовые записи
              </div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setPxTab('px')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  pxTab === 'px' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                Дыхание цилиндра (Px)
              </button>
              <button
                type="button"
                onClick={() => setPxTab('chain')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  pxTab === 'chain' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                Растяжение цепи ГРМ
              </button>
            </div>
          </div>

          {pxTab === 'px' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: 'ok', label: 'Норма' },
                      { id: 'clogged-cat', label: 'Ограничение выпуска (модель)' },
                      { id: 'bad-timing', label: 'Фазовый сдвиг (модель)' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setPxFault(f.id)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                        pxFault === f.id ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono text-xs text-amber-300">
                  Угол КВ: {crankDeg}° ({strokeName})
                </span>
              </div>

              <input
                type="range"
                min="0"
                max="720"
                step="15"
                value={crankDeg}
                onChange={(e) => setCrankDeg(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                <div className="md:col-span-4 p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-center">
                  <svg viewBox="0 0 130 110" className="w-32 h-auto select-none">
                    <rect x="25" y="14" width="80" height="84" rx="6" fill="#0f172a" stroke="#64748b" strokeWidth="2.5" />
                    <rect x="29" y={24 + pistonOffset} width="72" height="32" rx="4" fill="#94a3b8" />
                    <text x="65" y="10" textAnchor="middle" fill="#facc15" fontSize="11" fontWeight="bold">Свеча (Px)</text>
                  </svg>
                </div>

                <div className="md:col-span-8 p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <svg viewBox="0 0 400 105" className="w-full h-auto">
                    <line x1="20" y1="80" x2="380" y2="80" stroke="#334155" strokeWidth="1.5" />
                    <path
                      d={
                        pxFault === 'clogged-cat'
                          ? 'M 20 18 Q 55 86, 110 86 L 155 86 Q 195 36, 235 80 Q 285 94, 330 62 Q 360 22, 380 18'
                          : pxFault === 'bad-timing'
                            ? 'M 20 18 Q 55 86, 110 86 L 175 86 Q 210 64, 245 86 Q 290 92, 330 60 Q 360 22, 380 18'
                            : 'M 20 18 Q 55 86, 110 86 L 155 86 Q 195 76, 235 82 Q 285 94, 330 62 Q 360 22, 380 18'
                      }
                      fill="none"
                      stroke={pxFault === 'ok' ? '#10b981' : '#f97316'}
                      strokeWidth="3"
                    />
                    <line
                      x1={20 + (crankDeg / 720) * 360}
                      y1="8"
                      x2={20 + (crankDeg / 720) * 360}
                      y2="92"
                      stroke="#facc15"
                      strokeDasharray="4 3"
                      strokeWidth="2"
                    />
                    <text x="195" y="99" textAnchor="middle" fill="#94a3b8" fontSize="11">
                      {pxFault === 'clogged-cat'
                        ? 'Давление на выпуске выше эталона. Нужен независимый отчёт, конкретная причина не доказана.'
                        : pxFault === 'bad-timing'
                          ? 'Открытие выпуска сдвинулось вправо по градусам — ошибка установки ГРМ!'
                          : 'Условный эталон профиля; не универсальные пределы.'}
                    </text>
                  </svg>
                </div>
              </div>
            </div>
          )}

          {pxTab === 'chain' && (
            <div className="space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span>Синхронизация ДПКВ (коленвал) и ДПРВ (распредвал):</span>
                <span className={`px-2.5 py-0.5 rounded-lg font-mono font-bold ${stretchDeg >= 6 ? 'bg-rose-500 text-white' : 'bg-emerald-500/20 text-emerald-300'}`}>
                  Сдвиг: +{stretchDeg}° {stretchDeg >= 6 ? '· сдвиг модели' : '· пример'}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="14"
                step="1"
                value={stretchDeg}
                onChange={(e) => setStretchDeg(Number(e.target.value))}
                className="w-full accent-emerald-500"
              />
              <svg viewBox="0 0 420 95" className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800">
                <text x="10" y="20" fill="#38bdf8" fontSize="12" fontWeight="bold">ДПКВ (60-2)</text>
                <path
                  d="M 10 38 L 40 38 L 40 24 L 52 24 L 52 38 L 64 38 L 64 24 L 76 24 L 76 38 L 130 38 L 130 24 L 142 24 L 142 38 L 154 38 L 154 24 L 166 24 L 166 38 L 400 38"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="2"
                />
                <line x1="130" y1="10" x2="130" y2="85" stroke="#facc15" strokeDasharray="3 3" strokeWidth="1.2" />
                <text x="10" y="64" fill="#f97316" fontSize="12" fontWeight="bold">ДПРВ</text>
                <path
                  d={`M 10 80 L ${122 + stretchDeg * 4.5} 80 L ${122 + stretchDeg * 4.5} 58 L ${172 + stretchDeg * 4.5} 58 L ${172 + stretchDeg * 4.5} 80 L 400 80`}
                  fill="none"
                  stroke={stretchDeg >= 6 ? '#ef4444' : '#f97316'}
                  strokeWidth="2.5"
                />
              </svg>
            </div>
          )}
        </>
      )}
    </div>
  );
};
