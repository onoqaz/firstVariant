import React, { useState } from 'react';
import { Gauge } from 'lucide-react';

type AcFault = 'ok' | 'low-freon' | 'clogged-rad' | 'bad-txv' | 'dead-comp';

const AC_DATA: Record<
  AcFault,
  { lp: number; hp: number; label: string; symptom: string; action: string }
> = {
  ok: {
    lp: 2.2,
    hp: 13.5,
    label: 'Условная опора',
    symptom: 'Заданный сравнительный режим: LP 2.2, HP 13.5 бар.',
    action: 'Это опора модели, не допуск и не оценка массы заправки.',
  },
  'low-freon': {
    lp: 0.9,
    hp: 6.5,
    label: 'Оба ниже опоры',
    symptom: 'Возможны малая масса, малая производительность или нагрузка.',
    action: 'Сравнить режим и команду/отклик; количество и герметичность подтверждает специалист.',
  },
  'clogged-rad': {
    lp: 3.1,
    hp: 25.0,
    label: 'Оба выше опоры',
    symptom: 'Недостаточная теплоотдача, высокая нагрузка или избыток вещества — гипотезы.',
    action: 'Сопоставить условия, запрос и отклик вентилятора, визуальные данные.',
  },
  'bad-txv': {
    lp: 0.4,
    hp: 21.0,
    label: 'LP ниже / HP выше',
    symptom: 'Возможное ограничение потока; место измерения и температуры важны.',
    action: 'Место дефекта не доказано. Нужен профильный специалист.',
  },
  'dead-comp': {
    lp: 5.5,
    hp: 6.2,
    label: 'Стороны приблизились',
    symptom: 'После остановки или малой заданной производительности возможно штатно.',
    action: 'Проверить разрешение, запрос и фактическое исполнение в записи.',
  },
};

export const AcManifoldInfographic: React.FC = () => {
  const [fault, setFault] = useState<AcFault>('clogged-rad');
  const d = AC_DATA[fault];

  return (
    <div className="bg-slate-900 text-slate-100 border border-cyan-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-cyan-400">
            <Gauge className="w-4 h-4" />
            Инфографика · Манометры кондиционера (LP и HP)
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Сравни синтетические записи LP/HP (избыточные бар). Не нормы для автомобиля.
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(AC_DATA) as AcFault[]).map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setFault(key)}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
              fault === key ? 'bg-cyan-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {AC_DATA[key].label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-3.5 rounded-xl bg-slate-950 border border-sky-500/40 space-y-2">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-sky-400">Низкое давление (LP · Синий)</span>
            <span className="font-mono text-lg font-black text-sky-300">{d.lp.toFixed(1)} бар</span>
          </div>
          <div className="h-3.5 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full bg-sky-500 transition-all" style={{ width: `${Math.min(100, (d.lp / 7) * 100)}%` }} />
          </div>
          <div className="text-[12px] text-slate-400">Опора данного примера: 2.2 бар</div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950 border border-rose-500/40 space-y-2">
          <div className="flex justify-between text-xs font-bold">
            <span className="text-rose-400">Высокое давление (HP · Красный)</span>
            <span className={`font-mono text-lg font-black ${d.hp > 20 ? 'text-rose-400' : 'text-amber-300'}`}>
              {d.hp.toFixed(1)} бар
            </span>
          </div>
          <div className="h-3.5 rounded-full bg-slate-800 overflow-hidden">
            <div
              className={`h-full transition-all ${d.hp > 20 ? 'bg-rose-500' : 'bg-amber-500'}`}
              style={{ width: `${Math.min(100, (d.hp / 28) * 100)}%` }}
            />
          </div>
          <div className="text-[12px] text-slate-400">Опора данного примера: 13.5 бар</div>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
        <div>
          <strong className="text-cyan-300">Что происходит:</strong> {d.symptom}
        </div>
        <div>
          <strong className="text-emerald-400">Следующее доказательство:</strong> {d.action}
        </div>
      </div>
    </div>
  );
};
