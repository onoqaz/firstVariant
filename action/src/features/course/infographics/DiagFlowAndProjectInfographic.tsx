import React, { useState } from 'react';
import { CheckCircle2, Cpu, Flame } from 'lucide-react';

interface DiagFlowProps {
  defaultTab?: 'algo' | 'bench' | 'project';
}

const ALGO_TREES = {
  single: {
    label: '1 узел молчит (насос / фара)',
    steps: [
      '1. Проверить свой предохранитель контролькой 21 Вт с обеих ножек.',
      '2. Проверить реле (30, 86, 85, 87).',
      '3. Применить половинное деление в середине жгута.',
      '4. Проверить питание И массу на самой фишке под нагрузкой!',
    ],
  },
  can: {
    label: 'Отвалились несколько блоков (CAN)',
    steps: [
      '1. Снять АКБ и замерить R между CAN-H и CAN-L (норма 60 Ом).',
      '2. Включить IGN и замерить напряжение к массе (норма 2.6 В и 2.4 В).',
      '3. Если шина лежит — отключать блоки по очереди на Joint Connector.',
      '4. Найти блок или залитый жгут, уронивший всю пару.',
    ],
  },
  crank: {
    label: 'Стартер молчит (тишина при START)',
    steps: [
      '1. Просадка АКБ при повороте ключа (если < 9.5 В — батарея/клеммы).',
      '2. Сигнал 12 В на тонкий провод втягивающего (кл. 50) при положении START.',
      '3. Если на кл. 50 пусто — проверить концевик P/N (АКПП) или сцепления (МКПП), реле стартера и ИММО.',
      '4. Если +12 В на кл. 50 есть — замерить ΔU на массе ДВС и плюсе кл. 30.',
    ],
  },
};

export const DiagFlowAndProjectInfographic: React.FC<DiagFlowProps> = ({
  defaultTab = 'algo',
}) => {
  const [tab, setTab] = useState<'algo' | 'bench' | 'project'>(defaultTab);
  const [algoKey, setAlgoKey] = useState<'single' | 'can' | 'crank'>('single');
  const [benchShort, setBenchShort] = useState(true);
  const [projectSteps, setProjectSteps] = useState<number[]>([1, 2, 3]);

  const toggleProject = (id: number) => {
    setProjectSteps((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="bg-slate-900 text-slate-100 border border-sky-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-sky-400">
            <Cpu className="w-4 h-4" />
            Инфографика · Алгоритмы, Домашний стенд и Проект
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Порядок поиска неисправности и безопасный стенд через лампу H4
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setTab('algo')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'algo' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Алгоритм (М20)
          </button>
          <button
            type="button"
            onClick={() => setTab('bench')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
              tab === 'bench' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Стенд с H4 (М21)
          </button>
          <button
            type="button"
            onClick={() => setTab('project')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'project' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Отчёт проекта (М16)
          </button>
        </div>
      </div>

      {tab === 'algo' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(ALGO_TREES) as ('single' | 'can' | 'crank')[]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setAlgoKey(k)}
                className={`px-3 py-1.5 rounded-xl font-bold ${
                  algoKey === k ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {ALGO_TREES[k].label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {ALGO_TREES[algoKey].steps.map((s) => (
              <div key={s} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 font-semibold text-slate-200">
                {s}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'bench' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-slate-300">
              Зачем включать лампу H4 (55 Вт) последовательно в плюс домашнего блока питания 12 В?
            </span>
            <button
              type="button"
              onClick={() => setBenchShort((v) => !v)}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                benchShort ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'
              }`}
            >
              {benchShort ? 'Случайное КЗ крокодилами!' : 'Штатная нагрузка (реле 0.15 А)'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-sans text-slate-400">Ток на БП 12 В:</div>
              <div className={`text-xl font-black mt-0.5 ${benchShort ? 'text-amber-400' : 'text-emerald-400'}`}>
                {benchShort ? '4.5 А (ограничен!)' : '0.15 А'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-sans text-slate-400">Лампа H4:</div>
              <div className={`text-xl font-black mt-0.5 ${benchShort ? 'text-yellow-300' : 'text-slate-500'}`}>
                {benchShort ? 'ГОРИТ ЯРКО 💡' : 'Тёмная (холодная)'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-sans">
              <div className="font-bold text-emerald-400">Блок питания спасён!</div>
              <div className="text-slate-300 mt-0.5">
                {benchShort
                  ? 'Вместо искр, сгоревшего ЭБУ и защиты БП вся энергия КЗ ушла в спираль H4.'
                  : 'Пока тока мало, холодная спираль H4 проводит ток с сопротивлением < 0.3 Ом.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'project' && (
        <div className="space-y-2.5 text-xs">
          <div className="flex justify-between font-bold">
            <span>Эталонная структура защиты итогового кейса:</span>
            <span className="text-emerald-400">{projectSteps.length} / 5 готово</span>
          </div>
          {[
            { id: 1, text: '1. Жалоба клиента и условия проявления неисправности' },
            { id: 2, text: '2. Pre-Scan всех блоков и проверка базового питания / АКБ' },
            { id: 3, text: '3. Фрагмент электросхемы + 3 ключевых замера (В / ΔU / осциллограмма)' },
            { id: 4, text: '4. Точная локализация (фото дефекта) и качественный ремонт' },
            { id: 5, text: '5. Контрольные замеры под нагрузкой и чистый Post-Scan' },
          ].map((item) => {
            const ok = projectSteps.includes(item.id);
            return (
              <label
                key={item.id}
                className={`flex items-center gap-2 p-2.5 rounded-xl border cursor-pointer font-semibold ${
                  ok ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200' : 'bg-slate-950 border-slate-800 text-slate-300'
                }`}
              >
                <input type="checkbox" checked={ok} onChange={() => toggleProject(item.id)} className="w-4 h-4 accent-emerald-500" />
                {ok && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                <span>{item.text}</span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
};
