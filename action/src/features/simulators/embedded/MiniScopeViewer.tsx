import React, { useMemo, useState } from 'react';
import { Activity, AlertTriangle, CheckCircle2, RotateCcw } from 'lucide-react';

export type ScopePresetId =
  | 'ckp-cmp'
  | 'maf-map-tps'
  | 'lambda-o2'
  | 'cat-p0420'
  | 'rel-compression'
  | 'current-ripple'
  | 'px-pressure'
  | 'dx-cranking'
  | 'attenuator-dc-ac'
  | 'fuel-cut-o2';

export interface ScopeConfig {
  preset?: ScopePresetId;
  faultLevel?: number; // 0 = norm, 1..100 = severity
  coupling?: 'DC' | 'AC';
}

interface PresetMeta {
  id: ScopePresetId;
  label: string;
  ch1Name: string;
  ch2Name: string;
  sliderLabel: string;
  timebase: string;
}

const PRESET_META: Record<ScopePresetId, PresetMeta> = {
  'ckp-cmp': {
    id: 'ckp-cmp',
    label: 'ДПКВ 60-2 + ДПРВ',
    ch1Name: 'CH1 ДПКВ (СКР)',
    ch2Name: 'CH2 ДПРВ (CMP)',
    sliderLabel: 'Сдвиг фазы ГРМ (0 = норма, >40 = +1…+2 зуба)',
    timebase: '5 мс/дел',
  },
  'maf-map-tps': {
    id: 'maf-map-tps',
    label: 'ДМРВ / MAP / TPS',
    ch1Name: 'CH1 ДМРВ / MAP',
    ch2Name: 'CH2 TPS (резкий газ)',
    sliderLabel: 'Загрязнение / инерция датчика',
    timebase: '200 мс/дел',
  },
  'lambda-o2': {
    id: 'lambda-o2',
    label: 'Лямбда ДК1 (0.1–0.9 В)',
    ch1Name: 'CH1 Узкополосный ДК1',
    ch2Name: 'CH2 Целевой сигнал',
    sliderLabel: 'Отравление / вялость датчика',
    timebase: '500 мс/дел',
  },
  'cat-p0420': {
    id: 'cat-p0420',
    label: 'Катализатор ДК1 vs ДК2',
    ch1Name: 'CH1 ДК1 (до ката)',
    ch2Name: 'CH2 ДК2 (после ката)',
    sliderLabel: 'Износ катализатора (0 = живой, 100 = пустой)',
    timebase: '1 с/дел',
  },
  'rel-compression': {
    id: 'rel-compression',
    label: 'Относительная компрессия',
    ch1Name: 'CH1 Ток стартера (А)',
    ch2Name: 'CH2 Синхро цил. 1',
    sliderLabel: 'Потеря компрессии в цил. #3',
    timebase: '100 мс/дел',
  },
  'current-ripple': {
    id: 'current-ripple',
    label: 'Пульсации тока мотора',
    ch1Name: 'CH1 Ток щёток (А)',
    ch2Name: 'CH2 Средний ток',
    sliderLabel: 'Выгорание ламели коллектора',
    timebase: '2 мс/дел',
  },
  'px-pressure': {
    id: 'px-pressure',
    label: 'Px давление в цилиндре',
    ch1Name: 'CH1 Px (бар)',
    ch2Name: 'CH2 ВМТ (синхро)',
    sliderLabel: 'Забитость выпуска / подпор',
    timebase: '5 мс/дел',
  },
  'dx-cranking': {
    id: 'dx-cranking',
    label: 'Dx пульсации впуска',
    ch1Name: 'CH1 Вакуум на прокрутке',
    ch2Name: 'CH2 Синхро цил. 1',
    sliderLabel: 'Подгорание клапана цил. #2',
    timebase: '20 мс/дел',
  },
  'attenuator-dc-ac': {
    id: 'attenuator-dc-ac',
    label: 'Вход DC/AC и делитель 10:1',
    ch1Name: 'CH1 Вход осциллографа',
    ch2Name: 'CH2 Опорный 0 В',
    sliderLabel: 'Индуктивный выброс / уровень шума',
    timebase: '1 мс/дел',
  },
  'fuel-cut-o2': {
    id: 'fuel-cut-o2',
    label: 'Тест обогащения / Fuel Cut',
    ch1Name: 'CH1 ДК1 (В)',
    ch2Name: 'CH2 Форсунка (мс)',
    sliderLabel: 'Запаздывание отклика ДК1',
    timebase: '500 мс/дел',
  },
};

export interface ScopeMetrics {
  status: 'ok' | 'warn' | 'fault';
  statusLabel: string;
  metricA: string;
  metricB: string;
  diagnosis: string;
  ch1Path: string;
  ch2Path: string;
}

export function calculateScopeMetrics(
  preset: ScopePresetId,
  faultLevel: number,
  coupling: 'DC' | 'AC' = 'DC'
): ScopeMetrics {
  const f = Math.max(0, Math.min(100, faultLevel));
  const width = 440;
  const x0 = 30;
  const samples = 110;

  const toPath = (fn: (t: number) => number, baseY = 128, scale = 95) => {
    const pts: string[] = [];
    for (let i = 0; i <= samples; i++) {
      const t = i / samples;
      const x = x0 + t * width;
      const val = Math.max(-0.2, Math.min(1.15, fn(t)));
      const y = baseY - val * scale;
      pts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
    }
    return pts.join(' ');
  };

  if (preset === 'ckp-cmp') {
    const shiftTeeth = Math.round((f / 100) * 2.4);
    const shiftT = shiftTeeth * 0.045;
    const ch1 = toPath((t) => {
      const tooth = Math.floor(t * 24);
      if (tooth === 10 || tooth === 11) return 0.12;
      return (t * 24) % 1 < 0.5 ? 0.85 : 0.12;
    }, 90, 55);
    const ch2 = toPath((t) => {
      const ts = (t - shiftT + 1) % 1;
      return ts > 0.35 && ts < 0.6 ? 0.82 : 0.1;
    }, 152, 52);
    const status = shiftTeeth === 0 ? 'ok' : shiftTeeth === 1 ? 'warn' : 'fault';
    return {
      status,
      statusLabel:
        shiftTeeth === 0
          ? 'Синхронизация ДПКВ/ДПРВ в норме'
          : `Сдвиг фазы +${shiftTeeth} зуб. (риск P0016!)`,
      metricA: `Сдвиг: ${shiftTeeth} зуб.`,
      metricB: shiftTeeth === 0 ? 'P0016 нет' : 'P0016 активен',
      diagnosis:
        shiftTeeth === 0
          ? 'Фронт ДПРВ попадает точно на эталонный зуб после пропуска 60-2.'
          : 'Рассинхрон валов: проверьте метки ГРМ, растяжение цепи или муфту фазорегулятора.',
      ch1Path: ch1,
      ch2Path: ch2,
    };
  }

  if (preset === 'cat-p0420') {
    const health = Math.round(100 - f * 0.9);
    const dk2Amp = 0.06 + (f / 100) * 0.72;
    const ch1 = toPath((t) => 0.45 + 0.36 * Math.sin(t * Math.PI * 10), 100, 68);
    const ch2 = toPath((t) => 0.45 + dk2Amp * 0.42 * Math.sin(t * Math.PI * 10 - 0.8), 152, 56);
    const status = health >= 55 ? 'ok' : health >= 38 ? 'warn' : 'fault';
    return {
      status,
      statusLabel:
        status === 'ok'
          ? `Катализатор живой (${health}%)`
          : status === 'warn'
            ? `Старение катализатора (${health}%)`
            : `Ошибка P0420! ДК2 повторяет ДК1 (${health}%)`,
      metricA: `Ёмкость O₂: ${health}%`,
      metricB: `Амплитуда ДК2: ${(dk2Amp * 0.85).toFixed(2)} В`,
      diagnosis:
        status === 'ok'
          ? 'Исправный катализатор буферизует кислород: ДК2 держит почти ровную линию 0.6–0.7 В.'
          : 'Амплитуда ДК2 выросла и копирует синусоиду ДК1 — кислородная ёмкость сот исчерпана.',
      ch1Path: ch1,
      ch2Path: ch2,
    };
  }

  if (preset === 'rel-compression') {
    const dropFactor = (f / 100) * 0.48;
    const ch1 = toPath((t) => {
      const idx = Math.floor(t * 4);
      const local = (t * 4) % 1;
      const peak = idx === 2 ? 0.9 - dropFactor : 0.9;
      return 0.15 + peak * Math.exp(-Math.pow((local - 0.5) * 6, 2));
    }, 136, 95);
    const ch2 = toPath((t) => (t < 0.08 ? 0.85 : 0.08), 155, 42);
    const cyl3Pct = Math.round(100 - dropFactor * 100);
    const status = cyl3Pct >= 88 ? 'ok' : cyl3Pct >= 75 ? 'warn' : 'fault';
    return {
      status,
      statusLabel:
        status === 'ok'
          ? 'Компрессия по 4 цилиндрам ровная'
          : `Провал тока в цил. #3 (~${cyl3Pct}% от нормы)`,
      metricA: `Цил. #3: ${cyl3Pct}%`,
      metricB: `Разброс: ${100 - cyl3Pct}%`,
      diagnosis:
        status === 'ok'
          ? 'Пики пускового тока всех цилиндров одинаковы — механика герметична.'
          : 'Низкий пик тока на такте сжатия #3 указывает на потерю компрессии (клапан/кольца/прокладка).',
      ch1Path: ch1,
      ch2Path: ch2,
    };
  }

  if (preset === 'current-ripple') {
    const defect = f / 100;
    const ch1 = toPath((t) => {
      const seg = Math.floor(t * 8);
      const base = 0.52 + 0.18 * Math.sin(t * Math.PI * 16);
      if (seg === 4 && defect > 0.25) return base - defect * 0.48;
      return base;
    }, 136, 95);
    const ch2 = toPath(() => 0.52, 136, 95);
    const status = defect < 0.25 ? 'ok' : defect < 0.6 ? 'warn' : 'fault';
    return {
      status,
      statusLabel:
        status === 'ok'
          ? 'Пульсации тока коллектора равномерные'
          : 'Провал на одной ламели / изношена щётка',
      metricA: `Провал: ${Math.round(defect * 100)}%`,
      metricB: `Ламелей: 8/об`,
      diagnosis:
        status === 'ok'
          ? 'Равномерная гребёнка подтверждает исправность обмоток якоря и хороший прижим щёток.'
          : 'Регулярный глубокий провал раз в оборот говорит о подгоревшей ламели или обрыве секции якоря.',
      ch1Path: ch1,
      ch2Path: ch2,
    };
  }

  if (preset === 'px-pressure') {
    const backpressureBar = Number(((f / 100) * 1.4).toFixed(2));
    const ch1 = toPath((t) => {
      const comp = 0.85 * Math.exp(-Math.pow((t - 0.3) * 14, 2));
      const exhaust = (0.04 + (backpressureBar / 1.6) * 0.35) * (t > 0.55 && t < 0.88 ? 1 : 0);
      return 0.08 + comp + exhaust;
    }, 145, 110);
    const ch2 = toPath((t) => (Math.abs(t - 0.3) < 0.025 ? 0.8 : 0.08), 152, 42);
    const status = backpressureBar < 0.35 ? 'ok' : backpressureBar < 0.7 ? 'warn' : 'fault';
    return {
      status,
      statusLabel:
        status === 'ok'
          ? 'Px в норме: выпуск свободен'
          : `Повышенное противодавление (${backpressureBar} бар)`,
      metricA: `Подпор: ${backpressureBar} бар`,
      metricB: `Потери: ${Math.round(10 + f * 0.2)}%`,
      diagnosis:
        status === 'ok'
          ? 'На такте выпуска давление близко к атмосферному (< 0.3 бар).'
          : 'На такте выпуска «ступенька» выше 0.5 бар — забит катализатор или глушитель.',
      ch1Path: ch1,
      ch2Path: ch2,
    };
  }

  if (preset === 'dx-cranking') {
    const leak = f / 100;
    const ch1 = toPath((t) => {
      const idx = Math.floor(t * 4);
      const base = 0.5 + 0.25 * Math.sin(t * Math.PI * 8);
      return idx === 1 ? base - leak * 0.34 : base;
    }, 136, 95);
    const ch2 = toPath((t) => (t < 0.08 ? 0.8 : 0.08), 155, 42);
    const status = leak < 0.25 ? 'ok' : leak < 0.55 ? 'warn' : 'fault';
    return {
      status,
      statusLabel:
        status === 'ok'
          ? 'Пульсации впуска симметричны'
          : 'Выпадение одного пика вакуума (клапан #2)',
      metricA: `Асимметрия: ${Math.round(leak * 45)}%`,
      metricB: 'Режим: прокрутка',
      diagnosis:
        status === 'ok'
          ? 'Все цилиндры создают одинаковое разрежение на такте впуска.'
          : 'Асимметрия пиков разрежения указывает на подгорание или зажатый зазор клапана.',
      ch1Path: ch1,
      ch2Path: ch2,
    };
  }

  if (preset === 'attenuator-dc-ac') {
    const spike = 0.35 + (f / 100) * 0.72;
    const ch1 = toPath((t) => {
      const offset = coupling === 'DC' ? 0.3 : 0.0;
      if (t > 0.48 && t < 0.51) return offset + spike;
      return offset + 0.1 * Math.sin(t * Math.PI * 12);
    }, 138, 92);
    const ch2 = toPath(() => 0.05, 138, 92);
    const status = f > 70 && coupling === 'DC' ? 'warn' : 'ok';
    return {
      status,
      statusLabel:
        status === 'warn'
          ? 'Высокий выброс — используйте делитель 10:1!'
          : `Режим ${coupling}: сигнал в безопасном диапазоне`,
      metricA: `Вход: ${coupling}`,
      metricB: `Пик: ${Math.round(12 + f * 0.65)} В`,
      diagnosis:
        coupling === 'AC'
          ? 'Закрытый вход AC отсекает постоянную составляющую 12 В и оставляет только пульсации.'
          : 'На открытом входе DC видна вся постоянная составляющая; для форсунок и катушек ставьте делитель 10:1.',
      ch1Path: ch1,
      ch2Path: ch2,
    };
  }

  // lambda-o2, maf-map-tps, fuel-cut-o2
  const slow = 1 + (f / 100) * 3.5;
  const ch1 = toPath((t) => {
    if (preset === 'maf-map-tps') {
      const rise = t > 0.2 ? 1 - Math.exp(-(t - 0.2) * (10 / slow)) : 0;
      return 0.15 + rise * 0.72;
    }
    if (preset === 'fuel-cut-o2') {
      return t < 0.35 ? 0.78 : t < 0.35 + 0.15 * slow ? 0.78 - ((t - 0.35) / (0.15 * slow)) * 0.68 : 0.1;
    }
    const freq = Math.max(1.2, 6 - (f / 100) * 4.5);
    const amp = Math.max(0.14, 0.42 - (f / 100) * 0.24);
    return 0.48 + amp * Math.sin(t * Math.PI * 2 * freq);
  }, 136, 98);
  const ch2 = toPath((t) => (preset === 'maf-map-tps' ? (t > 0.2 ? 0.85 : 0.12) : 0.48), 136, 98);
  const status = f < 30 ? 'ok' : f < 65 ? 'warn' : 'fault';
  return {
    status,
    statusLabel:
      status === 'ok'
        ? 'Отклик датчика быстрый и полный'
        : status === 'warn'
          ? 'Вялый отклик датчика'
          : 'Деградация / «зависание» сигнала!',
    metricA: `Отклик: ${Math.round(80 + f * 3.8)} мс`,
    metricB: status === 'ok' ? 'Норма < 180 мс' : 'Требуется проверка',
    diagnosis:
      status === 'ok'
        ? 'Фронт сигнала крутой, амплитуда достигает эталонных верхнего и нижнего порогов.'
        : 'Сглаженный фронт и суженная амплитуда — признак загрязнения чувствительного элемента или старения лямбда-зонда.',
    ch1Path: ch1,
    ch2Path: ch2,
  };
}

export interface MiniScopeViewerProps {
  initialState?: Record<string, unknown>;
  compact?: boolean;
}

export const MiniScopeViewer: React.FC<MiniScopeViewerProps> = ({ initialState }) => {
  const initPreset =
    typeof initialState?.preset === 'string' && initialState.preset in PRESET_META
      ? (initialState.preset as ScopePresetId)
      : 'ckp-cmp';
  const initFault = typeof initialState?.faultLevel === 'number' ? initialState.faultLevel : 0;
  const initCoupling = initialState?.coupling === 'AC' ? 'AC' : 'DC';

  const [preset, setPreset] = useState<ScopePresetId>(initPreset);
  const [faultLevel, setFaultLevel] = useState<number>(initFault);
  const [coupling, setCoupling] = useState<'DC' | 'AC'>(initCoupling);

  const meta = PRESET_META[preset];
  const calc = useMemo(
    () => calculateScopeMetrics(preset, faultLevel, coupling),
    [preset, faultLevel, coupling]
  );

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-sky-600 dark:text-sky-400">
          <Activity className="w-4 h-4" />
          <span>{meta.label}</span>
          <span className="text-slate-400 font-mono">· {meta.timebase}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {(['DC', 'AC'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCoupling(c)}
              className={`px-2 py-1 rounded text-[11px] font-extrabold border ${
                coupling === c
                  ? 'bg-sky-600 text-white border-sky-500'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
              }`}
            >
              {c}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setPreset(initPreset);
              setFaultLevel(initFault);
              setCoupling(initCoupling);
            }}
            className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800"
          >
            <RotateCcw className="w-3 h-3" />
            Сброс
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-slate-950 border border-slate-800 p-2.5">
        <svg viewBox="0 0 490 175" className="w-full h-44">
          {[28, 60, 92, 124, 156].map((y) => (
            <line key={y} x1="28" y1={y} x2="472" y2={y} stroke="#1e293b" strokeDasharray="3 3" />
          ))}
          {[110, 200, 290, 380].map((x) => (
            <line key={x} x1={x} y1="20" x2={x} y2="162" stroke="#1e293b" strokeDasharray="3 3" />
          ))}
          <path d={calc.ch1Path} fill="none" stroke="#f59e0b" strokeWidth="2.3" />
          <path d={calc.ch2Path} fill="none" stroke="#38bdf8" strokeWidth="2.1" />
          <text x="32" y="16" fill="#f59e0b" fontSize="10" fontWeight="bold">
            {meta.ch1Name}
          </text>
          <text x="205" y="16" fill="#38bdf8" fontSize="10" fontWeight="bold">
            {meta.ch2Name}
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
        <label className="md:col-span-7 block space-y-1">
          <div className="flex justify-between text-xs font-bold">
            <span>{meta.sliderLabel}</span>
            <span className="font-mono text-amber-500">{faultLevel}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={faultLevel}
            onChange={(e) => setFaultLevel(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </label>
        <div className="md:col-span-5 grid grid-cols-2 gap-2 text-center">
          <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold">
            {calc.metricA}
          </div>
          <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono font-bold">
            {calc.metricB}
          </div>
        </div>
      </div>

      <div
        className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
          calc.status === 'ok'
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
            : calc.status === 'warn'
              ? 'bg-amber-500/10 border-amber-500/35 text-amber-800 dark:text-amber-200'
              : 'bg-rose-500/10 border-rose-500/35 text-rose-800 dark:text-rose-200'
        }`}
      >
        {calc.status === 'ok' ? (
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
        )}
        <div>
          <div className="font-extrabold">{calc.statusLabel}</div>
          <div className="mt-0.5 leading-relaxed">{calc.diagnosis}</div>
        </div>
      </div>
    </div>
  );
};
