import React, { useState } from 'react';
import { Cpu, ShieldAlert } from 'lucide-react';

export const AdvancedNetsInfographic: React.FC = () => {
  const [tab, setTab] = useState<'most' | 'dtcoff'>('most');
  const [mostBypassed, setMostBypassed] = useState(false);
  const [mafUnplugged, setMafUnplugged] = useState(true);
  const [badTune, setBadTune] = useState(true);

  return (
    <div className="bg-slate-900 text-slate-100 border border-violet-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-violet-400">
            <Cpu className="w-4 h-4" />
            Инфографика · Оптоволокно MOST и кривые прошивки (DTC Off)
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Почему молчит вся музыка из-за одного блока и как поймать вырезанную маску ошибок
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('most')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'most' ? 'bg-violet-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Кольцо MOST (заглушка)
          </button>
          <button
            type="button"
            onClick={() => setTab('dtcoff')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'dtcoff' ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Кривая прошивка DTC Off
          </button>
        </div>
      </div>

      {tab === 'most' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">
              В шине MOST свет бежит строго по замкнутому кольцу. Умер один ТВ-тюнер в багажнике — погасли усилитель и магнитола:
            </span>
            <button
              type="button"
              onClick={() => setMostBypassed((v) => !v)}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                mostBypassed ? 'bg-emerald-500 text-slate-950' : 'bg-rose-500 text-white'
              }`}
            >
              {mostBypassed ? 'Оптическая заглушка установлена!' : 'Поставить оптическую заглушку (петлю)'}
            </button>
          </div>

          <svg viewBox="0 0 460 120" className="w-full h-auto bg-slate-950 rounded-xl border border-slate-800 select-none">
            <path
              d="M 85 35 L 220 35 L 220 85 L 85 85 Z"
              fill="none"
              stroke={mostBypassed ? '#ef4444' : '#475569'}
              strokeWidth="3"
            />
            <rect x="20" y="18" width="90" height="34" rx="8" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
            <text x="65" y="39" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">Магнитола ГУ</text>

            <rect x="190" y="18" width="95" height="34" rx="8" fill="#1e293b" stroke={mostBypassed ? '#22c55e' : '#64748b'} strokeWidth="2" />
            <text x="237" y="39" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">Усилитель</text>

            <rect x="190" y="70" width="95" height="34" rx="8" fill="#1e293b" stroke={mostBypassed ? '#22c55e' : '#64748b'} strokeWidth="2" />
            <text x="237" y="91" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">Навигация</text>

            <rect x="330" y="42" width="114" height="38" rx="8" fill={mostBypassed ? '#0f172a' : '#7f1d1d'} stroke={mostBypassed ? '#22c55e' : '#ef4444'} strokeWidth="2" />
            <text x="387" y="65" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">
              {mostBypassed ? 'Петля (OK)' : 'ТВ-тюнер МЁРТВ'}
            </text>
            <path
              d="M 285 35 L 330 55 M 330 68 L 285 85"
              fill="none"
              stroke={mostBypassed ? '#ef4444' : '#475569'}
              strokeWidth="3"
            />
          </svg>
        </div>
      )}

      {tab === 'dtcoff' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setBadTune((v) => !v)}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                badTune ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'
              }`}
            >
              {badTune ? 'Прошивка: «Кривой тюнинг» (DTC Off)' : 'Прошивка: Заводская стоковая'}
            </button>
            <button
              type="button"
              onClick={() => setMafUnplugged((v) => !v)}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                mafUnplugged ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {mafUnplugged ? 'Фишка с ДМРВ (MAF) СНЯТА' : 'Фишка ДМРВ надета'}
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
            <div className="font-bold inline-flex items-center gap-1.5">
              <ShieldAlert className={`w-4 h-4 ${badTune && mafUnplugged ? 'text-rose-400' : 'text-emerald-400'}`} />
              Ответ сканера OBD-II:
            </div>
            <div className="font-mono text-base font-black">
              {!mafUnplugged
                ? '0 ошибок (двигатель работает штатно)'
                : badTune
                  ? 'Ошибок нет (P0000) · Мотор троит, Check НЕ горит!'
                  : 'DTC: P0102 — Низкий сигнал ДМРВ (Check Engine горит!)'}
            </div>
            <div className="text-slate-400">
              {badTune && mafUnplugged
                ? '100% доказательство затёртой маски ошибок в прошивке — откатывайте ЭБУ на заводской сток по CVN перед диагностикой!'
                : 'Здоровая реакция блока управления: обрыв датчика сразу фиксируется кодом DTC.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
