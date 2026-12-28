import React, { useMemo, useState } from 'react';
import {
  FUSE_COLORS,
  FUSE_RATINGS,
  type FuseRating,
  type FuseType,
} from '../data/toolsData';
import { calculateFuseLeak, calculateWireAndFuse } from '../model/wireDecoder';

export const FuseLeakSection: React.FC = () => {
  const [fuseType, setFuseType] = useState<FuseType>('ATO');
  const [fuseRating, setFuseRating] = useState<FuseRating>(10);
  const [measuredMvStr, setMeasuredMvStr] = useState('1.0');

  const fuseCalc = useMemo(
    () => calculateFuseLeak(fuseType, fuseRating, measuredMvStr),
    [fuseType, fuseRating, measuredMvStr]
  );

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-6">
      <div>
        <h2 className="text-lg font-extrabold">Калькулятор утечки по мВ на предохранителях</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Поставьте щупы на металлические точки сверху предохранителя (предел 200 mV DC) и выберите
          параметры вставки.
        </p>
      </div>

      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
          1. Тип корпуса предохранителя
        </div>
        <div className="grid grid-cols-3 gap-2.5">
          {(['Mini', 'ATO', 'Maxi'] as FuseType[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFuseType(t)}
              className={`min-h-[48px] rounded-xl font-extrabold text-sm border transition-all ${
                fuseType === t
                  ? 'bg-sky-500 text-slate-950 border-sky-500'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
          2. Номинал предохранителя (А)
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
          {FUSE_RATINGS.map((r) => {
            const active = fuseRating === r;
            const color = FUSE_COLORS[r];
            return (
              <button
                key={r}
                type="button"
                onClick={() => setFuseRating(r)}
                className={`min-h-[52px] rounded-xl border p-2 flex flex-col items-center justify-center transition-all ${
                  active
                    ? 'ring-2 ring-amber-500 border-amber-500 bg-amber-500/10'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                }`}
              >
                <span className="w-5 h-2 rounded-full mb-1" style={{ backgroundColor: color.hex }} />
                <span className="text-sm font-black">{r} А</span>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
          3. Измеренное падение (мВ)
        </div>
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 flex items-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={measuredMvStr}
              onChange={(e) => setMeasuredMvStr(e.target.value)}
              className="w-full min-h-[52px] px-4 rounded-xl text-xl font-mono font-black bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-amber-500"
            />
            <span className="px-4 min-h-[52px] flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-sm">
              мВ
            </span>
          </div>
          <div className="flex gap-2">
            {['0.1', '0.5', '1.0', '2.5'].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setMeasuredMvStr(preset)}
                className="min-h-[52px] px-3.5 rounded-xl text-xs font-mono font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div
        className={`p-5 rounded-2xl border-2 ${
          fuseCalc.verdict === 'sleep'
            ? 'bg-emerald-500/10 border-emerald-500/50'
            : fuseCalc.verdict === 'border'
              ? 'bg-amber-500/10 border-amber-500/50'
              : 'bg-rose-500/10 border-rose-500/50'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider opacity-80">
              Расчётный ток через предохранитель ({fuseType} {fuseRating}А · {fuseCalc.rMOhm} мОм)
            </div>
            <div className="text-4xl font-black font-mono mt-1">{fuseCalc.currentMa} мА</div>
          </div>
          <div
            className={`px-4 py-2 rounded-xl text-sm font-black text-center ${
              fuseCalc.verdict === 'sleep'
                ? 'bg-emerald-500 text-slate-950'
                : fuseCalc.verdict === 'border'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-rose-500 text-white'
            }`}
          >
            {fuseCalc.verdict === 'sleep' && 'Спит (норма < 30 мА)'}
            {fuseCalc.verdict === 'border' && 'Погранично (30–50 мА)'}
            {fuseCalc.verdict === 'leak' && 'УТЕЧКА! (> 50 мА)'}
          </div>
        </div>
        {fuseCalc.daysToDrain60Ah !== null && fuseCalc.currentMa > 30 && (
          <p className="mt-3 text-xs font-semibold opacity-90">
            При таком токе утечки АКБ 60 А·ч потеряет половину ёмкости (критично для запуска)
            примерно за <strong>{Math.max(1, fuseCalc.daysToDrain60Ah)} дн.</strong>
          </p>
        )}
      </div>
    </div>
  );
};

export const WireSectionCalcSection: React.FC = () => {
  const [systemVoltage, setSystemVoltage] = useState<12 | 24>(12);
  const [inputMode, setInputMode] = useState<'watts' | 'amps'>('watts');
  const [wattsStr, setWattsStr] = useState('110');
  const [ampsStr, setAmpsStr] = useState('9.2');
  const [wireLengthStr, setWireLengthStr] = useState('4.5');
  const [twoWires, setTwoWires] = useState(false);

  const wireCalc = useMemo(
    () =>
      calculateWireAndFuse({
        systemVoltage,
        inputMode,
        wattsRaw: wattsStr,
        ampsRaw: ampsStr,
        wireLengthRaw: wireLengthStr,
        twoWires,
      }),
    [systemVoltage, inputMode, wattsStr, ampsStr, wireLengthStr, twoWires]
  );

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-6">
      <div>
        <h2 className="text-lg font-extrabold">Калькулятор сечения провода и предохранителя</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Автоматический подбор сечения с учётом падения напряжения на длинных трассах (&gt; 3 м).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Напряжение бортсети
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {([12, 24] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setSystemVoltage(v)}
                className={`min-h-[48px] rounded-xl font-black text-sm border ${
                  systemVoltage === v
                    ? 'bg-sky-500 text-slate-950 border-sky-500'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                }`}
              >
                {v} В (авто)
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Схема минусового провода
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setTwoWires(false)}
              className={`min-h-[48px] px-2 rounded-xl font-bold text-xs border ${
                !twoWires
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
              }`}
            >
              Масса на кузове (1 провод)
            </button>
            <button
              type="button"
              onClick={() => setTwoWires(true)}
              className={`min-h-[48px] px-2 rounded-xl font-bold text-xs border ${
                twoWires
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
              }`}
            >
              Отдельный минус (2 провода)
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setInputMode('watts')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                inputMode === 'watts'
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-200 dark:bg-slate-800'
              }`}
            >
              Ввод в Ваттах (Вт)
            </button>
            <button
              type="button"
              onClick={() => setInputMode('amps')}
              className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                inputMode === 'amps'
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-200 dark:bg-slate-800'
              }`}
            >
              Ввод в Амперах (А)
            </button>
          </div>

          {inputMode === 'watts' ? (
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="decimal"
                value={wattsStr}
                onChange={(e) => setWattsStr(e.target.value)}
                className="flex-1 min-h-[48px] px-3 rounded-xl text-lg font-mono font-black bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
              <span className="px-3 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold">
                Вт
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="text"
                inputMode="decimal"
                value={ampsStr}
                onChange={(e) => setAmpsStr(e.target.value)}
                className="flex-1 min-h-[48px] px-3 rounded-xl text-lg font-mono font-black bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
              <span className="px-3 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold">
                А
              </span>
            </div>
          )}
          <div className="text-xs text-slate-500 font-mono">
            Нагрузка: {wireCalc.currentA.toFixed(1)} А · {Math.round(wireCalc.powerW)} Вт
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Длина трассы от АКБ до нагрузки (м)
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={wireLengthStr}
              onChange={(e) => setWireLengthStr(e.target.value)}
              className="flex-1 min-h-[48px] px-3 rounded-xl text-lg font-mono font-black bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
            />
            <span className="px-3 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold">
              м
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {['1.5', '3.0', '4.5', '6.0'].map((len) => (
              <button
                key={len}
                type="button"
                onClick={() => setWireLengthStr(len)}
                className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-200 dark:bg-slate-800"
              >
                {len} м
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40">
          <div className="text-xs font-bold text-amber-600 dark:text-amber-400">
            Рекомендуемый предохранитель
          </div>
          <div className="text-3xl font-black font-mono mt-1">{wireCalc.recFuse} А</div>
          <div className="text-[12px] text-slate-600 dark:text-slate-400 mt-1">
            С запасом ~35% от рабочего тока {wireCalc.currentA.toFixed(1)} А
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/40">
          <div className="text-xs font-bold text-sky-600 dark:text-sky-400">
            Минимальное сечение меди
          </div>
          <div className="text-3xl font-black font-mono mt-1">{wireCalc.recSection} мм²</div>
          <div className="text-[12px] text-slate-600 dark:text-slate-400 mt-1">
            {wireCalc.lenM > 3
              ? `Усилено с учётом длинной трассы ${wireCalc.lenM} м (> 3 м)`
              : 'Оптимально по нагреву и потерям'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/40">
          <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            Падение напряжения ΔU
          </div>
          <div className="text-3xl font-black font-mono mt-1">
            {wireCalc.voltageDrop.toFixed(2)} В
          </div>
          <div className="text-[12px] text-slate-600 dark:text-slate-400 mt-1">
            Потеря {wireCalc.dropPercent.toFixed(1)}% на длине{' '}
            {wireCalc.totalConductorM.toFixed(1)} м
          </div>
        </div>
      </div>
    </div>
  );
};
