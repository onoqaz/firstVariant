import React, { useState } from 'react';
import { ShieldCheck, Wrench } from 'lucide-react';

export const WiringRepairSafetyInfographic: React.FC = () => {
  const [tab, setTab] = useState<'crimp' | 'safety'>('crimp');
  const [stressTested, setStressTested] = useState(true);
  const [safetyTopic, setSafetyTopic] = useState<'uzo' | 'co' | 'fire' | 'eco'>('uzo');

  const SAFETY_CARDS = {
    uzo: {
      title: 'УЗО 30 мА на все розетки в яме и боксе',
      text: 'Сырой бетонный пол + перебитый провод переноски 220 В = смертельный риск. УЗО отрубает питание за 0.03 секунды ещё до остановки сердца.',
    },
    co: {
      title: 'Вытяжка отработанных газов (CO без цвета и запаха)',
      text: 'Зимой при закрытых воротах угарный газ усыпляет мастера за 5–10 минут. Даже при короткой диагностике на ХХ шланг вытяжки обязателен.',
    },
    fire: {
      title: 'Огнетушитель углекислотный (ОУ) / CO₂ под рукой',
      text: 'Вода при горении проводки вызывает КЗ и разлёт горящего пластика, а порошковый намертво губит все электронные блоки — держи под рукой ОУ.',
    },
    eco: {
      title: 'Утилизация: АКБ, фреон, лампы D1S/D3S (ртуть)',
      text: 'Свинец и серная кислота сжигают почву, пары ртути из разбитой ксеноновой колбы отравляют весь бокс, а фреон собирается станцией.',
    },
  };

  return (
    <div className="bg-slate-900 text-slate-100 border border-emerald-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
            <Wrench className="w-4 h-4" />
            Инфографика · Монтаж проводки и охрана труда (М15)
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            Как соединения переживают 2 зимы реагентов и правила выживания в боксе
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
            <span className="text-slate-300">Сравнение трёх видов соединения под капотом и в гофре двери:</span>
            <button
              type="button"
              onClick={() => setStressTested((v) => !v)}
              className={`px-3 py-1.5 rounded-xl font-bold ${
                stressTested ? 'bg-rose-500 text-white' : 'bg-sky-500 text-white'
              }`}
            >
              {stressTested ? 'Тест: 2 зимы реагентов + 5000 сгибов' : 'Только что сделали (день 1)'}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="font-bold text-slate-200">1. Скрутка + ПВХ-изолента</div>
              <div className={`font-mono text-base font-black ${stressTested ? 'text-rose-400' : 'text-emerald-400'}`}>
                {stressTested ? '3.2 Ом · Зелень!' : '0.02 Ом (пока держит)'}
              </div>
              <p className="text-slate-400">
                ПВХ-клей течёт на морозе и жаре, внутрь засасывает влагу — медь превращается в зелёный порошок.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
              <div className="font-bold text-slate-200">2. Пайка в гофре двери</div>
              <div className={`font-mono text-base font-black ${stressTested ? 'text-rose-400' : 'text-emerald-400'}`}>
                {stressTested ? 'ОБРЫВ ПО КРАЮ ПРИПОЯ!' : '0.002 Ом'}
              </div>
              <p className="text-slate-400">
                Жёсткое олово не гнётся: на 500-м открытии двери жила переламывается прямо по границе пайки.
              </p>
            </div>

            <div className="p-3 rounded-xl bg-slate-950 border border-emerald-500/50 space-y-1">
              <div className="font-bold text-emerald-400">3. Обжим гильзой + клеевая термоусадка</div>
              <div className="font-mono text-base font-black text-emerald-400">0.002 Ом · Герметично!</div>
              <p className="text-slate-300">
                Кример сжимает медь в монолит, а клеевой слой термоусадки намертво запаивает доступ реагентов и воды.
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
                { id: 'uzo', label: 'УЗО 30 мА' },
                { id: 'co', label: 'Вытяжка CO' },
                { id: 'fire', label: 'Огнетушитель CO₂' },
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
