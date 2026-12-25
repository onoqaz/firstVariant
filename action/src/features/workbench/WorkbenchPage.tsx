import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Gauge,
  Lightbulb,
  Power,
  RotateCw,
  Sliders,
  Thermometer,
  Zap,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';

type LabId = 'lab1' | 'lab2' | 'lab3' | 'lab4' | 'lab5' | 'lab6';

interface LabMeta {
  id: LabId;
  storeId: string;
  shortTitle: string;
  title: string;
  goal: string;
}

const LABS: LabMeta[] = [
  {
    id: 'lab1',
    storeId: 'm21-lab-1',
    shortTitle: 'Лаб 1: Закон Ома и H4',
    title: 'Лабораторная №1: Закон Ома и лампа H4 (холодная vs горячая нить)',
    goal: 'Увидеть, почему холодная нить звонится как ~0.4 Ом, а под током ограничивает ток до ~4.5 А.',
  },
  {
    id: 'lab2',
    storeId: 'm21-lab-2',
    shortTitle: 'Лаб 2: Плохая масса',
    title: 'Лабораторная №2: Имитация «плохой массы» (Voltage Drop)',
    goal: 'Понять, почему на плюсе лампы честные +12.4 В, но она горит вполнакала из-за падения ΔU = I·R на массе.',
  },
  {
    id: 'lab3',
    storeId: 'm21-lab-3',
    shortTitle: 'Лаб 3: High vs Low-Side',
    title: 'Лабораторная №3: High-Side vs Low-Side управление реле',
    goal: 'Разобраться, почему в штатной схеме ЭБУ (Low-Side) на управляющем проводе в покое висит +12 В.',
  },
  {
    id: 'lab4',
    storeId: 'm21-lab-4',
    shortTitle: 'Лаб 4: Реверс 5-pin реле',
    title: 'Лабораторная №4: Два 5-контактных реле (87/87a) и реверс мотора',
    goal: 'Понять, почему в покое на обоих проводах мотора масса, и что будет, если нажать Вверх и Вниз одновременно.',
  },
  {
    id: 'lab5',
    storeId: 'm21-lab-5',
    shortTitle: 'Лаб 5: Делитель и NTC',
    title: 'Лабораторная №5: Делитель напряжения и эмуляция датчика NTC',
    goal: 'Увидеть, как ЭБУ переводит сопротивление термистора в вольты (U_сигн) и температуру.',
  },
  {
    id: 'lab6',
    storeId: 'm21-lab-6',
    shortTitle: 'Лаб 6: Pull-Up +5 В',
    title: 'Лабораторная №6: Pull-Up вход ЭБУ (+5 В через 10 кОм)',
    goal: 'Запомнить эталонные реакции входа ЭБУ на нормальный датчик, обрыв (5.00 В) и КЗ на массу (0.00 В).',
  },
];

interface ValidatorCheckResult {
  status: 'idle' | 'ok' | 'warn' | 'err';
  message: string;
}

function parseNumericInput(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return null;
  const val = Number(normalized);
  return Number.isFinite(val) ? val : null;
}

export function checkULamp(raw: string): ValidatorCheckResult {
  const v = parseNumericInput(raw);
  if (v === null) return { status: 'idle', message: '' };
  if (v >= 11.2 && v <= 13.4) {
    return {
      status: 'ok',
      message: `Отлично! ${v.toFixed(2)} В — реальное напряжение на горящей лампе H4 под нагрузкой ~4.5 А.`,
    };
  }
  if (v > 100) {
    return {
      status: 'warn',
      message: 'Похоже, вы ввели значение в милливольтах (мВ) или перепутали разряд! На лампе должно быть около 12.2 В.',
    };
  }
  if (v >= 0.2 && v <= 1.2) {
    return {
      status: 'warn',
      message: 'Это похоже на сопротивление холодной нити в Омах (0.3–0.5 Ом) или падение на проводе, а не напряжение питания лампы!',
    };
  }
  return {
    status: 'err',
    message: 'Вне допуска (ожидается 11.2–13.4 В при работе от БП/АКБ 12 В). Проверьте режим 20V DC и питание цепи.',
  };
}

export function checkDeltaUGnd(raw: string): ValidatorCheckResult {
  const v = parseNumericInput(raw);
  if (v === null) return { status: 'idle', message: '' };
  if (v >= 2.8 && v <= 5.8) {
    return {
      status: 'ok',
      message: `Верно! ΔU = ${v.toFixed(2)} В на резисторе 1–1.5 Ом при горящей H4. Норма на исправном авто < 0.10 В.`,
    };
  }
  if (v >= 11.0 && v <= 13.5) {
    return {
      status: 'warn',
      message: 'Вы измерили плюс лампы относительно АКБ! Для замера плохой массы поставьте красный щуп на МИНУСОВОЙ контакт лампы, а чёрный на минус АКБ.',
    };
  }
  if (v > 50) {
    return {
      status: 'warn',
      message: 'Перепутали Вольты и мВ! На плохой массе с резистором 1–1.5 Ом падает 3–5 Вольт (В), а не милливольт.',
    };
  }
  if (v >= 0 && v < 0.2) {
    return {
      status: 'warn',
      message: 'Слишком мало (< 0.2 В). Либо тумблер лампы выключен (нет тока — нет падения!), либо резистор 1–1.5 Ом не включён в минусовую ветку.',
    };
  }
  return {
    status: 'err',
    message: 'Ожидается 2.8–5.8 В (при резисторе 1–1.5 Ом и токе H4 ~3 А). Проверьте включение лампы и щупы.',
  };
}

export function checkUDivider(raw: string): ValidatorCheckResult {
  const v = parseNumericInput(raw);
  if (v === null) return { status: 'idle', message: '' };
  if (v >= 5.5 && v <= 6.7) {
    return {
      status: 'ok',
      message: `Точно! При равных плечах 1 кОм / 1 кОм от 12 В на средней точке ровно половина питания (${v.toFixed(2)} В).`,
    };
  }
  if (v >= 2.2 && v <= 2.8) {
    return {
      status: 'ok',
      message: `Принято (${v.toFixed(2)} В) — половина от опорных +5 В при равных плечах делителя!`,
    };
  }
  if (v > 500) {
    return {
      status: 'warn',
      message: 'Кажется, записано в милливольтах (например 6000 мВ вместо 6.0 В). Переключите мультиметр в режим Вольт (20V DC).',
    };
  }
  return {
    status: 'err',
    message: 'При равных плечах делителя (1 кОм / 1 кОм от 12 В) ожидается 5.5–6.7 В (или ~2.5 В от шины 5 В).',
  };
}

export function checkDeltaUFuse(raw: string): ValidatorCheckResult {
  const v = parseNumericInput(raw);
  if (v === null) return { status: 'idle', message: '' };
  if (v >= 0.7 && v <= 1.5) {
    return {
      status: 'ok',
      message: `Идеально! ${v.toFixed(2)} мВ на пределе 200 mV на предохранителе ATO 10А соответствует утечке ~120 мА!`,
    };
  }
  if (v > 0 && v <= 0.01) {
    return {
      status: 'warn',
      message: 'Вы ввели значение в Вольтах (например 0.001 В = 1.0 мВ)! Поле ожидает милливольты (мВ) — переведите прибор на предел 200 mV.',
    };
  }
  if (v >= 80 && v <= 160) {
    return {
      status: 'warn',
      message: 'Это похоже на ток в миллиамперах (~124 мА через резистор 100 Ом), а не падение в мВ на самом предохранителе!',
    };
  }
  return {
    status: 'err',
    message: 'Для предохранителя ATO 10А с нагрузкой 100 Ом (124 мА) ожидается 0.7–1.5 мВ. Проверьте предел 200 mV DC.',
  };
}

export const WorkbenchPage: React.FC = () => {
  const { state, toggleLabComplete, completeMission } = useProgress();
  const [activeLab, setActiveLab] = useState<LabId>('lab1');

  // Lab 1 state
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

  // Lab 2 state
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

  // Lab 3 state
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

  // Lab 4 state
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

  // Lab 5 state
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

  // Lab 6 state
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

  // Validator state
  const [valULamp, setValULamp] = useState('');
  const [valDeltaGnd, setValDeltaGnd] = useState('');
  const [valUDivider, setValUDivider] = useState('');
  const [valDeltaFuse, setValDeltaFuse] = useState('');

  const rULamp = useMemo(() => checkULamp(valULamp), [valULamp]);
  const rDeltaGnd = useMemo(() => checkDeltaUGnd(valDeltaGnd), [valDeltaGnd]);
  const rUDivider = useMemo(() => checkUDivider(valUDivider), [valUDivider]);
  const rDeltaFuse = useMemo(() => checkDeltaUFuse(valDeltaFuse), [valDeltaFuse]);

  const verifiedValidatorCount = [rULamp, rDeltaGnd, rUDivider, rDeltaFuse].filter(
    (r) => r.status === 'ok'
  ).length;

  useEffect(() => {
    if (verifiedValidatorCount >= 2 && !state.completedMissions.includes('workbench-verified-2')) {
      completeMission('workbench-verified-2', 30);
    }
  }, [verifiedValidatorCount, state.completedMissions, completeMission]);

  const currentLabMeta = LABS.find((l) => l.id === activeLab)!;
  const isCurrentLabDone = state.completedLabs.includes(currentLabMeta.storeId);

  const validatorRows = [
    {
      key: 'u_lamp',
      labId: 'm21-lab-1',
      label: 'U_лампы (Лаб 1: на горящей лампе H4)',
      placeholder: 'Например: 12.2',
      unit: 'В',
      hint: 'Предел 20V DC, замер прямо на контактах колодки лампы H4.',
      value: valULamp,
      setValue: setValULamp,
      result: rULamp,
    },
    {
      key: 'du_gnd',
      labId: 'm21-lab-2',
      label: 'ΔU_массы (Лаб 2: падение на плохой массе 1–1.5 Ом)',
      placeholder: 'Например: 4.2',
      unit: 'В',
      hint: 'Красный щуп на минусовой контакт лампы, чёрный на минус АКБ при включённой лампе.',
      value: valDeltaGnd,
      setValue: setValDeltaGnd,
      result: rDeltaGnd,
    },
    {
      key: 'u_div',
      labId: 'm21-lab-5',
      label: 'U_делителя (Лаб 5: средняя точка при 1 кОм / 1 кОм)',
      placeholder: 'Например: 6.0',
      unit: 'В',
      hint: 'Верхний резистор 1 кОм, нижний потенциометр 1 кОм от +12 В (или от +5 В).',
      value: valUDivider,
      setValue: setValUDivider,
      result: rUDivider,
    },
    {
      key: 'du_fuse',
      labId: 'm21-lab-10',
      label: 'ΔU_предохранителя (Лаб 10: ATO 10А при резисторе 100 Ом)',
      placeholder: 'Например: 1.0',
      unit: 'мВ',
      hint: 'Предел 200 mV DC, щупы прямо на металлические точки сверху предохранителя 10А.',
      value: valDeltaFuse,
      setValue: setValDeltaFuse,
      result: rDeltaFuse,
    },
  ];

  const completedLabsCount = LABS.filter((l) => state.completedLabs.includes(l.storeId)).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-bold bg-orange-500/15 text-orange-600 dark:text-orange-400 mb-2">
              <Flame className="w-3.5 h-3.5" />
              Модуль 21 · Домашний стенд
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Виртуальная макетка и валидатор замеров со стола
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              6 интерактивных лабораторок перед сборкой реального стенда + проверка реальных цифр с
              вашего мультиметра.
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold shrink-0">
            Выполнено лабораторок: <span className="text-emerald-500">{completedLabsCount}/6</span>
          </div>
        </div>

        {/* 6 Lab tabs */}
        <div className="mt-5 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2">
          {LABS.map((lab) => {
            const done = state.completedLabs.includes(lab.storeId);
            const active = activeLab === lab.id;
            return (
              <button
                key={lab.id}
                type="button"
                onClick={() => setActiveLab(lab.id)}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  active
                    ? 'bg-sky-500/15 border-sky-500 text-sky-700 dark:text-sky-300 shadow-sm'
                    : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold truncate">{lab.shortTitle}</span>
                  {done && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Virtual Lab Stage */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-extrabold">{currentLabMeta.title}</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              {currentLabMeta.goal}
            </p>
          </div>
          <button
            type="button"
            onClick={() => toggleLabComplete(currentLabMeta.storeId)}
            className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors ${
              isCurrentLabDone
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            {isCurrentLabDone ? 'Лабораторка зачтена (+30 XP)' : 'Отметить выполненной (+30 XP)'}
          </button>
        </div>

        {/* Опыт 1: Закон Ома и лампа H4 */}
        {activeLab === 'lab1' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
              <svg viewBox="0 0 460 240" className="w-full h-auto">
                {/* Circuit loop */}
                <path
                  d="M60 180 L60 60 L150 60 M210 60 L290 60 L290 100 M290 165 L290 195 L60 195 L60 180"
                  fill="none"
                  stroke={lab1SwitchOn ? '#ef4444' : '#64748b'}
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                {/* Ground return blue */}
                <path
                  d="M290 165 L290 195 L90 195"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
                {/* Power Supply */}
                <rect x="20" y="95" width="80" height="75" rx="10" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                <text x="60" y="124" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="700">
                  БП 12 В
                </text>
                <text x="60" y="148" textAnchor="middle" fill="#f59e0b" fontSize="15" fontWeight="900">
                  {lab1Voltage.toFixed(1)} В
                </text>
                {/* Fuse 10A */}
                <rect x="108" y="47" width="38" height="24" rx="5" fill="#7f1d1d" stroke="#ef4444" strokeWidth="2" />
                <text x="127" y="63" textAnchor="middle" fill="#fecaca" fontSize="10" fontWeight="800">
                  10A
                </text>
                {/* Switch S1 */}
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

                {/* H4 Lamp glow */}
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
                {/* Filament */}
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

                {/* Multimeter box */}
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
        )}

        {/* Опыт 2: Плохая масса */}
        {activeLab === 'lab2' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
              <svg viewBox="0 0 460 245" className="w-full h-auto">
                {/* Plus wire */}
                <path d="M55 110 L55 55 L260 55 L260 85" fill="none" stroke="#ef4444" strokeWidth="4" />
                {/* Minus wire through corroded resistor */}
                <path d="M260 145 L260 185 L210 185" fill="none" stroke="#38bdf8" strokeWidth="4" />
                <path d="M130 185 L55 185 L55 155" fill="none" stroke="#38bdf8" strokeWidth="4" />

                {/* Battery */}
                <rect x="20" y="105" width="70" height="55" rx="8" fill="#1e293b" stroke="#475569" strokeWidth="2" />
                <text x="55" y="130" textAnchor="middle" fill="#cbd5e1" fontSize="11" fontWeight="700">
                  АКБ
                </text>
                <text x="55" y="148" textAnchor="middle" fill="#34d399" fontSize="13" fontWeight="900">
                  12.4 В
                </text>

                {/* Lamp H4 */}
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

                {/* Corroded ground resistor */}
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

                {/* Voltmeter across bad ground */}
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
        )}

        {/* Опыт 3: High-Side и Low-Side */}
        {activeLab === 'lab3' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
              <svg viewBox="0 0 460 250" className="w-full h-auto">
                {/* Relay housing */}
                <rect x="130" y="45" width="200" height="150" rx="14" fill="#0f172a" stroke="#475569" strokeWidth="2.5" />
                <text x="230" y="68" textAnchor="middle" fill="#94a3b8" fontSize="11" fontWeight="800">
                  РЕЛЕ 4-PIN ({lab3Topology === 'low-side' ? 'LOW-SIDE ЭБУ' : 'HIGH-SIDE'})
                </text>

                {/* Coil 86-85 */}
                <rect x="160" y="95" width="44" height="65" rx="6" fill="#1e293b" stroke="#38bdf8" strokeWidth="2" />
                <text x="182" y="132" textAnchor="middle" fill="#38bdf8" fontSize="11" fontWeight="800">
                  80 Ω
                </text>

                {/* Pin 86 */}
                <line x1="60" y1="108" x2="160" y2="108" stroke={lab3Pins.pin86 > 5 ? '#ef4444' : '#64748b'} strokeWidth="4" />
                <text x="25" y="102" fill="#e2e8f0" fontSize="11" fontWeight="800">
                  86: {lab3Pins.pin86.toFixed(1)} В
                </text>

                {/* Pin 85 */}
                <line
                  x1="60"
                  y1="148"
                  x2="160"
                  y2="148"
                  stroke={
                    lab3Pins.pin85 > 5 ? '#ef4444' : '#38bdf8'
                  }
                  strokeWidth="4"
                />
                <text x="25" y="168" fill="#e2e8f0" fontSize="11" fontWeight="800">
                  85: {lab3Pins.pin85.toFixed(2)} В
                </text>

                {/* Power contact 30 - 87 */}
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

                {/* Load lamp */}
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
        )}

        {/* Опыт 4: Реверс на 5-контактном реле */}
        {activeLab === 'lab4' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
              <svg viewBox="0 0 460 250" className="w-full h-auto">
                {/* K1 Relay */}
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

                {/* K2 Relay */}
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

                {/* Wires from pin 30 to Motor */}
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

                {/* Motor */}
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
        )}

        {/* Опыт 5: Делитель напряжения и NTC */}
        {activeLab === 'lab5' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
              <svg viewBox="0 0 460 245" className="w-full h-auto">
                {/* Divider spine */}
                <line x1="150" y1="32" x2="150" y2="215" stroke="#94a3b8" strokeWidth="3" />
                <text x="150" y="22" textAnchor="middle" fill="#ef4444" fontSize="12" fontWeight="900">
                  U_пит = +{lab5Calc.uRef.toFixed(1)} В
                </text>
                {/* R_top */}
                <rect x="128" y="45" width="44" height="45" rx="6" fill="#1e293b" stroke="#f59e0b" strokeWidth="2" />
                <text x="150" y="72" textAnchor="middle" fill="#fbbf24" fontSize="11" fontWeight="800">
                  {lab5Calc.rTop} кОм
                </text>
                {/* Mid tap to ADC */}
                <circle cx="150" cy="115" r="5" fill="#38bdf8" />
                <line x1="150" y1="115" x2="275" y2="115" stroke="#38bdf8" strokeWidth="3" />
                {/* NTC */}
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

                {/* ECU ADC Box */}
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
        )}

        {/* Опыт 6: Вход ЭБУ с подтяжкой Pull-Up */}
        {activeLab === 'lab6' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
            <div className="bg-slate-950 rounded-2xl p-5 border border-slate-800">
              <svg viewBox="0 0 460 245" className="w-full h-auto">
                {/* ECU Box */}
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
                {/* Signal line out */}
                <line x1="75" y1="145" x2="210" y2="145" stroke="#38bdf8" strokeWidth="4" />
                <circle cx="145" cy="145" r="4" fill="#38bdf8" />
                <line x1="145" y1="145" x2="145" y2="165" stroke="#38bdf8" strokeWidth="2" />
                <text x="145" y="182" textAnchor="middle" fill="#e2e8f0" fontSize="12" fontWeight="900">
                  АЦП: {lab6Calc.uSig.toFixed(2)} В
                </text>

                {/* External connector / alligator clip */}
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

                {/* Sensor */}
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

                {/* Short to GND jumper */}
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
        )}
      </div>

      {/* Часть 2: Проверка замеров на реальном стенде */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <Gauge className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold">Проверь свои реальные замеры со стола</h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              Соберите схему из Модуля 21, снимите показания настоящим мультиметром и введите цифры ниже —
              валидатор проверит физический допуск и подскажет, если перепутаны В/мВ или точка замера.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {validatorRows.map((row) => {
            const done = state.completedLabs.includes(row.labId);
            return (
              <div
                key={row.key}
                className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm font-extrabold">{row.label}</label>
                    {done && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                  </div>
                  <p className="text-[12px] text-slate-500 dark:text-slate-400 mt-0.5">{row.hint}</p>

                  <div className="mt-2.5 flex items-center gap-2">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.value}
                      onChange={(e) => row.setValue(e.target.value)}
                      placeholder={row.placeholder}
                      className="flex-1 px-3 py-2 rounded-xl text-sm font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
                    />
                    <span className="px-2.5 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold">
                      {row.unit}
                    </span>
                  </div>

                  {row.result.status !== 'idle' && (
                    <div
                      className={`mt-2.5 p-2.5 rounded-xl border text-xs leading-relaxed flex items-start gap-2 ${
                        row.result.status === 'ok'
                          ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                          : row.result.status === 'warn'
                          ? 'bg-amber-500/10 border-amber-500/40 text-amber-700 dark:text-amber-300'
                          : 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {row.result.status === 'ok' ? (
                        <Lightbulb className="w-4 h-4 shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      )}
                      <span>{row.result.message}</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => toggleLabComplete(row.labId)}
                  className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                    done
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/40'
                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  {done ? 'Лабораторка выполнена (+30 XP начислено)' : 'Отметить лабораторку выполненной (+30 XP)'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
