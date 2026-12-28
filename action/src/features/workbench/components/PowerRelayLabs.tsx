import React, { useMemo, useState } from 'react';
import { Power, Sliders } from 'lucide-react';

export const Lab1OhmLamp: React.FC = () => {
  const [lab1Voltage, setLab1Voltage] = useState(12.2);
  const [lab1SwitchOn, setLab1SwitchOn] = useState(true);

  const lab1Calc = useMemo(() => {
    const rCold = 0.4;
    // Нелинейность вольфрама: около 2.7 Ом при 12.2 В
    const rHot = Number((2.7 * Math.pow(lab1Voltage / 12.2, 0.42)).toFixed(2));
    const current = lab1SwitchOn ? Number((lab1Voltage / rHot).toFixed(2)) : 0;
    const power = lab1SwitchOn ? Number((lab1Voltage * current).toFixed(1)) : 0;
    const brightness = lab1SwitchOn ? Math.min(1, Math.max(0.18, power / 62)) : 0;
    return { rCold, rHot, current, power, brightness };
  }, [lab1Voltage, lab1SwitchOn]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
      <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
        <svg viewBox="0 0 460 240" className="w-full h-auto">
          <path
            d="M60 180 L60 60 L150 60 M210 60 L290 60 L290 100 M290 165 L290 195 L60 195 L60 180"
            fill="none"
            stroke={lab1SwitchOn ? '#ef4444' : '#64748b'}
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M290 165 L290 195 L90 195"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <rect x="20" y="95" width="80" height="75" rx="10" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <text x="60" y="124" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="700">
            БП 12 В
          </text>
          <text x="60" y="148" textAnchor="middle" fill="#f59e0b" fontSize="15" fontWeight="900">
            {lab1Voltage.toFixed(1)} В
          </text>
          <rect x="108" y="47" width="38" height="24" rx="5" fill="#7f1d1d" stroke="#ef4444" strokeWidth="2" />
          <text x="127" y="63" textAnchor="middle" fill="#fecaca" fontSize="10" fontWeight="800">
            10A
          </text>
          <circle cx="162" cy="60" r="5" fill="#e2e8f0" />
          <circle cx="206" cy="60" r="5" fill="#e2e8f0" />
          <line
            x1="162"
            y1="60"
            x2={lab1SwitchOn ? 206 : 198}
            y2={lab1SwitchOn ? 60 : 35}
            stroke="#f59e0b"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <text x="184" y="25" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
            Тумблер S1 ({lab1SwitchOn ? 'ВКЛ' : 'ВЫКЛ'})
          </text>

          <defs>
            <radialGradient id="h4Glow1" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity={lab1Calc.brightness} />
              <stop offset="60%" stopColor="#f59e0b" stopOpacity={lab1Calc.brightness * 0.45} />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>
          {lab1SwitchOn && <circle cx="290" cy="132" r="56" fill="url(#h4Glow1)" />}
          <circle
            cx="290"
            cy="132"
            r="30"
            fill="#0f172a"
            stroke={lab1SwitchOn ? '#fbbf24' : '#475569'}
            strokeWidth="3"
          />
          <path
            d="M274 132 L282 122 L288 140 L294 122 L300 140 L306 132"
            fill="none"
            stroke={lab1SwitchOn ? '#fef08a' : '#64748b'}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <text x="290" y="177" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="800">
            Лампа H4 (55 Вт)
          </text>

          <rect x="352" y="75" width="95" height="100" rx="10" fill="#020617" stroke="#334155" strokeWidth="2" />
          <text x="400" y="96" textAnchor="middle" fill="#94a3b8" fontSize="10" fontWeight="700">
            {lab1SwitchOn ? 'ПОД ТОКОМ' : 'ОММЕТР (ВЫКЛ)'}
          </text>
          <text x="400" y="122" textAnchor="middle" fill="#34d399" fontSize="15" fontWeight="900">
            {lab1SwitchOn ? `${lab1Calc.current.toFixed(2)} А` : `${lab1Calc.rCold} Ом`}
          </text>
          <text x="400" y="144" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="800">
            {lab1SwitchOn ? `Rгор = ${lab1Calc.rHot} Ом` : 'Холодная нить!'}
          </text>
          <text x="400" y="162" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="700">
            P = {lab1Calc.power} Вт
          </text>
        </svg>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between text-sm font-bold mb-1.5">
            <span className="flex items-center gap-1.5">
              <Sliders className="w-4 h-4 text-sky-500" />
              Напряжение БП
            </span>
            <span className="font-mono text-amber-500">{lab1Voltage.toFixed(1)} В</span>
          </div>
          <input
            type="range"
            min={9.0}
            max={14.5}
            step={0.1}
            value={lab1Voltage}
            onChange={(e) => setLab1Voltage(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
          <div className="flex justify-between text-[12px] text-slate-400">
            <span>9.0 В (севшая АКБ)</span>
            <span>12.2 В</span>
            <span>14.5 В (генератор)</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setLab1SwitchOn((v) => !v)}
          className={`w-full py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
            lab1SwitchOn
              ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
              : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
          }`}
        >
          <Power className="w-4 h-4" />
          Тумблер S1: {lab1SwitchOn ? 'ВКЛЮЧЁН (лампа горит)' : 'ВЫКЛЮЧЕН (замер R холодной нити)'}
        </button>

        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500">Ток / Мощность</div>
            <div className="text-base font-black font-mono mt-0.5">
              {lab1Calc.current.toFixed(2)} А · {lab1Calc.power} Вт
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500">Сопротивление нити</div>
            <div className="text-base font-black font-mono mt-0.5">
              {lab1SwitchOn ? `${lab1Calc.rHot} Ом (горячая)` : `${lab1Calc.rCold} Ом (холодная)`}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs leading-relaxed">
          <strong>Физика на заметку:</strong> при нагреве вольфрама до ~2500 °C его сопротивление
          растёт в 6–8 раз (с <code>0.4 Ом</code> до <code>~2.7 Ом</code>). В момент включения
          происходит пусковой бросок тока!
        </div>
      </div>
    </div>
  );
};

export const Lab2VoltageDrop: React.FC = () => {
  const [lab2BadGndOhm, setLab2BadGndOhm] = useState(1.5);

  const lab2Calc = useMemo(() => {
    const uSupply = 12.4;
    const rLamp = 2.7;
    const current = uSupply / (rLamp + lab2BadGndOhm);
    const uLamp = current * rLamp;
    const deltaUGnd = current * lab2BadGndOhm;
    const brightness = Math.min(1, Math.max(0.08, (uLamp * current) / 57));
    return {
      uSupply,
      current: Number(current.toFixed(2)),
      uLamp: Number(uLamp.toFixed(2)),
      deltaUGnd: Number(deltaUGnd.toFixed(2)),
      brightness,
    };
  }, [lab2BadGndOhm]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
      <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
        <svg viewBox="0 0 460 245" className="w-full h-auto">
          <path d="M55 110 L55 55 L260 55 L260 85" fill="none" stroke="#ef4444" strokeWidth="4" />
          <path d="M260 145 L260 185 L210 185" fill="none" stroke="#38bdf8" strokeWidth="4" />
          <path d="M130 185 L55 185 L55 155" fill="none" stroke="#38bdf8" strokeWidth="4" />

          <rect x="20" y="105" width="70" height="55" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="2" />
          <text x="55" y="130" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
            АКБ
          </text>
          <text x="55" y="148" textAnchor="middle" fill="#34d399" fontSize="13" fontWeight="900">
            12.4 В
          </text>

          <defs>
            <radialGradient id="h4Glow2" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fde047" stopOpacity={lab2Calc.brightness} />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="260" cy="115" r="50" fill="url(#h4Glow2)" />
          <circle cx="260" cy="115" r="28" fill="#0f172a" stroke="#fbbf24" strokeWidth="3" />
          <path
            d="M245 115 L252 106 L258 124 L264 106 L270 124 L275 115"
            fill="none"
            stroke="#fef08a"
            strokeOpacity={Math.max(0.25, lab2Calc.brightness)}
            strokeWidth="3"
          />
          <text x="330" y="110" fill="#fde047" fontSize="12" fontWeight="800">
            U_лампы = {lab2Calc.uLamp} В
          </text>
          <text x="330" y="128" fill="#94a3b8" fontSize="11">
            На плюсе: +12.4 В!
          </text>

          <rect
            x="130"
            y="170"
            width="80"
            height="30"
            rx="6"
            fill={lab2BadGndOhm > 0.1 ? '#14532d' : '#1e293b'}
            stroke={lab2BadGndOhm > 0.1 ? '#22c55e' : '#38bdf8'}
            strokeWidth="2"
          />
          <text x="170" y="189" textAnchor="middle" fill="#e2e8f0" fontSize="11" fontWeight="800">
            Окисел {lab2BadGndOhm.toFixed(2)} Ом
          </text>

          <rect x="115" y="95" width="110" height="52" rx="8" fill="#020617" stroke="#f43f5e" strokeWidth="2" />
          <text x="170" y="114" textAnchor="middle" fill="#fda4af" fontSize="10" fontWeight="700">
            ВОЛЬТМЕТР НА МАССЕ
          </text>
          <text
            x="170"
            y="136"
            textAnchor="middle"
            fill={lab2Calc.deltaUGnd > 0.1 ? '#fb7185' : '#34d399'}
            fontSize="16"
            fontWeight="900"
          >
            ΔU = {lab2Calc.deltaUGnd} В
          </text>
        </svg>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between text-sm font-bold mb-1.5">
            <span>Паразитное сопротивление массы (окисел)</span>
            <span className="font-mono text-rose-500">{lab2BadGndOhm.toFixed(2)} Ом</span>
          </div>
          <input
            type="range"
            min={0}
            max={4}
            step={0.05}
            value={lab2BadGndOhm}
            onChange={(e) => setLab2BadGndOhm(Number(e.target.value))}
            className="w-full accent-rose-500"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {[
              { label: 'Норма (0.02 Ом)', val: 0.02 },
              { label: 'Окисел М21 (1.5 Ом)', val: 1.5 },
              { label: 'Тяжёлый (3.5 Ом)', val: 3.5 },
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setLab2BadGndOhm(p.val)}
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500">Ток цепи</div>
            <div className="text-base font-black font-mono mt-0.5">{lab2Calc.current} А</div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500">На лампе</div>
            <div className="text-base font-black font-mono text-amber-500 mt-0.5">
              {lab2Calc.uLamp} В
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="text-slate-500">Потеря ΔU</div>
            <div
              className={`text-base font-black font-mono mt-0.5 ${
                lab2Calc.deltaUGnd > 0.1 ? 'text-rose-500' : 'text-emerald-500'
              }`}
            >
              {lab2Calc.deltaUGnd} В
            </div>
          </div>
        </div>

        <div
          className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
            lab2Calc.deltaUGnd > 0.1
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
          }`}
        >
          {lab2Calc.deltaUGnd > 0.1
            ? `Дефект массы! Пищалка омметра покажет всего ${lab2BadGndOhm.toFixed(
                2
              )} Ом, но под током ${lab2Calc.current} А на этом окисле падает ${
                lab2Calc.deltaUGnd
              } В (при норме < 0.1 В)!`
            : 'Отличная масса: падение напряжения на обратном проводе меньше 0.1 В, лампа светит на все 100%.'}
        </div>
      </div>
    </div>
  );
};

export const Lab3RelayPinout: React.FC = () => {
  const [lab3Topology, setLab3Topology] = useState<'low-side' | 'high-side'>('low-side');
  const [lab3SwitchOn, setLab3SwitchOn] = useState(false);

  const lab3Pins = useMemo(() => {
    if (lab3Topology === 'low-side') {
      return {
        pin86: 12.4,
        pin85: lab3SwitchOn ? 0.05 : 12.4,
        pin30: 12.4,
        pin87: lab3SwitchOn ? 12.4 : 0.0,
        coilCurrentMa: lab3SwitchOn ? 155 : 0,
      };
    }
    return {
      pin86: lab3SwitchOn ? 12.4 : 0.0,
      pin85: 0.0,
      pin30: 12.4,
      pin87: lab3SwitchOn ? 12.4 : 0.0,
      coilCurrentMa: lab3SwitchOn ? 155 : 0,
    };
  }, [lab3Topology, lab3SwitchOn]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
      <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
        <svg viewBox="0 0 460 250" className="w-full h-auto">
          <rect x="130" y="45" width="200" height="150" rx="14" fill="#0f172a" stroke="#475569" strokeWidth="2.5" />
          <text x="230" y="68" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="800">
            РЕЛЕ 4-PIN ({lab3Topology === 'low-side' ? 'LOW-SIDE ЭБУ' : 'HIGH-SIDE'})
          </text>

          <rect x="160" y="95" width="44" height="65" rx="6" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
          <text x="182" y="132" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="800">
            80 Ω
          </text>

          <line x1="60" y1="108" x2="160" y2="108" stroke={lab3Pins.pin86 > 5 ? '#ef4444' : '#64748b'} strokeWidth="4" />
          <text x="25" y="102" fill="#e2e8f0" fontSize="11" fontWeight="800">
            86: {lab3Pins.pin86.toFixed(1)} В
          </text>

          <line x1="60" y1="148" x2="160" y2="148" stroke={lab3Pins.pin85 > 5 ? '#ef4444' : '#38bdf8'} strokeWidth="4" />
          <text x="25" y="168" fill="#e2e8f0" fontSize="11" fontWeight="800">
            85: {lab3Pins.pin85.toFixed(2)} В
          </text>

          <line x1="255" y1="95" x2="255" y2="30" stroke="#ef4444" strokeWidth="4" />
          <text x="266" y="34" fill="#fca5a5" fontSize="11" fontWeight="800">
            30: +12.4 В
          </text>

          <circle cx="255" cy="100" r="5" fill="#e2e8f0" />
          <circle cx="255" cy="155" r="5" fill="#e2e8f0" />
          <line
            x1="255"
            y1="100"
            x2={lab3SwitchOn ? 255 : 282}
            y2={lab3SwitchOn ? 155 : 145}
            stroke="#fbbf24"
            strokeWidth="4"
            strokeLinecap="round"
          />

          <line
            x1="255"
            y1="155"
            x2="255"
            y2="220"
            stroke={lab3SwitchOn ? '#ef4444' : '#475569'}
            strokeWidth="4"
          />
          <text x="268" y="218" fill="#e2e8f0" fontSize="11" fontWeight="800">
            87: {lab3Pins.pin87.toFixed(1)} В
          </text>

          <circle
            cx="395"
            cy="170"
            r="24"
            fill={lab3SwitchOn ? '#fbbf24' : '#1e293b'}
            fillOpacity={lab3SwitchOn ? 0.35 : 1}
            stroke={lab3SwitchOn ? '#fbbf24' : '#475569'}
            strokeWidth="3"
          />
          <line
            x1="255"
            y1="220"
            x2="395"
            y2="220"
            stroke={lab3SwitchOn ? '#ef4444' : '#475569'}
            strokeWidth="4"
          />
          <line
            x1="395"
            y1="194"
            x2="395"
            y2="220"
            stroke={lab3SwitchOn ? '#ef4444' : '#475569'}
            strokeWidth="4"
          />
          <text x="395" y="174" textAnchor="middle" fill="#f8fafc" fontSize="11" fontWeight="900">
            {lab3SwitchOn ? 'ГОРИТ' : 'ВЫКЛ'}
          </text>
        </svg>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setLab3Topology('low-side')}
            className={`p-3 rounded-xl border text-left transition-all ${
              lab3Topology === 'low-side'
                ? 'bg-sky-500/15 border-sky-500 text-sky-700 dark:text-sky-300'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="text-xs font-black">Low-Side (по минусу)</div>
            <div className="text-[12px] opacity-80">Стандарт ЭБУ (86 на +12В)</div>
          </button>
          <button
            type="button"
            onClick={() => setLab3Topology('high-side')}
            className={`p-3 rounded-xl border text-left transition-all ${
              lab3Topology === 'high-side'
                ? 'bg-amber-500/15 border-amber-500 text-amber-700 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
            }`}
          >
            <div className="text-xs font-black">High-Side (по плюсу)</div>
            <div className="text-[12px] opacity-80">85 на массе, ключ на 86</div>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setLab3SwitchOn((v) => !v)}
          className={`w-full py-3 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-colors ${
            lab3SwitchOn
              ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
              : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
          }`}
        >
          <Power className="w-4 h-4" />
          Ключ управления S1: {lab3SwitchOn ? 'ЗАМКНУТ (реле сработало)' : 'РАЗОМКНУТ (покой)'}
        </button>

        <div className="grid grid-cols-4 gap-2 text-center font-mono text-xs">
          {[
            { pin: '86', val: `${lab3Pins.pin86.toFixed(1)} В` },
            { pin: '85', val: `${lab3Pins.pin85.toFixed(2)} В` },
            { pin: '30', val: `${lab3Pins.pin30.toFixed(1)} В` },
            { pin: '87', val: `${lab3Pins.pin87.toFixed(1)} В` },
          ].map((item) => (
            <div
              key={item.pin}
              className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
            >
              <div className="text-slate-500">Пин {item.pin}</div>
              <div className="font-black mt-0.5">{item.val}</div>
            </div>
          ))}
        </div>

        <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs leading-relaxed">
          {lab3Topology === 'low-side' && !lab3SwitchOn
            ? 'Ловушка новичка! На пине 85 при разомкнутом ключе висит +12.4 В — это НЕ КЗ на плюс, напряжение проходит через обмотку реле (80 Ом) с клеммы 86.'
            : lab3Topology === 'low-side' && lab3SwitchOn
              ? 'Ключ замкнул пин 85 на массу (0.05 В) — через катушку пошёл ток 155 мА, контакт 30 замкнулся на 87 (+12.4 В).'
              : 'В High-Side при разомкнутом ключе на управляющем пине 86 напряжение равно 0.0 В.'}
        </div>
      </div>
    </div>
  );
};
