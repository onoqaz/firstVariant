import React, { useState } from 'react';
import { FileCheck2, Flame } from 'lucide-react';

const PROVOCATIONS = [
  { id: 'heat', label: 'Глохнет только на горячую', tool: 'Запись условий и естественного прогрева', how: 'Сопоставь питание, сигнал и метку времени в безопасной модели. Не греть живую цепь феном и не применять аэрозоль.' },
  { id: 'wet', label: 'Сбоит после дождя / мойки', tool: 'Осмотр при безопасном состоянии', how: 'Сохрани историю события, следы влаги и коррозии. Не поливать работающие цепи.' },
  { id: 'bump', label: 'Пропадает на кочках', tool: 'Изолированный учебный жгут 5 В', how: 'Измени положение одного участка, запиши наблюдение, повтори и проверь независимым способом.' },
  { id: 'rare', label: 'Редкий сбой', tool: 'Логгер и применимый TSB', how: 'Проверь руководство, версию и условия. Не провоцируй опасный отказ при движении; связь событий не доказывает причину.' },
];

export const TsbAndBusinessInfographic: React.FC = () => {
  const [tab, setTab] = useState<'intermittent' | 'pricing'>('intermittent');
  const [provId, setProvId] = useState('heat');
  const [tier, setTier] = useState<'scan' | 'diag'>('diag');

  const prov = PROVOCATIONS.find((p) => p.id === provId) ?? PROVOCATIONS[0];

  return (
    <div className="bg-slate-900 text-slate-100 border border-emerald-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
            <FileCheck2 className="w-4 h-4" />
            Инфографика · Плавающие дефекты и экономика диагноста (М38)
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Как безопасно наблюдать плавающий сбой: чтение кодов ≠ диагностика
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('intermittent')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
              tab === 'intermittent' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Условия наблюдения
          </button>
          <button
            type="button"
            onClick={() => setTab('pricing')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'pricing' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Чтение DTC vs Диагностика
          </button>
        </div>
      </div>

      {tab === 'intermittent' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {PROVOCATIONS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setProvId(p.id)}
                className={`px-3 py-1.5 rounded-xl font-bold ${
                  provId === p.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <div>
              <strong className="text-amber-400">Инструмент: </strong>
              <span className="font-bold text-white">{prov.tool}</span>
            </div>
            <p className="text-slate-300 leading-relaxed">{prov.how}</p>
          </div>
        </div>
      )}

      {tab === 'pricing' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTier('scan')}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                tier === 'scan' ? 'bg-slate-600 text-white' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Чтение кодов DTC (условно 1 000 ₽)
            </button>
            <button
              type="button"
              onClick={() => setTier('diag')}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                tier === 'diag' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Согласованный поиск (условно 6 500 ₽)
            </button>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <div className="font-bold text-white">
              {tier === 'scan'
                ? 'Клиент получает доступные коды и ограничения охвата. Код P0171 не доказывает дефект детали.'
                : 'Клиент получает записи гипотез, измерений и вывод с границами; результат может быть промежуточным.'}
            </div>
            <p className="text-slate-400">
              {tier === 'scan'
                ? 'Назови объём и цену согласованного этапа до работы.'
                : 'Стоимость здесь условная. Новый этап только после согласования; не обещай заведомо результат.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
