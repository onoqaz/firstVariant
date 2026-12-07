import React, { useState } from 'react';
import { FileCheck2, Flame } from 'lucide-react';

const PROVOCATIONS = [
  {
    id: 'heat',
    label: 'Глохнет только на горячую',
    tool: 'Строительный фен + баллончик-фризер',
    how: 'Записывайте лог/осциллограмму, локально охладите подозреваемый ДПКВ или реле — мгновенный запуск докажет микротрещину.',
  },
  {
    id: 'wet',
    label: 'Сбоит после дождя / мойки',
    tool: 'Пульверизатор с чистой водой (не «Керхер»!)',
    how: 'Опрыскивайте жгуты, разъёмы подкрылков и катушки по одному — в проблемном месте пойдут пропуски или просядет CAN.',
  },
  {
    id: 'bump',
    label: 'Пропадает на кочках',
    tool: 'Диэлектрическая палочка + Wiggle Test',
    how: 'Подключите осциллограф на линию и аккуратно шевелите по одному жгуту руками в пластиковых перчатках.',
  },
  {
    id: 'rare',
    label: 'Ловится раз в 3 дня',
    tool: 'Долговременный логгер + TSB / TPI по VIN',
    how: 'Сначала проверьте заводские бюллетени TSB по VIN: часто это известная бага ПО или разъёма!',
  },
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
            Инфографика · Плавающие дефекты и экономика диагноста (М30)
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Чем спровоцировать «плавающий» сбой и почему чтение ошибок ≠ диагностика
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
            Набор провокатора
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
              Чтение кодов DTC (1 000 ₽ · 10 мин)
            </button>
            <button
              type="button"
              onClick={() => setTier('diag')}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                tier === 'diag' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
              }`}
            >
              Системная диагностика (6 500 ₽ · Результат)
            </button>
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
            <div className="font-bold text-white">
              {tier === 'scan'
                ? 'Клиент получает: распечатку кодов («бедная смесь P0171») и идёт менять датчики наугад на 40 000 ₽.'
                : 'Клиент получает: доказательный отчёт (фото дыма из порванного патрубка ВКГ + замеры STFT + точная смета ремонта).'}
            </div>
            <p className="text-slate-400">
              {tier === 'scan'
                ? 'Главный конфликт в автосервисе: «Я же заплатил за диагностику 1000 ₽, почему машина всё ещё не едет?!» — жёстко разделяйте эти услуги в прайсе до начала работ.'
                : 'Когда клиент видит осциллограмму и цифры экономии на ненужных запчастях — дорогой чек диагноста вызывает благодарность, а не споры.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
