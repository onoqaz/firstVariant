import React, { useState } from 'react';
import { Gauge } from 'lucide-react';

export const TransmissionAwdInfographic: React.FC = () => {
  const [tab, setTab] = useState<'haldex' | 'at'>('haldex');
  const [clogPct, setClogPct] = useState(75);
  const [atSlip, setAtSlip] = useState(true);

  const pumpCurrentA = (1.6 + (clogPct / 100) * 4.2).toFixed(1);
  const oilBar = Math.max(3, Math.round(34 - (clogPct / 100) * 30));
  const haldexDead = clogPct >= 65;

  return (
    <div className="bg-slate-900 text-slate-100 border border-sky-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-400">
            <Gauge className="w-4 h-4" />
            Инфографика · АКПП / DSG и полный привод Haldex
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Как ловится забитая сетка насоса Haldex по току и пробуксовка АКПП по валам
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('haldex')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'haldex' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Сетка и ток Haldex
          </button>
          <button
            type="button"
            onClick={() => setTab('at')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'at' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Валы ISS vs OSS (P0730)
          </button>
        </div>
      </div>

      {tab === 'haldex' && (
        <div className="space-y-3">
          <label className="block space-y-1 text-xs">
            <div className="flex justify-between font-bold">
              <span className="text-amber-300">Загрязнение сетки насоса Haldex (продукты износа):</span>
              <span className="font-mono">{clogPct}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="95"
              step="5"
              value={clogPct}
              onChange={(e) => setClogPct(Number(e.target.value))}
              className="w-full accent-amber-500"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-sans text-slate-400">Ток насоса в Live Data:</div>
              <div className={`text-xl font-black mt-0.5 ${haldexDead ? 'text-rose-400' : 'text-emerald-400'}`}>
                {pumpCurrentA} А
              </div>
              <div className="font-sans text-[11px] text-slate-400">Норма: 1.5 – 2.5 А</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-sans text-slate-400">Давление сжатия фрикционов:</div>
              <div className={`text-xl font-black mt-0.5 ${haldexDead ? 'text-rose-400' : 'text-sky-400'}`}>
                {oilBar} бар
              </div>
              <div className="font-sans text-[11px] text-slate-400">Для 4WD нужно 20–34 бар</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-sans">
              <div className="font-bold text-slate-300">Итог на приборке:</div>
              <div className={`mt-1 font-bold ${haldexDead ? 'text-rose-400' : 'text-emerald-400'}`}>
                {haldexDead
                  ? 'Насос давится, сгорает предохранитель/коллектор — задняя ось отключена!'
                  : 'Полный привод подключается мгновенно без перегрузки насоса.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'at' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">
              Сравни входной вал <strong>ISS</strong> и выходной вал <strong>OSS</strong> на прямой передаче (1:1):
            </span>
            <button
              type="button"
              onClick={() => setAtSlip((v) => !v)}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                atSlip ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'
              }`}
            >
              {atSlip ? 'Пробуксовка фрикционов (P0730)' : 'Норма (блокировка 1:1)'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-sans text-slate-400">Датчик ISS (вход коробки):</div>
              <div className="text-xl font-black text-sky-400 mt-0.5">2 400 об/мин</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-sans text-slate-400">Датчик OSS (выход на колёса):</div>
              <div className={`text-xl font-black mt-0.5 ${atSlip ? 'text-rose-400' : 'text-emerald-400'}`}>
                {atSlip ? '1 750 об/мин!' : '2 400 об/мин'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-sans">
              <div className="font-bold text-slate-300">Решение ЭБУ (TCU):</div>
              <div className={`mt-1 font-bold ${atSlip ? 'text-rose-400' : 'text-emerald-400'}`}>
                {atSlip
                  ? 'Обороты мотора растут, а машина отстаёт → P0730 и аварийная 3-я передача!'
                  : 'Передаточное число совпадает — датчики и пакет живы.'}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
