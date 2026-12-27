import React, { useState } from 'react';
import { CheckCircle2, ShieldAlert, Sparkles } from 'lucide-react';

interface LifehacksProps {
  defaultTab?: 'hacks' | 'rule3';
}

const HACKS = [
  { id: 'h4', title: 'Нагрузка: сначала ограничения', text: '21 Вт при 12 В — около 1,75 А в нагретом режиме. Холодная нить может потреблять больше. Не заменяй штатный предохранитель лампой и не нагружай сигналы/неизвестные линии. На учебной модели сравни напряжения под заданной безопасной нагрузкой.' },
  { id: 'gnd-clip', title: 'Обе ветви под нагрузкой', text: 'Сравни напряжения на выводах источника и нагрузки и падения по плюсу/обратной ветви в одном разрешённом режиме. Малое падение без тока ничего не доказывает.' },
  { id: 'swap', title: 'A/B-контроль с совместимой деталью', text: 'Только безопасная некритичная модель, подтверждённая совместимость и один фактор изменения. Перенос симптома поддерживает гипотезу, но потревоженный разъём и условия могут объяснить результат.' },
  { id: 'freeze', title: 'Повторяемость температурного сбоя', text: 'Запиши температуру, питание, команду, сигнал и время события. Корреляция не доказывает микротрещину; не нагревай и не охлаждай реальный блок без предусмотренной процедуры.' },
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
            Как получать доказательства и не заменять исправный блок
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
            Лайфхаки (М16/М36)
          </button>
          <button
            type="button"
            onClick={() => setTab('rule3')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'rule3' ? 'bg-rose-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Правило 3 проверок (М04)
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
            Три группы предварительных проверок не заменяют заводской тест-план. Отмечай только подтверждённые действия:
          </p>
          {[
            { id: 1, label: '1. Питание и режимы активации проверены допустимым методом по схеме.' },
            { id: 2, label: '2. Обратные ветви проверены в заданном режиме и сравнены с эталоном.' },
            { id: 3, label: '3. Опоры, связь, входы и управляемые выходы проверены разрешённым способом.' },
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
                ? 'Предварительные условия подтверждены. Продолжи OEM-тест и исключи альтернативы; это ещё не приговор ЭБУ.'
                : 'СТОП: предварительных данных недостаточно для вывода об ЭБУ.'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
