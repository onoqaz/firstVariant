import React, { useState } from 'react';
import { Lightbulb, Wrench } from 'lucide-react';

interface LightingAndBodyInfographicProps {
  defaultTab?: 'lighting' | 'body';
}

export const LightingAndBodyInfographic: React.FC<LightingAndBodyInfographicProps> = ({
  defaultTab = 'lighting',
}) => {
  const [tab, setTab] = useState<'lighting' | 'body'>(defaultTab);
  const [tailBadGround, setTailBadGround] = useState(true);
  const [wiperState, setWiperState] = useState<'on' | 'park-ok' | 'park-bad'>('park-bad');

  return (
    <div className="bg-slate-900 text-slate-100 border border-sky-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-400">
            <Lightbulb className="w-4 h-4" />
            Инфографика · Свет и кузовная электрика
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            «Цветомузыка» в фонаре из-за массы и доводчик дворников + гофра двери
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('lighting')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'lighting' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Масса фонаря (М06)
          </button>
          <button
            type="button"
            onClick={() => setTab('body')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'body' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Дворники и гофра (М07)
          </button>
        </div>
      </div>

      {tab === 'lighting' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-300">
              В условной цепи с нитями накала и общим возвратом сравните путь тока. При реальном симптоме нужна запись обеих ветвей.
            </span>
            <button
              type="button"
              onClick={() => setTailBadGround((v) => !v)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                tailBadGround ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'
              }`}
            >
              {tailBadGround ? 'Обрыв массы фонаря (Цветомузыка!)' : 'Масса фонаря чистая'}
            </button>
          </div>

          <svg viewBox="0 0 460 135" className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800 select-none">
            <rect x="14" y="18" width="120" height="36" rx="8" fill="#1e293b" stroke="#ef4444" strokeWidth="2" />
            <text x="74" y="40" textAnchor="middle" fill="#f87171" fontSize="12" fontWeight="bold">+12 В Стоп-сигнал</text>
            <path d="M 134 36 L 235 36" stroke="#ef4444" strokeWidth="4" />

            <circle cx="265" cy="36" r="20" fill={tailBadGround ? '#f97316' : '#ef4444'} fillOpacity={tailBadGround ? 0.4 : 0.9} stroke="#ef4444" strokeWidth="2" />
            <text x="265" y="40" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">Стоп</text>

            <circle cx="265" cy="96" r="20" fill={tailBadGround ? '#facc15' : '#1e293b'} fillOpacity={tailBadGround ? 0.55 : 0.4} stroke="#facc15" strokeWidth="2" />
            <text x="265" y="100" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">Повор.</text>

            <path d="M 285 36 L 330 36 L 330 96 L 285 96" fill="none" stroke={tailBadGround ? '#f97316' : '#64748b'} strokeWidth="4" />
            <path
              d={tailBadGround ? 'M 330 66 L 370 66 M 390 66 L 420 66' : 'M 330 66 L 420 66'}
              stroke={tailBadGround ? '#ef4444' : '#22c55e'}
              strokeWidth="4"
            />
            <text x="385" y="50" textAnchor="middle" fill={tailBadGround ? '#f87171' : '#34d399'} fontSize="12" fontWeight="900">
              {tailBadGround ? 'ОБРЫВ МАССЫ!' : 'Масса кузова'}
            </text>
            {tailBadGround && (
              <path d="M 245 96 L 130 96" stroke="#f97316" strokeWidth="3.5" strokeDasharray="6 4" />
            )}
            <text x="230" y="118" textAnchor="middle" fill={tailBadGround ? '#fb923c' : '#94a3b8'} fontSize="12" fontWeight="bold">
              {tailBadGround ? 'Возможен путь через соседнюю нить' : 'Штатный возврат модели к АКБ−'}
            </text>
          </svg>
        </div>
      )}

      {tab === 'body' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-extrabold inline-flex items-center gap-1 text-sky-400">
                <Wrench className="w-3.5 h-3.5" />
                Концевик парковки дворников
              </span>
              <div className="flex gap-1">
                {(
                  [
                    { id: 'on', label: 'ВКЛ' },
                    { id: 'park-ok', label: 'ВЫКЛ (доводка)' },
                    { id: 'park-bad', label: 'Грязь контакта' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setWiperState(s.id)}
                    className={`px-2 py-1 rounded-lg font-bold ${
                      wiperState === s.id ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-slate-300 leading-relaxed">
              {wiperState === 'on' && 'В этой схеме выбран отдельный путь скорости; фактическое движение проверяется отдельно.'}
              {wiperState === 'park-ok' && 'В модели цепь парковки поддерживает питание после OFF до заданной позиции; реальная топология определяется схемой.'}
              {wiperState === 'park-bad' && 'В модели отдельный путь парковки разорван: OFF прекращает движение раньше парковки; выбранная скорость может работать.'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="font-extrabold text-amber-400">Ловушка гофры водительской двери / багажника</div>
            <p className="text-slate-300 leading-relaxed">
              Повторный изгиб может повредить проводник или контакт. Отказ нескольких функций в B — гипотеза общего пути; подтвердите A→B→A и питание/возврат.
            </p>
            <div className="text-emerald-400 font-bold">
              Метод соединения, провод и фиксация по спецификации жгута; жёсткий стык вне подвижного участка, если допускается.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
