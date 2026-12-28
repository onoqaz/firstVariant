import React, { useState } from 'react';
import { Flame, Scale } from 'lucide-react';

export const EngineAirFuelInfographic: React.FC = () => {
  const [tab, setTab] = useState<'pcv-egr' | 'scale'>('pcv-egr');
  const [pcvMode, setPcvMode] = useState<'ok' | 'pcv-leak' | 'frozen' | 'egr-stuck'>('pcv-leak');
  const [rpmMode, setRpmMode] = useState<'idle' | '3000'>('idle');
  const [mixFault, setMixFault] = useState<'ok' | 'vac' | 'pump' | 'injector'>('vac');

  // Mixture balance scale angle & STFT
  let stftVal = '+1.0%';
  let tiltDeg = 0; // negative = lean (more air than MAF measured / less fuel), positive = rich
  let verdict = 'Условный состав бензина: 14,7 кг воздуха на 1 кг топлива при λ=1. Целевой состав зависит от топлива и режима.';

  if (mixFault === 'vac') {
    if (rpmMode === 'idle') {
      stftVal = '+24.0% (добавление)';
      tiltDeg = -14;
      verdict = 'В этой модели малая нагрузка и положительная коррекция поддерживают гипотезу неучтённого воздуха; нужен отдельный отчёт герметичности.';
    } else {
      stftVal = '+3.2% (модель)';
      tiltDeg = -2;
      verdict = 'При большем расходе в модели коррекция уменьшилась. Одной сравнительной записи недостаточно для локализации.';
    }
  } else if (mixFault === 'pump') {
    if (rpmMode === 'idle') {
      stftVal = '+2.5% (модель)';
      tiltDeg = -2;
      verdict = 'При малой нагрузке отклонение мало. Это не подтверждает производительность насоса во всех режимах.';
    } else {
      stftVal = '+23.5% (добавление)';
      tiltDeg = -14;
      verdict = 'В модели под нагрузкой коррекция больше. Требуется сопоставимый отчёт подачи и достоверности датчиков.';
    }
  } else if (mixFault === 'injector') {
    stftVal = rpmMode === 'idle' ? '-19.0% (уменьшение)' : '-12.0% (уменьшение)';
    tiltDeg = 12;
    verdict = 'Отрицательная коррекция совместима с избыточной подачей, но течь форсунки подтверждает отдельный профессиональный отчёт.';
  }

  return (
    <div className="bg-slate-900 text-slate-100 border border-emerald-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
            <Flame className="w-4 h-4" />
            Инфографика · Дыхание и питание мотора
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            ВКГ, EGR и условный состав смеси
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('pcv-egr')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'pcv-egr' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            ВКГ и EGR в разрезе
          </button>
          <button
            type="button"
            onClick={() => setTab('scale')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
              tab === 'scale' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            Весы 14.7 : 1 (STFT)
          </button>
        </div>
      </div>

      <p className="text-xs text-slate-300">Схемы и значения учебные, не OEM-параметры; не вскрывать топливную систему.</p>
      {tab === 'pcv-egr' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'ok', label: 'Норма' },
                { id: 'pcv-leak', label: 'Рваная мембрана ВКГ' },
                { id: 'frozen', label: 'Замёрз сапун ВКГ' },
                { id: 'egr-stuck', label: 'Заклинил открытый EGR' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPcvMode(m.id)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                  pcvMode === m.id ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <svg viewBox="0 0 500 180" className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800 select-none">
            {/* Air intake -> MAF -> Throttle -> Intake Manifold */}
            <rect x="12" y="24" width="76" height="32" rx="6" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
            <text x="50" y="44" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="bold">MAF (ДМРВ)</text>
            <path d="M 88 40 L 146 40" stroke="#38bdf8" strokeWidth="5" />
            <circle cx="158" cy="40" r="12" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
            <text x="158" y="20" textAnchor="middle" fill="#94a3b8" fontSize="11">Дроссель</text>
            <path d="M 170 40 L 245 40 L 245 78" fill="none" stroke="#38bdf8" strokeWidth="5" />

            {/* Cylinder block */}
            <rect x="200" y="78" width="110" height="84" rx="10" fill="#1e293b" stroke="#64748b" strokeWidth="2" />
            <text x="255" y="108" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900">ЦИЛИНДР</text>
            <text x="255" y="128" textAnchor="middle" fill="#94a3b8" fontSize="12">Картер (газы)</text>

            {/* PCV / ВКГ loop */}
            <path
              d="M 200 138 L 135 138 L 135 90"
              fill="none"
              stroke={pcvMode === 'frozen' ? '#ef4444' : '#eab308'}
              strokeWidth="4"
            />
            <rect
              x="102"
              y="62"
              width="72"
              height="28"
              rx="6"
              fill={pcvMode === 'pcv-leak' ? '#7c2d12' : '#0f172a'}
              stroke={pcvMode === 'pcv-leak' ? '#f97316' : '#eab308'}
              strokeWidth="2"
            />
            <text x="138" y="80" textAnchor="middle" fill="#fef08a" fontSize="11" fontWeight="800">
              {pcvMode === 'frozen' ? 'ЛЁД! ПРОБКА' : pcvMode === 'pcv-leak' ? 'ДЫРА ВКГ!' : 'Клапан ВКГ'}
            </text>
            <path
              d="M 174 72 L 245 72"
              stroke={pcvMode === 'frozen' ? '#475569' : pcvMode === 'pcv-leak' ? '#f97316' : '#eab308'}
              strokeWidth="3.5"
              strokeDasharray={pcvMode === 'pcv-leak' ? '6 4' : undefined}
            />

            {/* Unmetered air leak into PCV */}
            {pcvMode === 'pcv-leak' && (
              <g>
                <path d="M 60 76 L 102 76" stroke="#f97316" strokeWidth="4" />
                <text x="55" y="96" textAnchor="middle" fill="#fb923c" fontSize="12" fontWeight="900">
                  Подсос мимо MAF!
                </text>
              </g>
            )}

            {/* Oil seal blow-out on frozen PCV */}
            {pcvMode === 'frozen' && (
              <text x="255" y="152" textAnchor="middle" fill="#f87171" fontSize="12" fontWeight="900">
                Риск роста давления
              </text>
            )}

            {/* Exhaust & EGR loop */}
            <path d="M 310 100 L 420 100" stroke="#94a3b8" strokeWidth="5" />
            <text x="442" y="104" fill="#94a3b8" fontSize="12" fontWeight="bold">Выхлоп</text>
            <path
              d="M 370 100 L 370 40 L 245 40"
              fill="none"
              stroke={pcvMode === 'egr-stuck' ? '#ef4444' : '#64748b'}
              strokeWidth={pcvMode === 'egr-stuck' ? 5 : 3}
            />
            <rect
              x="332"
              y="26"
              width="78"
              height="28"
              rx="6"
              fill={pcvMode === 'egr-stuck' ? '#7f1d1d' : '#0f172a'}
              stroke={pcvMode === 'egr-stuck' ? '#ef4444' : '#64748b'}
              strokeWidth="2"
            />
            <text x="371" y="44" textAnchor="middle" fill="#ffffff" fontSize="11" fontWeight="800">
              {pcvMode === 'egr-stuck' ? 'EGR ЗАКЛИНИЛ' : 'Клапан EGR'}
            </text>
          </svg>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200">
            {pcvMode === 'ok' &&
              'PCV дозирует поток картерных газов, EGR возвращает часть выхлопа в предусмотренных режимах. Архитектура и управление различаются.'}
            {pcvMode === 'pcv-leak' &&
              'В выбранной модели непредусмотренный поток через PCV меняет учёт воздуха. Нужны отдельное наблюдение и локализация.'}
            {pcvMode === 'frozen' &&
              'Ограничение вентиляции может повысить картерное давление. Реальная проверка и критерий по изготовителю.'}
            {pcvMode === 'egr-stuck' &&
              'В модели неожиданный поток EGR ухудшает устойчивость. Состав выхлопа различается; сравнивают запрос и фактический отклик.'}
          </div>
        </div>
      )}

      {tab === 'scale' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'ok', label: 'Норма' },
                  { id: 'vac', label: 'Подсос воздуха' },
                  { id: 'pump', label: 'Уставший насос' },
                  { id: 'injector', label: 'Льющая форсунка' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setMixFault(f.id)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                    mixFault === f.id ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setRpmMode('idle')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  rpmMode === 'idle' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                Холостой ход (750)
              </button>
              <button
                type="button"
                onClick={() => setRpmMode('3000')}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                  rpmMode === '3000' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                Больший расход (модель)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center p-3.5 rounded-xl bg-slate-950 border border-slate-800">
            <div className="md:col-span-6">
              <svg viewBox="0 0 320 125" className="w-full h-auto select-none">
                <polygon points="160,65 142,115 178,115" fill="#334155" />
                <g transform={`rotate(${tiltDeg} 160 65)`}>
                  <line x1="40" y1="65" x2="280" y2="65" stroke="#94a3b8" strokeWidth="5" strokeLinecap="round" />
                  <rect x="28" y="34" width="84" height="28" rx="6" fill="#0ea5e9" />
                  <text x="70" y="52" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="900">Воздух (14.7)</text>
                  <rect x="208" y="34" width="84" height="28" rx="6" fill="#f59e0b" />
                  <text x="250" y="52" textAnchor="middle" fill="#0f172a" fontSize="12" fontWeight="900">Топливо (1.0)</text>
                </g>
              </svg>
            </div>
            <div className="md:col-span-6 space-y-2">
              <div className="text-xs text-slate-400">Синтетическая запись STFT:</div>
              <div
                className={`text-2xl font-black font-mono ${
                  Math.abs(tiltDeg) > 4 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {stftVal}
              </div>
              <p className="text-xs text-slate-200 leading-relaxed">{verdict}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
