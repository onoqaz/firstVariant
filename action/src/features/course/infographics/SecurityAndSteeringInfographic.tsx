import React, { useState } from 'react';
import { KeyRound, Radio } from 'lucide-react';

interface SecurityAndSteeringInfographicProps {
  defaultTab?: 'immo' | 'steering';
}

const KEY_BUTTONS = [
  { id: 'idle', label: 'Не нажато', r: null },
  { id: 'vol+', label: 'Громкость +', r: 330 },
  { id: 'vol-', label: 'Громкость −', r: 680 },
  { id: 'next', label: 'Трек ▶▶', r: 1000 },
  { id: 'mute', label: 'Mute', r: 2000 },
];
export function keyModelVoltage(r:number|null){return r===null?5:5*r/(1000+r);}

export const SecurityAndSteeringInfographic: React.FC<SecurityAndSteeringInfographicProps> = ({
  defaultTab = 'immo',
}) => {
  const [tab, setTab] = useState<'immo' | 'steering'>(defaultTab);
  const [keyScenario, setKeyScenario] = useState<'valid' | 'clone-bad' | 'coil-dead'>('valid');
  const [pressedBtn, setPressedBtn] = useState('vol+');

  const activeKeyBtn = KEY_BUTTONS.find((b) => b.id === pressedBtn) ?? KEY_BUTTONS[0];

  return (
    <div className="bg-slate-900 text-slate-100 border border-violet-500/40 rounded-2xl p-4 md:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-violet-400">
            <KeyRound className="w-4 h-4" />
            Инфографика · Иммобилайзеры, ГУ и мультируль
          </div>
          <div className="text-sm sm:text-base font-extrabold mt-0.5">
            {tab === 'immo'
              ? 'Рукопожатие ключа 125 кГц ↔ IMMO ↔ ЭБУ за 0.2 секунды'
              : 'Низкоэнергетическая модель резистивных кнопок'}
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => setTab('immo')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
              tab === 'immo' ? 'bg-violet-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            Иммобилайзер (М19–20)
          </button>
          <button
            type="button"
            onClick={() => setTab('steering')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
              tab === 'steering' ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Radio className="w-3.5 h-3.5" />
            Мультируль KEY1 (М17–18)
          </button>
        </div>
      </div>

      {tab === 'immo' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'valid', label: 'Свой ключ' },
                { id: 'clone-bad', label: 'Чужая болванка (без чипа)' },
                { id: 'coil-dead', label: 'Обрыв антенны 125 кГц' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setKeyScenario(s.id)}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-bold ${
                  keyScenario === s.id ? 'bg-violet-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-bold text-sky-400">1. Ключ (Транспондер)</div>
              <div className="text-slate-300 mt-1">
                {keyScenario === 'clone-bad' ? 'Чип пустой или чужой!' : 'Родной чип внутри пластика.'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-bold text-amber-400">2. Кольцо-антенна 125 кГц</div>
              <div className="text-slate-300 mt-1">
                {keyScenario === 'coil-dead' ? 'ОБРЫВ КАТУШКИ (нет поля)!' : 'Запитывает чип без батарейки.'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-bold text-violet-400">3. Блок IMMO</div>
              <div className="text-slate-300 mt-1">
                {keyScenario === 'valid' ? 'Пароль совпал! (LED погас)' : 'Ошибка! Лампа ключика мигает.'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-bold text-emerald-400">4. Разрешение ЭБУ</div>
              <div className={`mt-1 font-bold ${keyScenario === 'valid' ? 'text-emerald-400' : 'text-rose-400'}`}>
                {keyScenario === 'valid'
                  ? 'Форсунки + искра РАЗРЕШЕНЫ!'
                  : 'Стартер крутит, форсунки ЗАБЛОКИРОВАНЫ!'}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'steering' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-300">
            Модель: 5 В, подтяжка 1 кОм и выбранный резистор к общей опоре. Не распиновка руля и не реальная цепь SRS.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {KEY_BUTTONS.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setPressedBtn(b.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold ${
                  pressedBtn === b.id ? 'bg-sky-500 text-white' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-mono">
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-sans text-slate-400">Сопротивление до массы:</div>
              <div className="text-lg font-black text-amber-400 mt-0.5">{activeKeyBtn.r===null?'Разомкнуто':activeKeyBtn.r+' Ом'}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
              <div className="font-sans text-slate-400">Напряжение узла модели:</div>
              <div className="text-lg font-black text-sky-400 mt-0.5">{keyModelVoltage(activeKeyBtn.r).toFixed(2)} В</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 font-sans">
              <div className="text-rose-400 font-bold">Шлейф Clockspring!</div>
              <div className="text-slate-300 mt-0.5">Допустимый ход и фиксация по документации конкретной кассеты. Не измерять линии SRS.</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
