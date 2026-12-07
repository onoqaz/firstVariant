import React, { useState } from 'react';
import { ArrowLeftRight, Cable } from 'lucide-react';

type SchoolId = 'de' | 'jp' | 'us';

interface ThreeSchoolProps {
  defaultSchool?: SchoolId;
}

const SCHOOLS: Record<
  SchoolId,
  {
    name: string;
    batBus: string;
    ignBus: string;
    gndBus: string;
    colors: string;
    note: string;
  }
> = {
  de: {
    name: 'Немецкая (VAG / BMW / Mercedes · DIN)',
    batBus: 'Шина 30 (rt — красный)',
    ignBus: 'Шина 15 (sw/ge — чёрн./жёлт.)',
    gndBus: 'Шина 31 (br — коричневый!)',
    colors: 'Сечение в мм² (напр. 1.5 br — коричневая масса 1.5 мм²)',
    note: 'Главная ловушка: коричневый (br) у немцев — ВСЕГДА МАССА, а не плюс!',
  },
  jp: {
    name: 'Японская и корейская (Toyota / Honda / Hyundai)',
    batBus: 'B+ / AM1 / AM2 (R / W)',
    ignBus: 'IG1 / IG2 / ACC (B-Y)',
    gndBus: 'E1 / E2 (W-B — бел./чёрн.!)',
    colors: 'Буквы без "мм²": L=Синий, W=Белый, B=Чёрный, R=Красный, LG=Салатовый',
    note: 'Главная ловушка: L — это Blue (Синий), а W-B у Toyota — масса!',
  },
  us: {
    name: 'Американская (Ford / GM / Chrysler)',
    batBus: 'Hot at all times (RED)',
    ignBus: 'Hot in Run and Start (PNK/YEL)',
    gndBus: 'G100 / G101 (BLK)',
    colors: 'Номера цепей (Circuit 120) и калибр AWG вместо мм²',
    note: 'Удобная фишка: на странице Power Distribution сразу видно, когда пред под напряжением.',
  },
};

export const ThreeSchoolTranslatorInfographic: React.FC<ThreeSchoolProps> = ({
  defaultSchool = 'de',
}) => {
  const [school, setSchool] = useState<SchoolId>(defaultSchool);
  const [busMode, setBusMode] = useState<'off' | 'ign' | 'bad-gnd'>('ign');
  const [pinView, setPinView] = useState<'pin' | 'wire'>('pin');

  const s = SCHOOLS[school];
  const topRow = pinView === 'pin' ? [1, 2, 3] : [3, 2, 1];
  const botRow = pinView === 'pin' ? [4, 5, 6] : [6, 5, 4];

  return (
    <div className="bg-slate-900 text-slate-100 border border-violet-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-violet-400">
            <Cable className="w-4 h-4" />
            Инфографика · Переводчик 3 школ схем + Зеркало разъёма
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">{s.name}</div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'de', label: 'VAG / BMW (DIN)' },
              { id: 'jp', label: 'Toyota / Kia' },
              { id: 'us', label: 'Ford / GM (US)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSchool(item.id)}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                school === item.id ? 'bg-violet-500 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Bus translator */}
        <div className="lg:col-span-7 p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-300">Обозначения шин на одной и той же цепи:</span>
            <div className="flex gap-1">
              {(
                [
                  { id: 'off', label: 'OFF' },
                  { id: 'ign', label: 'IGN' },
                  { id: 'bad-gnd', label: 'Обрыв массы' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setBusMode(m.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold ${
                    busMode === m.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
            <div className="p-2.5 rounded-xl bg-slate-900 border border-rose-500/40">
              <div className="text-rose-400 font-bold">{s.batBus}</div>
              <div className="font-black text-white mt-1">12.6 В всегда</div>
            </div>
            <div className={`p-2.5 rounded-xl bg-slate-900 border ${busMode === 'off' ? 'border-slate-800' : 'border-amber-500/50'}`}>
              <div className="text-amber-400 font-bold">{s.ignBus}</div>
              <div className="font-black text-white mt-1">{busMode === 'off' ? '0.0 В' : '12.5 В'}</div>
            </div>
            <div className={`p-2.5 rounded-xl bg-slate-900 border ${busMode === 'bad-gnd' ? 'border-rose-500' : 'border-emerald-500/40'}`}>
              <div className="text-slate-300 font-bold">{s.gndBus}</div>
              <div className={`font-black mt-1 ${busMode === 'bad-gnd' ? 'text-rose-400' : 'text-emerald-400'}`}>
                {busMode === 'bad-gnd' ? '+12.4 В (Обрыв!)' : '0.02 В (OK)'}
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-300 space-y-0.5">
            <div><strong className="text-violet-300">Формат схемы:</strong> {s.colors}</div>
            <div className="text-amber-300 font-semibold">{s.note}</div>
          </div>
        </div>

        {/* Connector Mirror */}
        <div className="lg:col-span-5 p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-extrabold">Зеркало 6-pin разъёма</span>
            <button
              type="button"
              onClick={() => setPinView((v) => (v === 'pin' ? 'wire' : 'pin'))}
              className="px-2.5 py-1 rounded-lg text-xs font-bold bg-sky-500 text-white inline-flex items-center gap-1"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              {pinView === 'pin' ? 'Со стороны пинов' : 'Со стороны проводов'}
            </button>
          </div>
          <div className="p-3 rounded-xl bg-slate-900 border-2 border-slate-700 space-y-2">
            <div className="grid grid-cols-3 gap-2">
              {topRow.map((p) => (
                <div
                  key={p}
                  className={`p-2 rounded-lg text-center font-mono text-xs font-black border ${
                    p === 1 ? 'bg-rose-500/20 border-rose-500 text-rose-300' : 'bg-slate-800 border-slate-700'
                  }`}
                >
                  Пин {p}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {botRow.map((p) => (
                <div
                  key={p}
                  className={`p-2 rounded-lg text-center font-mono text-xs font-black border ${
                    p === 6 ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300' : 'bg-slate-800 border-slate-700'
                  }`}
                >
                  Пин {p}
                </div>
              ))}
            </div>
          </div>
          <div className="text-[11px] text-slate-400">
            Смотришь в торец фишки — счёт 1→2→3 слева направо; заходишь иголкой сзади (со стороны проводов) — ряд зеркалится 3→2→1!
          </div>
        </div>
      </div>
    </div>
  );
};
