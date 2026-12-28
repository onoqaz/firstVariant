import React, { useState } from 'react';
import { Activity, ShieldAlert } from 'lucide-react';

const HV_STEPS = [
  { id: 1, label: 'Подтверждены точное авто и предусмотренная процедура' },
  { id: 2, label: 'Подтверждены квалификация, допуск и контролируемая зона' },
  { id: 3, label: 'Определены все источники энергии и ограничения системы' },
  { id: 4, label: 'Предусмотрены необходимые средства защиты и контроль' },
  { id: 5, label: 'Независимое подтверждение безопасного состояния специалистом' },
];

export const SpecialSystemsInfographic: React.FC = () => {
  const [tab, setTab] = useState<'hv' | 'abs'>('hv');
  const [doneSteps, setDoneSteps] = useState<number[]>([]);
  const [wheelMoving, setWheelMoving] = useState(true);

  const toggleStep = (id: number) => {
    setDoneSteps((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const completeReview = doneSteps.length === HV_STEPS.length;

  return (
    <div className="bg-slate-900 text-slate-100 border border-orange-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-orange-400">
            <ShieldAlert className="w-4 h-4" />
            Инфографика · Специальные системы (учебная модель)
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Условия профессиональной проверки и условный сигнал ABS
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
            HV: границы допуска
          </button>
          <button
            type="button"
            onClick={() => setTab('abs')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
              tab === 'abs' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            ABS: модель сигнала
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
            <div className="text-xs text-slate-400">Учебная отметка предварительных условий</div>
            <div className="text-3xl text-amber-300 font-black">{doneSteps.length}/{HV_STEPS.length}</div>
            <div className="p-2.5 rounded-xl text-xs font-extrabold bg-rose-500/20 text-rose-300 border border-rose-500/40">
              {completeReview ? 'Список условий рассмотрен. Это НЕ реальный допуск и не доказательство отсутствия напряжения.' : 'Нет оснований начинать работу. Направить квалифицированному специалисту.'}
            </div>
            <p className="text-xs text-slate-300">Галочки не изменяют напряжение и не разрешают касаться HV.</p>
          </div>
        </div>
      )}

      {tab === 'abs' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">
              В этой учебной токовой модели заданы два уровня <strong>7 мА ↔ 14 мА</strong>. Реальные интерфейсы и параметры различаются; не подключать произвольный шунт или омметр.
            </span>
            <button
              type="button"
              onClick={() => setWheelMoving((v) => !v)}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                wheelMoving ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {wheelMoving ? 'Модель движется' : 'Модель стоит'}
            </button>
          </div>

          <svg viewBox="0 0 420 90" className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800">
            <text x="10" y="24" fill="#facc15" fontSize="12" fontWeight="bold">14 мА</text>
            <text x="10" y="68" fill="#38bdf8" fontSize="12" fontWeight="bold">7 мА</text>
            <text x="10" y="84" fill="#ef4444" fontSize="11">0 мА: нужна проверка</text>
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
