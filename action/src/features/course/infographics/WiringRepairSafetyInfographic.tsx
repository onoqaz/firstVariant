import React, { useState } from 'react';
import { ShieldCheck, Wrench } from 'lucide-react';

export const WiringRepairSafetyInfographic: React.FC = () => {
  const [tab, setTab] = useState<'crimp' | 'safety'>('crimp');
  const [stressTested, setStressTested] = useState(true);
  const [safetyTopic, setSafetyTopic] = useState<'uzo' | 'co' | 'fire' | 'eco'>('uzo');

  const SAFETY_CARDS = {
    uzo: {
      title: 'Защищённая сеть и исправный инструмент',
      text: 'Влага, повреждённый кабель и сеть создают риск смертельного удара. УЗО не гарантирует спасение; подходящая защита и заземление определяются специалистом по местным нормам.',
    },
    co: {
      title: 'Вытяжка отработанных газов (CO без цвета и запаха)',
      text: 'CO опасен без запаха и цвета. Для работающего двигателя необходима оборудованная вытяжка у источника и достаточная вентиляция; домашний закрытый гараж не подходит.',
    },
    fire: {
      title: 'Пожарная безопасность и эвакуация',
      text: 'Класс огнетушителя выбирают под конкретные риски. При дыме/огне и подозрении на батарею EV: эвакуация, отойти, вызвать пожарных. Не тушить тяговую батарею самостоятельно.',
    },
    eco: {
      title: 'Утилизация: АКБ, фреон, лампы D1S/D3S (ртуть)',
      text: 'Разделять батареи по химии, электронику, лампы и хладагенты; обращаться по паспортам и местным требованиям. Хладагент собирает обученный специалист подходящим оборудованием.',
    },
  };

  return (
    <div className="bg-slate-900 text-slate-100 border border-emerald-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
            <Wrench className="w-4 h-4" />
            Инфографика · Монтаж проводки и охрана труда (М03)
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Условное сравнение соединений и контроль рисков
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('crimp')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'crimp' ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Монтаж проводки
          </button>
          <button
            type="button"
            onClick={() => setTab('safety')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'safety' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Безопасность бокса
          </button>
        </div>
      </div>

      {tab === 'crimp' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">Синтетические результаты трёх вариантов; не прогноз реального ресурса:</span>
            <button
              type="button"
              onClick={() => setStressTested((v) => !v)}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                stressTested ? 'bg-rose-500 text-white' : 'bg-sky-500 text-white'
              }`}
            >
              {stressTested ? 'Модель: после циклов' : 'Модель: исходно'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="font-bold text-slate-200">1. Скрутка + ПВХ-изолента</div>
              <div className={`font-mono text-base font-black ${stressTested ? 'text-rose-400' : 'text-emerald-400'}`}>
                {stressTested ? '3.2 Ом · Зелень!' : '0.02 Ом (пока держит)'}
              </div>
              <p className="text-slate-400">
                Случайное соединение не подтверждает удержание и герметизацию. Видимая коррозия — один из возможных дефектов.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="font-bold text-slate-200">2. Пайка в гофре двери</div>
              <div className={`font-mono text-base font-black ${stressTested ? 'text-rose-400' : 'text-emerald-400'}`}>
                {stressTested ? 'ОБРЫВ ПО КРАЮ ПРИПОЯ!' : '0.002 Ом'}
              </div>
              <p className="text-slate-400">
                Жёсткий участок может перенести напряжение на границу припоя. Способ и место ремонта определяет изготовитель.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/50 space-y-1">
              <div className="font-bold text-emerald-400">3. Обжим гильзой + клеевая термоусадка</div>
              <div className="font-mono text-base font-black text-emerald-400">0.002 Ом (пример)</div>
              <p className="text-slate-300">
                Подходящий обжим и герметизация по регламенту; правильность доказывают контроль и испытания.
              </p>
            </div>
          </div>
        </div>
      )}

      {tab === 'safety' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'uzo', label: 'Защита сети' },
                { id: 'co', label: 'Вытяжка CO' },
                { id: 'fire', label: 'Пожар' },
                { id: 'eco', label: 'Экология (АКБ/Ртуть)' },
              ] as const
            ).map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setSafetyTopic(k.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  safetyTopic === k.id ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {k.label}
              </button>
            ))}
          </div>
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
            <div className="font-extrabold text-amber-400 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4" />
              {SAFETY_CARDS[safetyTopic].title}
            </div>
            <p className="text-slate-200 leading-relaxed">{SAFETY_CARDS[safetyTopic].text}</p>
          </div>
        </div>
      )}
    </div>
  );
};
