import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  Gauge,
  HelpCircle,
  Lightbulb,
  RefreshCw,
  Sliders,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';

type Mode = 'study' | 'exam';
type ScenarioId =
  | 'normal'
  | 'vacuum_leak'
  | 'fuel_pump'
  | 'leaking_injector'
  | 'evap_stuck'
  | 'dirty_maf'
  | 'exhaust_air';

interface TrimScenario {
  id: ScenarioId;
  title: string;
  shortTitle: string;
  badge: string;
  summary: string;
  diagnosticRule: string;
  evidence: string;
  // Curves sampled at throttle [0 (750 rpm), 50 (2500 rpm), 85 (3500 rpm)]
  mafPoints: [number, number, number];
  mapPoints: [number, number, number];
  stftPoints: [number, number, number];
  ltftPoints: [number, number, number];
  o2BiasPoints: [number, number, number]; // -1 = stuck lean, 0 = normal oscillation, +1 = stuck rich
}

const SCENARIOS: TrimScenario[] = [
  {
    id: 'normal',
    title: 'Норма (эталонный двигатель 2.0L)',
    shortTitle: 'Норма',
    badge: 'OK',
    summary: 'Топливоподача и учёт воздуха сбалансированы во всём диапазоне оборотов.',
    diagnosticRule: 'В этой синтетической записи поправки малы, но это не доказывает все функции двигателя. Условный узкополосный O2 переключается; эталоны применимы только к заданному режиму.',
    evidence: 'Сопоставимые архивы: подача соответствует запросу, герметичность проверенной зоны и датчики соответствуют эталонам этой модели.',
    mafPoints: [2.6, 11.8, 32.0],
    mapPoints: [31, 36, 76],
    stftPoints: [0, -1, 1],
    ltftPoints: [1, 1, 2],
    o2BiasPoints: [0, 0, 0],
  },
  {
    id: 'vacuum_leak',
    title: 'Подсос воздуха во впуск (Vacuum Leak)',
    shortTitle: 'Подсос воздуха',
    badge: 'P0171',
    summary: 'Неучтённый воздух попадает в коллектор после MAF, особенно сильно на высоком разрежении ХХ.',
    diagnosticRule: 'В модели положительная коррекция сильнее при малом расходе. Поддерживает гипотезу неучтённого воздуха, а локализацию даёт независимый отчёт.',
    evidence: 'Независимый отчёт: локализован неучтённый поток после MAF; подача соответствует запросу.',
    mafPoints: [1.8, 10.9, 31.4],
    mapPoints: [46, 39, 77],
    stftPoints: [16, 4, 1],
    ltftPoints: [19, 7, 3],
    o2BiasPoints: [-0.55, 0, 0],
  },
  {
    id: 'fuel_pump',
    title: 'Умирающий бензонасос (низкое давление)',
    shortTitle: 'Бензонасос',
    badge: 'P0171 / Load',
    summary: 'Производительности насоса хватает на холостом ходу, но не хватает при росте расхода топлива.',
    diagnosticRule: 'В модели положительная коррекция растёт с нагрузкой. Это аргумент проверить подачу и достоверность учёта воздуха, а не универсальный диагноз.',
    evidence: 'Отчёт подачи: фактический расход ниже запроса при сохранённом питании, отчёт герметичности проверенной зоны без отклонений.',
    mafPoints: [2.6, 11.8, 32.0],
    mapPoints: [31, 36, 76],
    stftPoints: [4, 13, 24],
    ltftPoints: [5, 14, 21],
    o2BiasPoints: [0, -0.35, -0.85],
  },
  {
    id: 'leaking_injector',
    title: 'Негерметичная / текущая форсунка',
    shortTitle: 'Текущая форсунка',
    badge: 'P0172',
    summary: 'Форсунка подтекает лишним топливом в цилиндр; ЭБУ вынужден урезать время впрыска.',
    diagnosticRule: 'Отрицательная коррекция совместима с лишней подачей; негерметичность подтверждает отдельный отчёт, а не сигнал O2.',
    evidence: 'Профессиональный стенд выявил негерметичность форсунки в установленных условиях; отчёт EVAP без аномалии.',
    mafPoints: [2.6, 11.8, 32.0],
    mapPoints: [31, 36, 76],
    stftPoints: [-15, -8, -3],
    ltftPoints: [-18, -11, -5],
    o2BiasPoints: [0.65, 0.25, 0],
  },
  {
    id: 'evap_stuck',
    title: 'Заклинивший открытым клапан EVAP',
    shortTitle: 'Клапан EVAP',
    badge: 'P0441 / P0172',
    summary: 'Клапан продувки адсорбера постоянно открыт, затягивая пары бензина и воздух из бака на ХХ.',
    diagnosticRule: 'При данной смеси паров моделируется отрицательная коррекция. Неожиданный поток продувки может влиять иначе в другой системе.',
    evidence: 'В архиве обнаружен поток продувки при закрытой команде; отдельный отчёт герметичности форсунок соответствует эталону.',
    mafPoints: [2.1, 11.5, 31.9],
    mapPoints: [43, 37, 76],
    stftPoints: [-16, -3, 0],
    ltftPoints: [-15, -4, -1],
    o2BiasPoints: [0.6, 0, 0],
  },
  {
    id: 'dirty_maf',
    title: 'Загрязнённый MAF (ДМРВ с налётом)',
    shortTitle: 'Грязный MAF',
    badge: 'P0171 / MAF',
    summary: 'Масляная плёнка на нити ДМРВ занижает измеренный расход воздуха пропорционально потоку.',
    diagnosticRule: 'Данные MAF отличаются от эталона этой модели, но только независимая проверка подтверждает смещение измерения.',
    evidence: 'Сопоставимый эталон независимого измерения расхода показывает занижение измерения MAF; подача соответствует запросу.',
    mafPoints: [2.1, 9.4, 25.8],
    mapPoints: [31, 36, 76],
    stftPoints: [7, 14, 18],
    ltftPoints: [8, 15, 17],
    o2BiasPoints: [-0.15, -0.35, -0.45],
  },
  {
    id: 'exhaust_air',
    title: 'Воздух в выпуске до управляющего датчика',
    shortTitle: 'Воздух выпуска',
    badge: 'Lean indication',
    summary: 'В выбранном случае воздух в выпуске изменяет наблюдение датчика; это не доказательство бедной смеси в цилиндре.',
    diagnosticRule: 'Положительная поправка характерна для данной ложной обратной связи; независимый архив локализует выпускную ветвь.',
    evidence: 'Отчёт подачи соответствует запросу, отдельно локализован воздух в выпуске до B1S1; независимый архив подтверждает искажённое наблюдение.',
    mafPoints: [2.6, 11.8, 32],
    mapPoints: [31, 36, 76],
    stftPoints: [16, 12, 8],
    ltftPoints: [6, 6, 5],
    o2BiasPoints: [-0.6, -0.5, -0.3],
  },
];

function interpolateThree(throttle: number, pts: [number, number, number]): number {
  if (throttle <= 50) {
    const t = throttle / 50;
    return pts[0] + (pts[1] - pts[0]) * t;
  }
  if (throttle <= 85) {
    const t = (throttle - 50) / 35;
    return pts[1] + (pts[2] - pts[1]) * t;
  }
  const t = (throttle - 85) / 15;
  return pts[2] + (pts[2] - pts[1]) * 0.25 * t;
}

function throttleToRpm(throttle: number): number {
  if (throttle <= 50) {
    return Math.round(750 + (throttle / 50) * (2500 - 750));
  }
  if (throttle <= 85) {
    return Math.round(2500 + ((throttle - 50) / 35) * (3500 - 2500));
  }
  return Math.round(3500 + ((throttle - 85) / 15) * 700);
}

function pickRandomScenario(excludeId?: ScenarioId): ScenarioId {
  const pool = SCENARIOS.filter((s) => s.id !== excludeId);
  return pool[Math.floor(Math.random() * pool.length)]?.id ?? 'vacuum_leak';
}

export const FuelTrimsPage: React.FC<{ initialMode?: Mode }> = ({ initialMode }) => {
  const { state, completeMission } = useProgress();
  const [mode, setMode] = useState<Mode>(initialMode ?? 'study');
  const [studyScenarioId, setStudyScenarioId] = useState<ScenarioId>('vacuum_leak');
  const [examScenarioId, setExamScenarioId] = useState<ScenarioId>(() => pickRandomScenario());
  const [throttle, setThrottle] = useState<number>(0); // 0 = 750 rpm, 50 = 2500 rpm, 85 = 3500 rpm
  const [tick, setTick] = useState<number>(0);
  const [o2History, setO2History] = useState<number[]>(() => Array(48).fill(0.45));

  // Exam state
  const [selectedGuess, setSelectedGuess] = useState<ScenarioId | null>(null);
  const [examResult, setExamResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [examSolvedCount, setExamSolvedCount] = useState<number>(0);
  const [evidenceOpened, setEvidenceOpened] = useState(false);
  const [observedIdle, setObservedIdle] = useState(false);
  const [observedLoad, setObservedLoad] = useState(false);

  const activeScenario = useMemo(() => {
    const targetId = mode === 'study' ? studyScenarioId : examScenarioId;
    return SCENARIOS.find((s) => s.id === targetId) ?? SCENARIOS[0];
  }, [mode, studyScenarioId, examScenarioId]);

  const isWotOpenLoop = throttle >= 94;

  // Live telemetry calculation
  const telemetry = useMemo(() => {
    const baseRpm = throttleToRpm(throttle);
    const rpmJitter = Math.round(Math.sin(tick * 0.7) * 14 + Math.cos(tick * 1.3) * 8);
    const rpm = Math.max(680, baseRpm + rpmJitter);

    const baseMaf = interpolateThree(throttle, activeScenario.mafPoints);
    const maf = Math.max(1.2, Number((baseMaf + Math.sin(tick * 0.5) * 0.12).toFixed(1)));

    const baseMap = interpolateThree(throttle, activeScenario.mapPoints);
    const map = Math.round(baseMap + Math.sin(tick * 0.6) * 1);

    const baseLtft = Math.round(interpolateThree(throttle, activeScenario.ltftPoints));
    const rawStft = interpolateThree(throttle, activeScenario.stftPoints);
    const stft = isWotOpenLoop
      ? 0
      : Math.round(rawStft + Math.sin(tick * 0.45) * 1.6);

    const ltft = Math.max(-25, Math.min(25, baseLtft));
    const clampedStft = Math.max(-25, Math.min(25, stft));

    const bias = isWotOpenLoop ? 0.85 : interpolateThree(throttle, activeScenario.o2BiasPoints);
    const freq = 0.35 + (throttle / 100) * 0.55;
    const sine = Math.sin(tick * freq);

    let o2 = 0.45 + sine * 0.34;
    if (bias < -0.25) {
      // Lean lock
      o2 = 0.12 + (sine + 1) * 0.08 * (1 + bias);
    } else if (bias > 0.25) {
      // Rich lock
      o2 = 0.78 + sine * 0.07;
    } else if (bias !== 0) {
      o2 = 0.45 + bias * 0.28 + sine * 0.24;
    }
    o2 = Number(Math.max(0.05, Math.min(0.95, o2)).toFixed(2));

    const loopStatus = isWotOpenLoop
      ? 'Open Loop (условная стратегия)'
      : activeScenario.id === 'fuel_pump' && throttle >= 80
      ? 'Closed Loop (условный предел модели)'
      : 'Closed Loop';

    return { rpm, maf, map, stft: clampedStft, ltft, o2, loopStatus };
  }, [throttle, activeScenario, tick, isWotOpenLoop]);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((t) => t + 1);
    }, 120);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    setO2History((prev) => [...prev.slice(1), telemetry.o2]);
  }, [telemetry.o2]);

  const o2Polyline = useMemo(() => {
    return o2History
      .map((v, idx) => {
        const x = (idx / (o2History.length - 1)) * 320;
        const y = 96 - v * 86;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [o2History]);

  const handleExamSubmit = (guessId: ScenarioId) => {
    if (examResult?.ok) return;
    if (!observedIdle || !observedLoad || !evidenceOpened) {
      setExamResult({ok:false,message:'Сначала зафиксируйте два режима и откройте независимый архив. Коррекция сама по себе не доказывает деталь.'});
      return;
    }
    setSelectedGuess(guessId);
    if (guessId === examScenarioId) {
      setExamSolvedCount((c) => c + 1);
      setExamResult({
        ok: true,
        message: `Верно для этой модели и независимого архива: «${activeScenario.title}». ${activeScenario.diagnosticRule}`,
      });
      completeMission('fuel-trim-exam', 50);
    } else {
      const guessed = SCENARIOS.find((s) => s.id === guessId);
      setExamResult({
        ok: false,
        message: `Не совсем: у варианта «${guessed?.shortTitle}» другая динамика на ХХ и под нагрузкой. Сопоставьте выбранные учебные записи и независимое наблюдение, затем повторите вывод.`,
      });
    }
  };

  const startNewExam = () => {
    setExamScenarioId((prev) => pickRandomScenario(prev));
    setSelectedGuess(null);
    setExamResult(null);
    setThrottle(0);
    setEvidenceOpened(false); setObservedIdle(false); setObservedLoad(false);
  };

  const renderTrimBar = (label: string, value: number) => {
    const pct = Math.min(100, Math.abs(value) * 4); // ±25% -> 100% half bar
    const barColor = value < 0 ? 'bg-violet-500' : 'bg-sky-500';

    return (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs font-bold">
          <span>{label}</span>
          <span
            className="font-mono text-sm text-sky-500"
          >
            {value > 0 ? `+${value}%` : `${value}%`}
          </span>
        </div>
        <div className="relative h-3.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
          <div className="w-1/2 flex justify-end border-r border-slate-400 dark:border-slate-600">
            {value < 0 && (
              <div
                className={`h-full ${barColor} transition-all duration-150`}
                style={{ width: `${pct}%` }}
              />
            )}
          </div>
          <div className="w-1/2 flex justify-start">
            {value > 0 && (
              <div
                className={`h-full ${barColor} transition-all duration-150`}
                style={{ width: `${pct}%` }}
              />
            )}
          </div>
        </div>
        <div className="flex justify-between text-[11px] text-slate-400 font-mono">
          <span>−25% (уменьшить)</span>
          <span>0%</span>
          <span>+25% (увеличить)</span>
        </div>
      </div>
    );
  };

  const examDone = state.completedMissions.includes('fuel-trim-exam');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold mb-2">
              <Gauge className="w-4 h-4" />
              Live Data сканер · Диагностика топливоподачи
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Интерактивный тренажёр Live Data (STFT / LTFT)
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Синтетические записи заданных режимов: сравните коррекции и независимый отчёт. Ползунок не описывает универсальную связь педали, оборотов и нагрузки. Узкополосный O2 — выбранная модель, не все датчики. Только банк B1; B2 не моделируется. Цвета обозначают направление поправки, не универсальный диагноз.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMode('study');
                setExamResult(null);
              }}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                mode === 'study'
                  ? 'bg-sky-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              Изучение ({SCENARIOS.length} сценариев)
            </button>
            <button
              type="button"
              onClick={() => setMode('exam')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
                mode === 'exam'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Sparkles className="w-4 h-4" />
              Экзамен (доказательства)
            </button>
            {examDone && (
              <span className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                <Award className="w-4 h-4" />
                Экзамен сдан (+50 XP)
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid: Scanner Screen + Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Live Scanner Screen */}
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h2 className="font-extrabold text-base sm:text-lg">Экран сканера OBD-II · Live Data</h2>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                isWotOpenLoop
                  ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                  : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {telemetry.loopStatus}
            </span>
          </div>

          {/* 6 Telemetry Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[12px] font-bold uppercase text-slate-500">RPM (Обороты)</div>
              <div className="text-2xl font-mono font-black mt-1 text-sky-500">
                {telemetry.rpm}
              </div>
              <div className="text-[12px] text-slate-400">об/мин (ХХ модели ~750)</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[12px] font-bold uppercase text-slate-500">MAF (ДМРВ)</div>
              <div className="text-2xl font-mono font-black mt-1">
                {telemetry.maf.toFixed(1)} <span className="text-sm font-bold text-slate-400">г/с</span>
              </div>
              <div className="text-[12px] text-slate-400">Эталон модели ХХ ~2.6 г/с</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[12px] font-bold uppercase text-slate-500">MAP (Давление)</div>
              <div className="text-2xl font-mono font-black mt-1">
                {telemetry.map} <span className="text-sm font-bold text-slate-400">кПа</span>
              </div>
              <div className="text-[12px] text-slate-400">Эталон модели ХХ ~30–32 кПа</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[12px] font-bold uppercase text-slate-500">O2 B1S1 (Лямбда)</div>
              <div className="text-2xl font-mono font-black mt-1 text-amber-500">
                {telemetry.o2.toFixed(2)} <span className="text-sm font-bold text-slate-400">В</span>
              </div>
              <div className="text-[12px] text-slate-400">условный узкополосный сигнал</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[12px] font-bold uppercase text-slate-500">STFT (Краткая)</div>
              <div
                className="text-2xl font-mono font-black mt-1 text-sky-500"
              >
                {isWotOpenLoop ? 'не активно' : telemetry.stft > 0 ? `+${telemetry.stft}%` : `${telemetry.stft}%`}
              </div>
              <div className="text-[12px] text-slate-400">Быстрая реакция ЭБУ</div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <div className="text-[12px] font-bold uppercase text-slate-500">LTFT (Долгая)</div>
              <div
                className="text-2xl font-mono font-black mt-1 text-sky-500"
              >
                {isWotOpenLoop ? 'не сравнивать' : telemetry.ltft > 0 ? `+${telemetry.ltft}%` : `${telemetry.ltft}%`}
              </div>
              <div className="text-[12px] text-slate-400">Накопленная память · ячейка модели</div>
            </div>
          </div>

          {/* Fuel Trim Bars */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4">
            {isWotOpenLoop ? <p className="text-sm">STFT не активно в этом режиме модели.</p> : renderTrimBar('STFT (Short Term Fuel Trim)', telemetry.stft)}
            {isWotOpenLoop ? <p className="text-sm">LTFT: сохранённая адаптация может использоваться, но её текущая применимость в этой точке не подтверждена.</p> : renderTrimBar('LTFT (Long Term Fuel Trim)', telemetry.ltft)}
            {!isWotOpenLoop&&<p className="text-xs text-slate-500 dark:text-slate-300">Условное произведение поправок: {(((1+telemetry.stft/100)*(1+telemetry.ltft/100)-1)*100).toFixed(2)}% к базовому расчёту. Не норматив и не измеренный расход.</p>}
          </div>

          {/* O2 Live Sine Graph */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-100">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-bold flex items-center gap-1.5 text-sky-400">
                <Activity className="w-4 h-4" />
                Учебная имитация O2 B1S1 (0.0 – 1.0 В)
              </span>
              <span className="font-mono text-amber-400">{telemetry.o2.toFixed(2)} В</span>
            </div>
            <svg viewBox="0 0 320 105" className="w-full h-28 overflow-visible">
              {/* Stoichiometric 0.45V line */}
              <line x1="0" y1="57" x2="320" y2="57" stroke="#475569" strokeDasharray="4 4" strokeWidth="1" />
              <text x="4" y="53" className="fill-slate-400 text-[10px] font-mono">
                0.45 В (опора модели)
              </text>
              <line x1="0" y1="18" x2="320" y2="18" stroke="#1e293b" strokeWidth="1" />
              <text x="4" y="14" className="fill-slate-500 text-[10px] font-mono">
                0.9 В (сигнал rich модели)
              </text>
              <line x1="0" y1="90" x2="320" y2="90" stroke="#1e293b" strokeWidth="1" />
              <text x="4" y="102" className="fill-slate-500 text-[10px] font-mono">
                0.1 В (сигнал lean модели)
              </text>
              <polyline
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeLinejoin="round"
                points={o2Polyline}
              />
            </svg>
          </div>

          {/* Throttle Control */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold flex items-center gap-2">
                <Sliders className="w-4 h-4 text-sky-500" />
                Режим модели ({Math.round(throttle)}%)
              </span>
              <span className="text-xs font-mono font-bold text-slate-500 dark:text-slate-400">
                {throttleToRpm(throttle)} об/мин
              </span>
            </div>

            <input
              type="range"
              aria-label="Режим модели"
              min={0}
              max={100}
              step={1}
              value={throttle}
              onChange={(e) => setThrottle(Number(e.target.value))}
              className="w-full accent-sky-500 cursor-pointer"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setThrottle(0)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  throttle === 0
                    ? 'bg-sky-500 text-white border-sky-500'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                Холостой ход 750 об/мин
              </button>
              <button
                type="button"
                onClick={() => setThrottle(50)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  throttle === 50
                    ? 'bg-sky-500 text-white border-sky-500'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                Средние 2500 об/мин
              </button>
              <button
                type="button"
                onClick={() => setThrottle(85)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                  throttle === 85
                    ? 'bg-sky-500 text-white border-sky-500'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700'
                }`}
              >
                Под нагрузкой 3500 об/мин
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Study Scenarios OR Exam */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
          {mode === 'study' ? (
            <div className="space-y-4">
              <div>
                <h3 className="text-lg font-extrabold">Выберите сценарий неисправности</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Сравните отдельные STFT/LTFT при разных режимах модели, не считайте сумму универсальной.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {SCENARIOS.map((sc) => {
                  const active = sc.id === studyScenarioId;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setStudyScenarioId(sc.id)}
                      className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                        active
                          ? 'bg-sky-500/15 border-sky-500 text-sky-700 dark:text-sky-300'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <span className="text-sm font-bold">{sc.title}</span>
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 shrink-0">
                        {sc.badge}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-600 dark:text-amber-400">
                  <Lightbulb className="w-4 h-4" />
                  Как узнать по Live Data
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {activeScenario.summary}
                </p>
                <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-100 font-semibold leading-relaxed pt-1 border-t border-amber-500/20">
                  {activeScenario.diagnosticRule}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-amber-500">
                    <HelpCircle className="w-4 h-4" />
                    Экзаменационный кейс · Решено: {examSolvedCount}
                  </div>
                  <h3 className="text-lg font-extrabold mt-1">Обоснуйте гипотезу</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Запишите ХХ и режим большой нагрузки модели, затем откройте независимый архив.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={startNewExam}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Новый кейс
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs text-slate-700 dark:text-slate-300">
                <strong>Подсказка:</strong> сильный плюс на ХХ и плюс с ростом нагрузки поддерживают разные гипотезы. Не выбирайте узел лишь по коррекции.
              </div>

              <div className="p-3 rounded-xl border border-slate-400 space-y-2 text-xs">
                <p>Наблюдения: {Number(observedIdle)+Number(observedLoad)}/2, независимый архив: {evidenceOpened ? 'открыт' : 'не открыт'}</p>
                <button type="button" disabled={throttle !== 0 || observedIdle} className="px-3 py-2 rounded border disabled:opacity-40" onClick={()=>setObservedIdle(true)}>Записать ХХ</button>
                <button type="button" disabled={throttle !== 85 || observedLoad} className="px-3 py-2 rounded border disabled:opacity-40" onClick={()=>setObservedLoad(true)}>Записать нагрузку</button>
                <button type="button" className="px-3 py-2 rounded border" onClick={()=>setEvidenceOpened(true)}>Открыть независимый архив</button>
                {evidenceOpened && <p>{activeScenario.evidence}</p>}
              </div>
              <div className="grid grid-cols-1 gap-2">
                {SCENARIOS.map((sc) => {
                  const isPicked = selectedGuess === sc.id;
                  const isCorrect = examResult?.ok && isPicked;
                  const isWrong = examResult && !examResult.ok && isPicked;

                  return (
                    <button
                      key={sc.id}
                      type="button"
                      disabled={Boolean(examResult?.ok)}
                      onClick={() => handleExamSubmit(sc.id)}
                      className={`w-full text-left p-3.5 rounded-xl border text-sm font-bold transition-all flex items-center justify-between gap-2 ${
                        isCorrect
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                          : isWrong
                          ? 'bg-rose-500/20 border-rose-500 text-rose-700 dark:text-rose-300'
                          : 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-amber-500'
                      }`}
                    >
                      <span>{sc.title}</span>
                      {isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                      {isWrong && <XCircle className="w-4 h-4 text-rose-500 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {examResult && (
                <div
                  className={`p-4 rounded-xl border text-xs sm:text-sm font-medium leading-relaxed ${
                    examResult.ok
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-800 dark:text-emerald-200'
                      : 'bg-rose-500/15 border-rose-500/40 text-rose-800 dark:text-rose-200'
                  }`}
                >
                  {examResult.message}
                  {examResult.ok && (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={startNewExam}
                        className="px-4 py-2 rounded-lg text-xs font-extrabold bg-emerald-600 text-white hover:bg-emerald-500"
                      >
                        Следующий случайный дефект →
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Quick reference footer */}
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 text-[12px] text-slate-500 dark:text-slate-400">
            <strong>Шпаргалка:</strong> положительная поправка добавляет топливо, отрицательная уменьшает. Это реакция регулятора, не прямое измерение состава или диагноз. Цвета обозначают направление, шкалы относятся к модели. Open loop и недоступные поля не равны нулю.
          </div>
        </div>
      </div>
    </div>
  );
};
