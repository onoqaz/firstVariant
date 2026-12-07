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
    label: 'Норма (R134a, +25 °C)',
    symptom: 'Синий (всасывание) ~2.2 бар, Красный (нагнетание) ~13.5 бар. Из дефлекторов +6 °C.',
    action: 'Система исправна, дозаправка не требуется.',
  },
  'low-freon': {
    lp: 0.9,
    hp: 6.5,
    label: 'Мало фреона (утечка)',
    symptom: 'Оба давления завалены вниз: LP < 1.2 бар, HP < 7 бар. Компрессор часто щёлкает или не включается.',
    action: 'Не просто доливать! Найти утечку красителем UV / азотом и поменять уплотнитель.',
  },
  'clogged-rad': {
    lp: 3.1,
    hp: 25.0,
    label: '«Шуба» пуха на радиаторах',
    symptom: 'HP зашкаливает выше 22–25 бар! Вентилятор воет на 100% (ШИМ греется), на светофоре A/C отключается.',
    action: 'Раздвинуть и вымыть «бутерброд» радиаторов ОЖ + конденсора, проверить вращение вентилятора.',
  },
  'bad-txv': {
    lp: 0.4,
    hp: 21.0,
    label: 'Забит / заклинил ТРВ (или фильтр)',
    symptom: 'LP падает почти в вакуум (< 0.5 бар), а HP растёт выше 20 бар — фреон упёрся в пробку.',
    action: 'Замена клапана ТРВ и осушителя, вакуумирование перед заправкой.',
  },
  'dead-comp': {
    lp: 5.5,
    hp: 6.2,
    label: 'Умер компрессор / клапан',
    symptom: 'Давления LP и HP почти выровнялись (~5.5–6.5 бар): компрессор не качает разницу.',
    action: 'Проверить ШИМ на регулирующем клапане компрессора / муфту; при живом питании — менять компрессор.',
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
            Выбери проблему и посмотри, как ведут себя синий (LP) и красный (HP) манометры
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
          <div className="text-[11px] text-slate-400">Норма в работе: 1.8 – 2.5 бар</div>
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
          <div className="text-[11px] text-slate-400">Норма в работе: 11 – 16 бар (выше 22 — авария)</div>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
        <div>
          <strong className="text-cyan-300">Что происходит:</strong> {d.symptom}
        </div>
        <div>
          <strong className="text-emerald-400">Что делать мастеру:</strong> {d.action}
        </div>
      </div>
    </div>
  );
};
