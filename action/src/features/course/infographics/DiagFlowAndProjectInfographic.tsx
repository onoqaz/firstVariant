import React, { useState } from 'react';
import { CheckCircle2, Cpu, Flame } from 'lucide-react';

interface DiagFlowProps {
  defaultTab?: 'algo' | 'bench' | 'project';
}

const ALGO_TREES = {
  single: {
    label: '1 функция (насос / фара)',
    steps: [
      '1. Зафиксировать симптом, состояние и схему.',
      '2. Уточнить питание и возврат при предусмотренной нагрузке.',
      '3. Сравнить команду/разрешение и реакцию; реле 85/86, 30/87 только по схеме.',
      '4. Локализовать участок отдельным проверочным измерением, повторить функцию.',
    ],
  },
  can: {
    label: 'Несколько блоков (общая зависимость)',
    steps: [
      '1. Сохранить карту доступности и общие питания/возвраты.',
      '2. Проверить топологию; 120 || 120 = 60 Ом только для заданной изолированной секции.',
      '3. Сравнить обмен и предусмотренные измерения. Никаких отключений критичных блоков под питанием.',
      '4. Разделить ветвь, контакт, питание и узел по разрешённой процедуре.',
    ],
  },
  crank: {
    label: 'Стартер молчит (START)',
    steps: [
      '1. Сохранить условия и проверить состояние источника по OEM.',
      '2. Отдельно оценить команду и разрешение, 50 при применимости.',
      '3. Если разрешения нет, локализовать путь сигнала без обхода блокировок.',
      '4. Если команда есть, сравнить обратный/питающий путь и отклик в заданных условиях.',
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
            Порядок поиска и низкоэнергетическая модель М02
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
            Алгоритм (М27)
          </button>
          <button
            type="button"
            onClick={() => setTab('bench')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
              tab === 'bench' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            Стенд 5 В (М02)
          </button>
          <button
            type="button"
            onClick={() => setTab('project')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'project' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Отчёт проекта (М39)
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
              Условная модель источника 5 В с аппаратным ограничением 10 мА: нагрузка 1 кОм или короткое замыкание. Не реальная автомобильная цепь.
            </span>
            <button
              type="button"
              onClick={() => setBenchShort((v) => !v)}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                benchShort ? 'bg-rose-500 text-white' : 'bg-emerald-500 text-slate-950'
              }`}
            >
              {benchShort ? 'Условное замыкание' : 'Резистор 1 кОм'}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-sans text-slate-400">Ток источника 5 В:</div>
              <div className={`text-xl font-black mt-0.5 ${benchShort ? 'text-amber-400' : 'text-emerald-400'}`}>
                {benchShort ? 'Не более 10 мА' : '5 мА'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-sans text-slate-400">Режим модели:</div>
              <div className={`text-xl font-black mt-0.5 ${benchShort ? 'text-yellow-300' : 'text-slate-500'}`}>
                {benchShort ? 'Ограничение' : '5 В на нагрузке'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-sans">
              <div className="font-bold text-emerald-400">Источник имеет ограничение</div>
              <div className="text-slate-300 mt-0.5">
                {benchShort
                  ? 'Даже ограничение тока не заменяет требования к источнику и оснастке.'
                  : '5 В / 1 кОм = 5 мА, мощность 25 мВт при заданном напряжении.'}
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
            { id: 5, text: '5. Контроль в исходном режиме, статус мониторов и ограничения отчёта' },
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
