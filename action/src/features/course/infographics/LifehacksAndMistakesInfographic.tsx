import React, { useState } from 'react';
import { CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';

interface LifehacksProps {
  defaultTab?: 'hacks' | 'rule3';
}

const HACKS = [
  {
    id: 'h4',
    title: 'Лампа H4 55 Вт вместо сгоревшего преда',
    text: 'Если пред горит мгновенно — воткни на клеммы гнезда провода с лампой H4. Горит ярко — иди отключать фишки ветки. Погасла — нашёл место КЗ без гор сгоревших предов!',
  },
  {
    id: 'gnd-clip',
    title: 'Чёрный крокодил на массу ДВС при прокрутке',
    text: 'Проверяя питание катушек или стартера, цепляй минус контрольки на блок мотора — сразу увидишь, сколько реально доходит между мотором и плюсом.',
  },
  {
    id: 'swap',
    title: 'Перестановка одинаковых катушек / реле',
    text: 'Ошибка пропуска P0302 переехала на 3-й цилиндр (P0303) после перестановки катушки местами? 100% катушка, без гадания на кофейной гуще.',
  },
  {
    id: 'freeze',
    title: 'Баллончик-фризер против плавающих сбоев ЭБУ',
    text: 'Мотор глохнет только на горячую? Подуй охладителем на ДПКВ или плату блока — если дефект мгновенно исчез, микротрещина поймана за 10 секунд.',
  },
];

export const LifehacksAndMistakesInfographic: React.FC<LifehacksProps> = ({
  defaultTab = 'hacks',
}) => {
  const [tab, setTab] = useState<'hacks' | 'rule3'>(defaultTab);
  const [activeHack, setActiveHack] = useState(HACKS[0].id);
  const [ruleChecks, setRuleChecks] = useState<number[]>([1]);

  const toggleRule = (id: number) => {
    setRuleChecks((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const safeToCondemnEcu = ruleChecks.length === 3;

  return (
    <div className="bg-slate-900 text-slate-100 border border-amber-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-400">
            <Sparkles className="w-4 h-4" />
            Инфографика · Практические приёмы и «Правило 3 проверок»
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Как экономить часы у капота и не приговорить исправный ЭБУ за 80 000 ₽
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('hacks')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'hacks' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Лайфхаки (М17/17b)
          </button>
          <button
            type="button"
            onClick={() => setTab('rule3')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'rule3' ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Правило 3 проверок (М19)
          </button>
        </div>
      </div>

      {tab === 'hacks' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {HACKS.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setActiveHack(h.id)}
                className={`px-3 py-1.5 rounded-xl font-bold ${
                  activeHack === h.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {h.title}
              </button>
            ))}
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 leading-relaxed">
            {(HACKS.find((h) => h.id === activeHack) ?? HACKS[0]).text}
          </div>
        </div>
      )}

      {tab === 'rule3' && (
        <div className="space-y-2.5 text-xs">
          <p className="text-slate-300">
            ЭБУ выходит на замену <strong>ПОСЛЕДНИМ</strong>. Не смей менять блок управления за 60–120 тыс. ₽, пока не отмечены все 3 пункта:
          </p>
          {[
            { id: 1, label: '1. Питание на фишке ЭБУ (+30 и +15) проверено под нагрузкой лампой!' },
            { id: 2, label: '2. Все массы ЭБУ (GND) проверены под нагрузкой — падение ΔU < 0.1 В!' },
            { id: 3, label: '3. Опорные 5 В датчикам не закорочены снаружи, а входные сигналы (ДПКВ) реально доходят до пина!' },
          ].map((r) => {
            const ok = ruleChecks.includes(r.id);
            return (
              <label
                key={r.id}
                className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-semibold ${
                  ok ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200' : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                <input type="checkbox" checked={ok} onChange={() => toggleRule(r.id)} className="w-4 h-4 accent-emerald-500" />
                <span>{r.label}</span>
              </label>
            );
          })}
          <div
            className={`p-3 rounded-xl border font-bold flex items-center gap-2 ${
              safeToCondemnEcu
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-300'
            }`}
          >
            {safeToCondemnEcu ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <ShieldAlert className="w-4 h-4 shrink-0" />}
            <span>
              {safeToCondemnEcu
                ? 'Все 3 проверки пройдены — теперь диагноз «замена/ремонт ЭБУ» железобетонный.'
                : 'СТОП! Без этих 3 проверок 8 из 10 «мёртвых» ЭБУ оказываются целыми — проблема в жгуте!'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
