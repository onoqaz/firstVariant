import React, { useState } from 'react';
import { BatteryCharging, Snowflake, Zap } from 'lucide-react';

interface BatteryWinterInfographicProps {
  defaultTab?: 'winter' | 'mv';
}

export const BatteryWinterInfographic: React.FC<BatteryWinterInfographicProps> = ({
  defaultTab = 'winter',
}) => {
  const [tab, setTab] = useState<'winter' | 'mv'>(defaultTab);
  const [tempC, setTempC] = useState(-20);
  const [leakFault, setLeakFault] = useState(true);

  // Winter battery physics approximation: +20°C -> 100%, -25°C -> 44%
  const availPct = Math.round(Math.max(40, Math.min(100, 100 - (20 - tempC) * 1.24)));
  const starterNeedPct = Math.round(100 + Math.max(0, 20 - tempC) * 2.1);
  const chargeAcceptA = tempC >= 10 ? 22 : tempC >= 0 ? 14 : tempC >= -10 ? 7 : 3;
  const deficitRisk = availPct < 65 || chargeAcceptA <= 5;

  return (
    <div className="bg-slate-900 text-slate-100 border border-amber-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-400">
            <Snowflake className="w-4 h-4" />
            Инфографика · Живая физика АКБ
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            {tab === 'winter'
              ? 'Почему АКБ умирает в мороз и не заряжается в коротких поездках'
              : 'Поиск паразитной утечки в милливольтах (не вынимая преды!)'}
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('winter')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'winter' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            АКБ на морозе
          </button>
          <button
            type="button"
            onClick={() => setTab('mv')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'mv' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Утечка в мВ
          </button>
        </div>
      </div>

      {tab === 'winter' && (
        <div className="space-y-4">
          <label className="block space-y-1.5 text-xs">
            <div className="flex justify-between font-bold">
              <span className="text-sky-300">Температура на улице (от лета к суровому январю):</span>
              <span className="font-mono text-sm text-amber-300">{tempC > 0 ? `+${tempC}` : tempC} °C</span>
            </div>
            <input
              type="range"
              min="-25"
              max="20"
              step="5"
              value={tempC}
              onChange={(e) => setTempC(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex justify-between font-bold">
                <span>Отдача АКБ (ёмкость и ток CCA):</span>
                <span className={`font-mono font-black ${availPct < 60 ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {availPct}%
                </span>
              </div>
              <div className="h-4 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all ${availPct < 60 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                  style={{ width: `${availPct}%` }}
                />
              </div>
              <p className="text-slate-400">
                В морозе электролит густеет — даже идеальная батарея отдаёт лишь половину паспортного пускового тока.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex justify-between font-bold">
                <span>Аппетит стартера (густое масло):</span>
                <span className="font-mono font-black text-amber-400">{starterNeedPct}% от летней нормы</span>
              </div>
              <div className="h-4 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-amber-500 transition-all"
                  style={{ width: `${Math.min(100, starterNeedPct / 2)}%` }}
                />
              </div>
              <p className="text-slate-400">
                Пока АКБ промерзла, она принимает от генератора всего{' '}
                <strong className="text-sky-300">{chargeAcceptA} А</strong> (за 15 минут до работы уходит в минус!).
              </p>
            </div>
          </div>

          <div
            className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
              deficitRisk
                ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
            }`}
          >
            <BatteryCharging className="w-4 h-4 shrink-0" />
            <span>
              {deficitRisk
                ? `Хронический недозаряд! При ${tempC} °C за 15-минутную поездку генератор не успевает восполнить утренний старт и обогревы.`
                : `Энергобаланс в норме: батарея тёплая, зарядный ток ${chargeAcceptA} А быстро возвращает потраченный на запуск заряд.`}
            </span>
          </div>
        </div>
      )}

      {tab === 'mv' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-300">
              Каждый предохранитель — это калиброванный шунт. Замерь на нём <strong>мВ DC</strong> без разрыва цепи!
            </span>
            <button
              type="button"
              onClick={() => setLeakFault((v) => !v)}
              className={`px-3 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 ${
                leakFault ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'
              }`}
            >
              <Zap className="w-3.5 h-3.5" />
              {leakFault ? 'Неспящий трекер (+420 мА)' : 'Авто уснуло (18 мА)'}
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono">
            {[
              { name: 'F1 ЭБУ 30A', mv: '0.02 мВ', ma: '8 мА', bad: false },
              { name: 'F2 Вент 30A', mv: '0.00 мВ', ma: '0 мА', bad: false },
              { name: 'F3 Насос 15A', mv: '0.00 мВ', ma: '0 мА', bad: false },
              {
                name: 'F4 BCM 15A',
                mv: leakFault ? '2.31 мВ!' : '0.10 мВ',
                ma: leakFault ? '420 мА' : '18 мА',
                bad: leakFault,
              },
            ].map((f) => (
              <div
                key={f.name}
                className={`p-3 rounded-xl border ${
                  f.bad
                    ? 'bg-rose-500/20 border-rose-500 text-rose-200'
                    : 'bg-slate-950 border-slate-800 text-emerald-300'
                }`}
              >
                <div className="text-[11px] font-sans font-bold text-slate-300">{f.name}</div>
                <div className="text-lg font-black mt-1">{f.mv}</div>
                <div className="text-[10px] opacity-80">Ток ветки: {f.ma}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
