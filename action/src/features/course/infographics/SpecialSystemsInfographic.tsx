import React, { useState } from 'react';
import { Activity, ShieldAlert } from 'lucide-react';

const HV_STEPS = [
  { id: 1, label: '1. Надеть диэлектрические перчатки класса 0 (1000 В)', dropV: 0 },
  { id: 2, label: '2. Перевести READY OFF и унести ключ на ≥ 5 м от авто', dropV: 40 },
  { id: 3, label: '3. Снять минус 12 В АКБ (разомкнуть контакторы ВВБ)', dropV: 110 },
  { id: 4, label: '4. Вынуть оранжевую чеку Service Disconnect в карман', dropV: 110 },
  { id: 5, label: '5. Выждать 10 мин (разряд конденсаторов) и замерить CAT III < 10 В', dropV: 140 },
];

export const SpecialSystemsInfographic: React.FC = () => {
  const [tab, setTab] = useState<'hv' | 'abs'>('hv');
  const [doneSteps, setDoneSteps] = useState<number[]>([1, 2]);
  const [wheelMoving, setWheelMoving] = useState(true);

  const toggleStep = (id: number) => {
    setDoneSteps((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const dropped = HV_STEPS.filter((s) => doneSteps.includes(s.id)).reduce((a, b) => a + b.dropV, 0);
  const capacitorV = Math.max(0.2, 400 - dropped);
  const safeToTouch = capacitorV < 10;

  return (
    <div className="bg-slate-900 text-slate-100 border border-orange-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-orange-400">
            <ShieldAlert className="w-4 h-4" />
            Инфографика · Гибриды / EV и активный ABS 7/14 мА
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Интерактивный допуск к 400 Вольтам и как читается токовый датчик ABS
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('hv')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'hv' ? 'bg-orange-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            HV Безопасность (400 В)
          </button>
          <button
            type="button"
            onClick={() => setTab('abs')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
              tab === 'abs' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Датчик ABS 7 / 14 мА
          </button>
        </div>
      </div>

      {tab === 'hv' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-7 space-y-2 text-xs">
            {HV_STEPS.map((st) => {
              const checked = doneSteps.includes(st.id);
              return (
                <label
                  key={st.id}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl border cursor-pointer font-semibold ${
                    checked
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                      : 'bg-slate-950 border-slate-800 text-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleStep(st.id)}
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <span>{st.label}</span>
                </label>
              );
            })}
          </div>

          <div className="lg:col-span-5 p-4 rounded-xl bg-slate-950 border border-slate-800 text-center space-y-2">
            <div className="text-xs text-slate-400">Напряжение на конденсаторах инвертора:</div>
            <div className={`text-4xl font-black font-mono ${safeToTouch ? 'text-emerald-400' : 'text-rose-400'}`}>
              {capacitorV.toFixed(1)} В
            </div>
            <div
              className={`p-2.5 rounded-xl text-xs font-extrabold ${
                safeToTouch
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              }`}
            >
              {safeToTouch
                ? 'БЕЗОПАСНО! Допуск к оранжевым кабелям открыт.'
                : 'СМЕРТЕЛЬНО ОПАСНО! Заряд в инверторе ещё не снят.'}
            </div>
          </div>
        </div>
      )}

      {tab === 'abs' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">
              Активный датчик ABS (Холла) нельзя звонить омметром! Блок ABS сам даёт ему питание и считывает пульсации тока <strong>7 мА ↔ 14 мА</strong>:
            </span>
            <button
              type="button"
              onClick={() => setWheelMoving((v) => !v)}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                wheelMoving ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {wheelMoving ? 'Колесо крутится (15 км/ч)' : 'Авто стоит (0 км/ч)'}
            </button>
          </div>

          <svg viewBox="0 0 420 90" className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800">
            <text x="10" y="24" fill="#facc15" fontSize="12" fontWeight="bold">14 мА</text>
            <text x="10" y="68" fill="#38bdf8" fontSize="12" fontWeight="bold">7 мА</text>
            <text x="10" y="84" fill="#ef4444" fontSize="11">0 мА = обрыв!</text>
            <path
              d={
                wheelMoving
                  ? 'M 65 65 L 100 65 L 100 20 L 145 20 L 145 65 L 190 65 L 190 20 L 235 20 L 235 65 L 280 65 L 280 20 L 325 20 L 325 65 L 405 65'
                  : 'M 65 65 L 405 65'
              }
              fill="none"
              stroke="#38bdf8"
              strokeWidth="3"
            />
          </svg>
        </div>
      )}
    </div>
  );
};
