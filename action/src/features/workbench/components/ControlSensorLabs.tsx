import React, { useMemo, useState } from 'react';
import { RotateCw, Thermometer } from 'lucide-react';

export const Lab4HBridge: React.FC = () => {
  const [lab4K1On, setLab4K1On] = useState(false);
  const [lab4K2On, setLab4K2On] = useState(false);

  const lab4State = useMemo(() => {
    const uM1 = lab4K1On ? 12.4 : 0.0;
    const uM2 = lab4K2On ? 12.4 : 0.0;
    let direction: 'stop-gnd' | 'up' | 'down' | 'stop-vcc' = 'stop-gnd';
    if (lab4K1On && !lab4K2On) direction = 'up';
    else if (!lab4K1On && lab4K2On) direction = 'down';
    else if (lab4K1On && lab4K2On) direction = 'stop-vcc';
    return { uM1, uM2, direction };
  }, [lab4K1On, lab4K2On]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
      <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
        <svg viewBox="0 0 460 250" className="w-full h-auto">
          <rect x="35" y="30" width="140" height="115" rx="12" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          <text x="105" y="50" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="800">
            РЕЛЕ K1 (Вверх)
          </text>
          <text x="55" y="75" fill="#ef4444" fontSize="10" fontWeight="700">
            87 (+12В)
          </text>
          <text x="55" y="128" fill="#38bdf8" fontSize="10" fontWeight="700">
            87a (Масса)
          </text>
          <circle cx="105" cy="72" r="4" fill="#ef4444" />
          <circle cx="105" cy="124" r="4" fill="#38bdf8" />
          <circle cx="150" cy="98" r="5" fill="#fbbf24" />
          <line
            x1="150"
            y1="98"
            x2="105"
            y2={lab4K1On ? 72 : 124}
            stroke={lab4K1On ? '#ef4444' : '#38bdf8'}
            strokeWidth="4"
            strokeLinecap="round"
          />

          <rect x="285" y="30" width="140" height="115" rx="12" fill="#0f172a" stroke="#475569" strokeWidth="2" />
          <text x="355" y="50" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="800">
            РЕЛЕ K2 (Вниз)
          </text>
          <text x="365" y="75" fill="#ef4444" fontSize="10" fontWeight="700">
            87 (+12В)
          </text>
          <text x="365" y="128" fill="#38bdf8" fontSize="10" fontWeight="700">
            87a (Масса)
          </text>
          <circle cx="355" cy="72" r="4" fill="#ef4444" />
          <circle cx="355" cy="124" r="4" fill="#38bdf8" />
          <circle cx="310" cy="98" r="5" fill="#fbbf24" />
          <line
            x1="310"
            y1="98"
            x2="355"
            y2={lab4K2On ? 72 : 124}
            stroke={lab4K2On ? '#ef4444' : '#38bdf8'}
            strokeWidth="4"
            strokeLinecap="round"
          />

          <path
            d="M150 98 L175 98 L175 190 L195 190"
            fill="none"
            stroke={lab4K1On ? '#ef4444' : '#38bdf8'}
            strokeWidth="4"
          />
          <path
            d="M310 98 L285 98 L285 190 L265 190"
            fill="none"
            stroke={lab4K2On ? '#ef4444' : '#38bdf8'}
            strokeWidth="4"
          />

          <circle cx="230" cy="190" r="35" fill="#1e293b" stroke="#64748b" strokeWidth="3" />
          <text x="230" y="182" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="700">
            МОТОР
          </text>
          <text
            x="230"
            y="204"
            textAnchor="middle"
            fill={
              lab4State.direction === 'up'
                ? '#34d399'
                : lab4State.direction === 'down'
                  ? '#fbbf24'
                  : '#94a3b8'
            }
            fontSize="16"
            fontWeight="900"
          >
            {lab4State.direction === 'up'
              ? '↺ ВВЕРХ'
              : lab4State.direction === 'down'
                ? '↻ ВНИЗ'
                : '■ СТОП'}
          </text>

          <text x="150" y="210" textAnchor="end" fill="#e2e8f0" fontSize="11" fontWeight="800">
            {lab4State.uM1.toFixed(1)} В
          </text>
          <text x="310" y="210" textAnchor="start" fill="#e2e8f0" fontSize="11" fontWeight="800">
            {lab4State.uM2.toFixed(1)} В
          </text>
        </svg>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setLab4K1On((v) => !v)}
            className={`py-3.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
              lab4K1On
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <RotateCw className="w-4 h-4 -scale-x-100" />
            Вверх (K1): {lab4K1On ? 'ВКЛ' : 'ВЫКЛ'}
          </button>
          <button
            type="button"
            onClick={() => setLab4K2On((v) => !v)}
            className={`py-3.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
              lab4K2On
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <RotateCw className="w-4 h-4" />
            Вниз (K2): {lab4K2On ? 'ВКЛ' : 'ВЫКЛ'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setLab4K1On(true);
            setLab4K2On(true);
          }}
          className="w-full py-2.5 px-4 rounded-xl text-xs font-bold bg-sky-500/15 text-sky-600 dark:text-sky-400 hover:bg-sky-500/25"
        >
          Нажать обе кнопки одновременно (тест на КЗ!)
        </button>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs leading-relaxed">
          {lab4State.direction === 'stop-gnd' &&
            'В покое оба реле обесточены: контакты 30 лежат на 87a (масса). На обоих проводах мотора 0 В — КЗ невозможно.'}
          {lab4State.direction === 'up' &&
            'K1 перещёлкнул контакт 30 с 87a на 87 (+12.4 В), K2 держит массу (0 В). Мотор крутит вверх!'}
          {lab4State.direction === 'down' &&
            'Полярность сменилась на противоположную: K2 подаёт +12.4 В, K1 обеспечивает массу через 87a. Мотор крутит вниз!'}
          {lab4State.direction === 'stop-vcc' &&
            'КЗ НЕ произошло! На обоих выводах мотора оказалось +12.4 В (ΔU = 0 В), поэтому ток равен 0 А и мотор стоит.'}
        </div>
      </div>
    </div>
  );
};

export const Lab5NtcDivider: React.FC = () => {
  const [lab5NtcKOhm, setLab5NtcKOhm] = useState(2.5);
  const [lab5RefMode, setLab5RefMode] = useState<'ecu-5v' | 'bench-12v'>('ecu-5v');

  const lab5Calc = useMemo(() => {
    const uRef = lab5RefMode === 'ecu-5v' ? 5.0 : 12.0;
    const rTop = lab5RefMode === 'ecu-5v' ? 2.0 : 1.0;
    const uSig = (uRef * lab5NtcKOhm) / (rTop + lab5NtcKOhm);
    // Стейнхарт-Харт / Бета-кривая (R25 = 2.5 кОм, B = 3950)
    const invT = 1 / 298.15 + (1 / 3950) * Math.log(lab5NtcKOhm / 2.5);
    const tempC = 1 / invT - 273.15;
    return {
      uRef,
      rTop,
      uSig: Number(uSig.toFixed(2)),
      tempC: Math.round(tempC),
    };
  }, [lab5NtcKOhm, lab5RefMode]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
      <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
        <svg viewBox="0 0 460 245" className="w-full h-auto">
          <line x1="150" y1="32" x2="150" y2="215" stroke="#94a3b8" strokeWidth="3" />
          <text x="150" y="22" textAnchor="middle" fill="#ef4444" fontSize="12" fontWeight="900">
            U_пит = +{lab5Calc.uRef.toFixed(1)} В
          </text>
          <rect x="128" y="45" width="44" height="45" rx="6" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
          <text x="150" y="72" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="800">
            {lab5Calc.rTop} кОм
          </text>
          <circle cx="150" cy="115" r="5" fill="#38bdf8" />
          <line x1="150" y1="115" x2="275" y2="115" stroke="#38bdf8" strokeWidth="3" />
          <rect x="124" y="138" width="52" height="50" rx="6" fill="#1e293b" stroke="#34d399" strokeWidth="2" />
          <text x="150" y="160" textAnchor="middle" fill="#34d399" fontSize="10" fontWeight="800">
            NTC
          </text>
          <text x="150" y="176" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="900">
            {lab5NtcKOhm.toFixed(1)} кОм
          </text>
          <text x="150" y="232" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="800">
            Масса (0 В)
          </text>

          <rect x="275" y="65" width="160" height="110" rx="12" fill="#020617" stroke="#38bdf8" strokeWidth="2" />
          <text x="355" y="88" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="700">
            АЦП ЭБУ (U_сигн)
          </text>
          <text x="355" y="118" textAnchor="middle" fill="#38bdf8" fontSize="22" fontWeight="900">
            {lab5Calc.uSig.toFixed(2)} В
          </text>
          <text x="355" y="148" textAnchor="middle" fill="#fbbf24" fontSize="16" fontWeight="900">
            {lab5Calc.tempC > 0 ? `+${lab5Calc.tempC}` : lab5Calc.tempC} °C
          </text>
        </svg>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setLab5RefMode('ecu-5v')}
            className={`p-2.5 rounded-xl border text-xs font-bold transition-all ${
              lab5RefMode === 'ecu-5v'
                ? 'bg-sky-500/15 border-sky-500 text-sky-600 dark:text-sky-300'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
            }`}
          >
            5.0 В (ЭБУ, R_верх = 2.0 кОм)
          </button>
          <button
            type="button"
            onClick={() => setLab5RefMode('bench-12v')}
            className={`p-2.5 rounded-xl border text-xs font-bold transition-all ${
              lab5RefMode === 'bench-12v'
                ? 'bg-amber-500/15 border-amber-500 text-amber-600 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
            }`}
          >
            12.0 В (Стенд М21, R_верх = 1.0 кОм)
          </button>
        </div>

        <div>
          <div className="flex items-center justify-between text-sm font-bold mb-1.5">
            <span className="flex items-center gap-1.5">
              <Thermometer className="w-4 h-4 text-emerald-500" />
              Сопротивление датчика NTC
            </span>
            <span className="font-mono text-emerald-500">{lab5NtcKOhm.toFixed(1)} кОм</span>
          </div>
          <input
            type="range"
            min={0.2}
            max={20.0}
            step={0.1}
            value={lab5NtcKOhm}
            onChange={(e) => setLab5NtcKOhm(Number(e.target.value))}
            className="w-full accent-emerald-500"
          />
          <div className="flex justify-between text-[12px] text-slate-400">
            <span>0.2 кОм (горячий)</span>
            <span>2.5 кОм (+25°C)</span>
            <span>20 кОм (мороз)</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500">Сигнал U_сигн</div>
            <div className="text-lg font-black font-mono text-sky-500">
              {lab5Calc.uSig.toFixed(2)} В
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500">Температура в ЭБУ</div>
            <div className="text-lg font-black font-mono text-amber-500">
              {lab5Calc.tempC > 0 ? `+${lab5Calc.tempC}` : lab5Calc.tempC} °C
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs font-mono">
          U_сигн = {lab5Calc.uRef.toFixed(1)} × {lab5NtcKOhm.toFixed(1)} / (
          {lab5Calc.rTop} + {lab5NtcKOhm.toFixed(1)}) = {lab5Calc.uSig.toFixed(2)} В
        </div>
      </div>
    </div>
  );
};

export const Lab6PullUpEcu: React.FC = () => {
  const [lab6Fault, setLab6Fault] = useState<'normal' | 'open' | 'short-gnd'>('normal');

  const lab6Calc = useMemo(() => {
    if (lab6Fault === 'open') {
      return {
        uSig: 5.0,
        tempLabel: '−40 °C',
        dtc: 'P0118 (High Input / Обрыв цепи)',
        statusColor: 'text-amber-500',
      };
    }
    if (lab6Fault === 'short-gnd') {
      return {
        uSig: 0.0,
        tempLabel: '+140 °C',
        dtc: 'P0117 (Low Input / КЗ на массу)',
        statusColor: 'text-rose-500',
      };
    }
    // 5V через R_pullup 10 кОм и датчик 2.5 кОм -> 1.00 В
    return {
      uSig: 1.0,
      tempLabel: '+82 °C (Норма)',
      dtc: 'Ошибок нет',
      statusColor: 'text-emerald-500',
    };
  }, [lab6Fault]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
      <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
        <svg viewBox="0 0 460 245" className="w-full h-auto">
          <rect x="20" y="30" width="190" height="175" rx="14" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          <text x="115" y="54" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="800">
            ВНУТРИ ЭБУ
          </text>
          <text x="75" y="82" textAnchor="middle" fill="#ef4444" fontSize="11" fontWeight="800">
            +5.0 В
          </text>
          <line x1="75" y1="88" x2="75" y2="145" stroke="#ef4444" strokeWidth="3" />
          <rect x="53" y="96" width="44" height="32" rx="5" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
          <text x="75" y="116" textAnchor="middle" fill="#fbbf24" fontSize="10" fontWeight="800">
            10 кОм
          </text>
          <line x1="75" y1="145" x2="210" y2="145" stroke="#38bdf8" strokeWidth="4" />
          <circle cx="145" cy="145" r="4" fill="#38bdf8" />
          <line x1="145" y1="145" x2="145" y2="165" stroke="#38bdf8" strokeWidth="2" />
          <text x="145" y="182" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="900">
            АЦП: {lab6Calc.uSig.toFixed(2)} В
          </text>

          <line
            x1="210"
            y1="145"
            x2={lab6Fault === 'open' ? 255 : 295}
            y2={lab6Fault === 'open' ? 125 : 145}
            stroke="#38bdf8"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {lab6Fault === 'open' && (
            <text x="275" y="112" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="900">
              ОБРЫВ!
            </text>
          )}

          <rect x="295" y="115" width="75" height="60" rx="8" fill="#1e293b" stroke="#34d399" strokeWidth="2" />
          <text x="332" y="142" textAnchor="middle" fill="#34d399" fontSize="11" fontWeight="800">
            Датчик
          </text>
          <text x="332" y="158" textAnchor="middle" fill="#94a3b8" fontSize="10">
            ~2.5 кОм
          </text>
          <line x1="332" y1="175" x2="332" y2="215" stroke="#38bdf8" strokeWidth="3" />
          <text x="332" y="232" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="700">
            Масса
          </text>

          {lab6Fault === 'short-gnd' && (
            <>
              <path d="M245 145 L245 215 L332 215" fill="none" stroke="#f43f5e" strokeWidth="4" />
              <text x="245" y="132" textAnchor="middle" fill="#fb7185" fontSize="11" fontWeight="900">
                КЗ НА МАССУ!
              </text>
            </>
          )}
        </svg>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => setLab6Fault('normal')}
            className={`p-3 rounded-xl border text-xs font-bold transition-all ${
              lab6Fault === 'normal'
                ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
            }`}
          >
            Нормальный датчик
          </button>
          <button
            type="button"
            onClick={() => setLab6Fault('open')}
            className={`p-3 rounded-xl border text-xs font-bold transition-all ${
              lab6Fault === 'open'
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
            }`}
          >
            Снять крокодил (обрыв)
          </button>
          <button
            type="button"
            onClick={() => setLab6Fault('short-gnd')}
            className={`p-3 rounded-xl border text-xs font-bold transition-all ${
              lab6Fault === 'short-gnd'
                ? 'bg-rose-500 text-white border-rose-500'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
            }`}
          >
            КЗ на массу
          </button>
        </div>

        <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">Напряжение на сигнальном проводе</span>
            <span className={`text-xl font-black font-mono ${lab6Calc.statusColor}`}>
              {lab6Calc.uSig.toFixed(2)} В
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">Сканер показывает температуру</span>
            <span className="text-sm font-black font-mono">{lab6Calc.tempLabel}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">Код неисправности</span>
            <span className={`text-xs font-bold ${lab6Calc.statusColor}`}>{lab6Calc.dtc}</span>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs leading-relaxed">
          <strong>Трюк диагноста:</strong> если снять фишку с ДТОЖ и температура на сканере прыгнет
          в <code>−40 °C (5.00 В)</code>, а с перемычкой упадёт в <code>+140 °C (0.00 В)</code> —
          проводка и ЭБУ исправны на 100%, меняйте датчик!
        </div>
      </div>
    </div>
  );
};
