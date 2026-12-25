import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Info,
  Pause,
  Play,
  Sliders,
  Zap,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';

type PresetId = 'ignition' | 'timing' | 'can' | 'compression' | 'pwm_lin' | 'px_pressure' | 'cat_o2';
type CouplingMode = 'DC' | 'AC';
type IgnitionFault = 'normal' | 'shorted_coil' | 'wide_gap' | 'insulator_leak';
type CanFault = 'normal' | 'no_term' | 'short_canl_gnd' | 'swapped';
type CompressionFault = 'normal' | 'cyl3_low';
type PxFault = 'normal' | 'clogged_cat' | 'late_exhaust';
type CatFault = 'normal' | 'dead_cat';

const VOLTS_PER_DIV_OPTIONS = [0.5, 1, 2, 5, 10, 20, 50] as const;
const TIME_PER_DIV_MS_OPTIONS = [0.1, 0.5, 1, 2, 5, 10, 20] as const;

interface PresetMeta {
  id: PresetId;
  title: string;
  subtitle: string;
  defaultCh1VDiv: number;
  defaultCh2VDiv: number;
  defaultTimeMs: number;
  defaultProbe10x: boolean;
  defaultTrigger: number;
  ch1Label: string;
  ch2Label: string;
}

const PRESETS: PresetMeta[] = [
  {
    id: 'ignition',
    title: '1. Вторичка зажигания COP',
    subtitle: 'Пробой, полка горения и затухающие колебания катушки',
    defaultCh1VDiv: 2,
    defaultCh2VDiv: 5,
    defaultTimeMs: 0.5,
    defaultProbe10x: true,
    defaultTrigger: 3.0,
    ch1Label: 'Вторичка COP (кВ / 10:1)',
    ch2Label: 'Первичка / Импульс ЭБУ (5В)',
  },
  {
    id: 'timing',
    title: '2. Синхронизация ГРМ (ДПКВ 60-2 + ДПРВ)',
    subtitle: 'Поиск растяжения цепи ГРМ по сдвигу фаз валов',
    defaultCh1VDiv: 2,
    defaultCh2VDiv: 2,
    defaultTimeMs: 2,
    defaultProbe10x: false,
    defaultTrigger: 1.5,
    ch1Label: 'ДПКВ 60-2 (индуктивный)',
    ch2Label: 'ДПРВ (датчик Холла 0-5В)',
  },
  {
    id: 'can',
    title: '3. Шина CAN-H + CAN-L',
    subtitle: 'Дифференциальная пара, терминаторы 120 Ом и КЗ линий',
    defaultCh1VDiv: 1,
    defaultCh2VDiv: 1,
    defaultTimeMs: 0.1,
    defaultProbe10x: false,
    defaultTrigger: 2.9,
    ch1Label: 'CAN-H (Pin 6)',
    ch2Label: 'CAN-L (Pin 14)',
  },
  {
    id: 'compression',
    title: '4. Относит. компрессия (ток стартера)',
    subtitle: 'Токовые клещи 10 мВ/А (2.4 В = 240 А) + синхро Ц1',
    defaultCh1VDiv: 1,
    defaultCh2VDiv: 2,
    defaultTimeMs: 20,
    defaultProbe10x: false,
    defaultTrigger: 1.8,
    ch1Label: 'Ток стартера (10 мВ/А)',
    ch2Label: 'Синхронизация Цил. №1',
  },
  {
    id: 'pwm_lin',
    title: '5. ШИМ актуатора + LIN-шина',
    subtitle: 'Регулировка скважности ШИМ (10–90%) и пакеты LIN 12В↔0В',
    defaultCh1VDiv: 5,
    defaultCh2VDiv: 5,
    defaultTimeMs: 1,
    defaultProbe10x: false,
    defaultTrigger: 5.0,
    ch1Label: 'ШИМ актуатора (0-12В)',
    ch2Label: 'Шина LIN (пакеты 12В↔0В)',
  },
  {
    id: 'px_pressure',
    title: '6. Датчик давления в цилиндре (Px)',
    subtitle: 'Фазы ГРМ и противодавление забитого катализатора (М26)',
    defaultCh1VDiv: 2,
    defaultCh2VDiv: 2,
    defaultTimeMs: 10,
    defaultProbe10x: false,
    defaultTrigger: 3.0,
    ch1Label: 'Давление в цилиндре Px (В)',
    ch2Label: 'Искра Цил. №1 (ВМТ 360°)',
  },
  {
    id: 'cat_o2',
    title: '7. Катализатор (ДК1 + ДК2)',
    subtitle: 'Оценка кислородной ёмкости и ложной/реальной P0420 (М27)',
    defaultCh1VDiv: 0.2,
    defaultCh2VDiv: 0.2,
    defaultTimeMs: 20,
    defaultProbe10x: false,
    defaultTrigger: 0.45,
    ch1Label: 'ДК1 до катализатора (0.1–0.9 В)',
    ch2Label: 'ДК2 после катализатора (В)',
  },
];

interface SignalStats {
  vpp: number;
  vmax: number;
  vmin: number;
  freqHz: number;
  periodMs: number;
}

export const OscilloscopePage: React.FC<{ initialPreset?: PresetId }> = ({ initialPreset }) => {
  const { state, completeMission } = useProgress();
  const initialMeta = PRESETS.find((p) => p.id === initialPreset) ?? PRESETS[0];
  const [presetId, setPresetId] = useState<PresetId>(initialMeta.id);
  const [sawTimingStretch, setSawTimingStretch] = useState(false);
  const [sawPxOrComp, setSawPxOrComp] = useState(false);
  const [sawDeadCat, setSawDeadCat] = useState(false);
  const [running, setRunning] = useState(true);

  const [ch1Enabled, setCh1Enabled] = useState(true);
  const [ch2Enabled, setCh2Enabled] = useState(true);
  const [ch1VDiv, setCh1VDiv] = useState<number>(initialMeta.defaultCh1VDiv);
  const [ch2VDiv, setCh2VDiv] = useState<number>(initialMeta.defaultCh2VDiv);
  const [timeMsDiv, setTimeMsDiv] = useState<number>(initialMeta.defaultTimeMs);
  const [coupling, setCoupling] = useState<CouplingMode>('DC');
  const [probe10x, setProbe10x] = useState(initialMeta.defaultProbe10x);
  const [triggerLevel, setTriggerLevel] = useState<number>(initialMeta.defaultTrigger);

  // Fault / interactive parameters
  const [ignFault, setIgnFault] = useState<IgnitionFault>('normal');
  const [chainStretchTeeth, setChainStretchTeeth] = useState<number>(0);
  const [canFault, setCanFault] = useState<CanFault>('normal');
  const [compFault, setCompFault] = useState<CompressionFault>('normal');
  const [pwmDuty, setPwmDuty] = useState<number>(45);
  const [pxFault, setPxFault] = useState<PxFault>('normal');
  const [catFault, setCatFault] = useState<CatFault>('normal');

  useEffect(() => {
    if (presetId === 'timing' && chainStretchTeeth > 0) {
      setSawTimingStretch(true);
    }
    if ((presetId === 'px_pressure' && pxFault !== 'normal') || (presetId === 'compression' && compFault !== 'normal')) {
      setSawPxOrComp(true);
    }
    if (presetId === 'cat_o2' && catFault === 'dead_cat') {
      setSawDeadCat(true);
    }
  }, [presetId, chainStretchTeeth, pxFault, compFault, catFault]);

  useEffect(() => {
    if (sawTimingStretch && sawPxOrComp && !state.completedMissions.includes('scope-timing-lab')) {
      completeMission('scope-timing-lab', 30);
    }
    if (sawDeadCat && !state.completedMissions.includes('scope-cat-lab')) {
      completeMission('scope-cat-lab', 30);
    }
  }, [sawTimingStretch, sawPxOrComp, sawDeadCat, state.completedMissions, completeMission]);

  const [stats, setStats] = useState<{ ch1: SignalStats; ch2: SignalStats }>({
    ch1: { vpp: 0, vmax: 0, vmin: 0, freqHz: 0, periodMs: 0 },
    ch2: { vpp: 0, vmax: 0, vmin: 0, freqHz: 0, periodMs: 0 },
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number>(0);

  const presetMeta = useMemo(
    () => PRESETS.find((p) => p.id === presetId) ?? PRESETS[0],
    [presetId]
  );

  const selectPreset = (next: PresetId) => {
    const meta = PRESETS.find((p) => p.id === next)!;
    setPresetId(next);
    setCh1VDiv(meta.defaultCh1VDiv);
    setCh2VDiv(meta.defaultCh2VDiv);
    setTimeMsDiv(meta.defaultTimeMs);
    setProbe10x(meta.defaultProbe10x);
    setTriggerLevel(meta.defaultTrigger);
    setCoupling('DC');
  };

  /**
   * Возвращает физический период (сек) и мгновенные значения (ch1, ch2) для момента t (сек).
   * В режиме ignition CH1 выражен в вольтах после ёмкостного датчика (1 В = 1 кВ).
   */
  const sampleWaveforms = useCallback(
    (tSec: number): { ch1: number; ch2: number; periodSec: number } => {
      if (presetId === 'ignition') {
        const periodSec = 0.015; // ~15 мс (~8000 об/мин распр / частый повтор на экране)
        const tau = ((tSec % periodSec) + periodSec) % periodSec;
        const ms = tau * 1000;

        // Время накопления (dwell): 1.0..3.5 мс -> в момент 3.5 мс пробой!
        const dwellStart = 1.0;
        const sparkTime = 3.5;

        let burnDuration = 1.5;
        let breakdownPeakKv = 10.0;
        let burnVoltageKv = 1.6;
        let oscAmpKv = 1.4;
        let oscCycles = 4;

        if (ignFault === 'shorted_coil') {
          burnDuration = 0.45;
          breakdownPeakKv = 6.2;
          burnVoltageKv = 1.1;
          oscAmpKv = 0.05; // нет затухающих колебаний!
          oscCycles = 1;
        } else if (ignFault === 'wide_gap') {
          burnDuration = 0.65;
          breakdownPeakKv = 22.0;
          burnVoltageKv = 2.8;
          oscAmpKv = 1.3;
          oscCycles = 4;
        } else if (ignFault === 'insulator_leak') {
          burnDuration = 1.1;
          breakdownPeakKv = 3.0;
          burnVoltageKv = 0.7;
          oscAmpKv = 0.35;
          oscCycles = 2;
        }

        let ch1 = 0;
        if (ms >= dwellStart && ms < sparkTime) {
          ch1 = -0.35 * ((ms - dwellStart) / (sparkTime - dwellStart));
        } else if (ms >= sparkTime && ms < sparkTime + 0.14) {
          const p = (ms - sparkTime) / 0.14;
          ch1 = breakdownPeakKv * Math.sin(p * Math.PI);
        } else if (ms >= sparkTime + 0.14 && ms < sparkTime + 0.14 + burnDuration) {
          const b = (ms - (sparkTime + 0.14)) / burnDuration;
          const hash = ignFault === 'insulator_leak' ? Math.sin(b * 45) * 0.45 : Math.sin(b * 18) * 0.08;
          ch1 = burnVoltageKv * (1 - 0.3 * b) + hash;
        } else if (
          ms >= sparkTime + 0.14 + burnDuration &&
          ms < sparkTime + 0.14 + burnDuration + 1.2
        ) {
          const o = ms - (sparkTime + 0.14 + burnDuration);
          ch1 =
            oscAmpKv *
            Math.exp(-o * 2.4) *
            Math.cos((o / 1.2) * oscCycles * 2 * Math.PI);
        }

        // CH2: управляющий импульс IGT (0..5 В) во время dwell
        const ch2 = ms >= dwellStart && ms < sparkTime ? 5.0 : 0.0;
        return { ch1, ch2, periodSec };
      }

      if (presetId === 'timing') {
        // 60-2 зубчатый венец: период одного оборота = 24 мс (для чёткого вида на 2 мс/дел = 20 мс)
        const periodSec = 0.024;
        const toothPeriod = periodSec / 60;
        const tau = ((tSec % periodSec) + periodSec) % periodSec;
        const toothIndex = tau / toothPeriod;

        // Зубья 58 и 59 отсутствуют (пропуск 2 зубьев)
        let ch1 = 0;
        if (toothIndex >= 58) {
          ch1 = 0.15 * Math.sin((toothIndex - 58) * Math.PI);
        } else {
          const frac = toothIndex - Math.floor(toothIndex);
          // Характерная амплитуда у краёв пропуска чуть выше
          const edgeBoost = toothIndex > 57 || toothIndex < 1 ? 1.25 : 1.0;
          ch1 = 4.2 * edgeBoost * Math.sin(frac * 2 * Math.PI);
        }

        // ДПРВ Холл: фронт спада/нарастания при норме (0 зубьев) ровно на 14-м зубе после пропуска
        // Сдвиг цепи растягивает и смещает сигнал ДПРВ вправо на chainStretchTeeth зубьев
        const shiftedTooth = (toothIndex - chainStretchTeeth + 60) % 60;
        const ch2 = shiftedTooth >= 10 && shiftedTooth < 32 ? 5.0 : 0.0;
        return { ch1, ch2, periodSec };
      }

      if (presetId === 'can') {
        const periodSec = 0.0008; // 0.8 мс цикл кадра
        const tau = ((tSec % periodSec) + periodSec) % periodSec;
        const bitCount = 40;
        const bitPeriod = periodSec / bitCount;
        const bitIdx = Math.floor(tau / bitPeriod);
        const bitFrac = (tau % bitPeriod) / bitPeriod;

        // Псевдо-кадр CAN (0 = доминантный, 1 = рецессивный)
        const pattern = [
          1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0, 1, 1,
          0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1,
        ];
        const bit = pattern[bitIdx % pattern.length];
        const prevBit = pattern[(bitIdx - 1 + pattern.length) % pattern.length];
        const isEdge = bit !== prevBit;

        let domH = 3.5;
        let domL = 1.5;
        let recH = 2.5;
        let recL = 2.5;

        if (canFault === 'short_canl_gnd') {
          domL = 0;
          recL = 0;
          domH = 3.3;
          recH = 2.4;
        } else if (canFault === 'swapped') {
          domH = 1.5;
          domL = 3.5;
        }

        let ring = 0;
        if (canFault === 'no_term' && isEdge && bitFrac < 0.45) {
          ring = (bit === 0 ? 0.65 : -0.65) * Math.exp(-bitFrac * 9) * Math.sin(bitFrac * 36);
        }

        const ch1 = (bit === 0 ? domH : recH) + ring;
        const ch2 = (bit === 0 ? domL : recL) - (canFault === 'short_canl_gnd' ? 0 : ring);
        return { ch1, ch2, periodSec };
      }

      if (presetId === 'compression') {
        // 4 цилиндра за ~160 мс (8 делений по 20 мс/дел) -> 40 мс на такт сжатия
        const periodSec = 0.16;
        const tau = ((tSec % periodSec) + periodSec) % periodSec;
        const cylIdx = Math.floor(tau / 0.04); // 0, 1, 2, 3
        const local = (tau % 0.04) / 0.04;

        // Базовый ток прокрутки 80 А (0.8 В), пики 240 А (2.4 В) или 155 А (1.55 В) на Ц3
        const peakAmps = compFault === 'cyl3_low' && cylIdx === 2 ? 155 : 240;
        const baseAmps = 80;
        const hump = Math.pow(Math.sin(local * Math.PI), 2.4);
        const ripple = 6 * Math.sin(local * 14 * Math.PI);
        const amps = baseAmps + (peakAmps - baseAmps) * hump + ripple;
        const ch1 = amps * 0.01; // токовые клещи 10 мВ/А => 240 А = 2.40 В

        // Синхро-импульс Ц1 вблизи первого пика
        const ch2 = cylIdx === 0 && local > 0.35 && local < 0.55 ? 4.8 : 0.0;
        return { ch1, ch2, periodSec };
      }

      // pwm_lin
      if (presetId === 'pwm_lin') {
        const periodSec = 0.005; // 200 Гц ШИМ (5 мс)
        const tau = ((tSec % periodSec) + periodSec) % periodSec;
        const dutyFrac = pwmDuty / 100;
        const ch1 = tau / periodSec < dutyFrac ? 12.0 : 0.0;

        // LIN 12В <-> 0В: пакет из Sync Break + байтов
        const linBit = Math.floor((tau / periodSec) * 32);
        let ch2 = 12.0;
        if (linBit >= 2 && linBit <= 6) {
          ch2 = 0.0; // Sync Break
        } else if (linBit >= 8 && linBit <= 28) {
          const linPattern = [0, 1, 0, 1, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1];
          ch2 = linPattern[(linBit - 8) % linPattern.length] ? 12.0 : 0.0;
        }
        return { ch1, ch2, periodSec };
      }

      if (presetId === 'px_pressure') {
        // 720° цикл за 80 мс (при 1500 об/мин), окно 100 мс (10 мс/дел)
        const periodSec = 0.08;
        const tau = ((tSec % periodSec) + periodSec) % periodSec;
        const deg = (tau / periodSec) * 720;

        // ВМТ сжатия на 360° (пик ~5.2 В), фаза выпуска 500..720° (при забитом кате растёт полка до 1.8 В)
        const tdcDiff = Math.abs(deg - 360);
        const compPeak = 5.4 * Math.exp(-(tdcDiff * tdcDiff) / (2 * 24 * 24));
        const vacuumDip = deg > 60 && deg < 200 ? -0.45 * Math.sin(((deg - 60) / 140) * Math.PI) : 0;

        const exhStart = pxFault === 'late_exhaust' ? 545 : 500;
        let exhaustBackpressure = 0.1;
        if (deg >= exhStart && deg <= 715) {
          const hump = Math.sin(((deg - exhStart) / (715 - exhStart)) * Math.PI);
          exhaustBackpressure =
            pxFault === 'clogged_cat'
              ? 1.85 * hump
              : pxFault === 'late_exhaust'
                ? 0.45 * hump
                : 0.12 * hump;
        }
        const ch1 = Math.max(-0.6, compPeak + vacuumDip + exhaustBackpressure);
        const ch2 = deg >= 348 && deg <= 362 ? 4.8 : 0.0; // искра до ВМТ
        return { ch1, ch2, periodSec };
      }

      // cat_o2: ДК1 (0.1..0.9 В, ~1.5 Гц) и ДК2
      const periodSec = 0.18;
      const tau = ((tSec % periodSec) + periodSec) % periodSec;
      const phase = (tau / periodSec) * 2 * Math.PI;
      const ch1 = 0.48 + 0.38 * Math.tanh(2.4 * Math.sin(phase));
      const ch2 =
        catFault === 'normal'
          ? 0.67 + 0.025 * Math.sin(phase * 0.5)
          : 0.48 + 0.31 * Math.tanh(2.0 * Math.sin(phase - 0.35));
      return { ch1, ch2, periodSec };
    },
    [presetId, ignFault, chainStretchTeeth, canFault, compFault, pwmDuty, pxFault, catFault]
  );

  // Trigger + DC offset helper
  const computeFrameAndStats = useCallback(
    (timeOffsetSec: number, windowSec: number) => {
      const sampleCount = 600;
      const probeMult = probe10x ? 10 : 1;

      // Сначала снимем один период для вычисления DC среднего (для AC-связи) и триггера
      const firstSample = sampleWaveforms(0);
      const periodSec = firstSample.periodSec;
      const periodSamples = 240;
      let sum1 = 0;
      let sum2 = 0;
      let min1 = Infinity;
      let max1 = -Infinity;
      let min2 = Infinity;
      let max2 = -Infinity;

      const periodVals1: number[] = [];
      for (let i = 0; i < periodSamples; i++) {
        const t = (i / periodSamples) * periodSec;
        const s = sampleWaveforms(t);
        const v1 = s.ch1;
        const v2 = s.ch2;
        periodVals1.push(v1);
        sum1 += v1;
        sum2 += v2;
        if (v1 < min1) min1 = v1;
        if (v1 > max1) max1 = v1;
        if (v2 < min2) min2 = v2;
        if (v2 > max2) max2 = v2;
      }

      const mean1 = sum1 / periodSamples;
      const mean2 = sum2 / periodSamples;
      const effMin1 = coupling === 'AC' ? min1 - mean1 : min1;
      const effMax1 = coupling === 'AC' ? max1 - mean1 : max1;
      const effMin2 = coupling === 'AC' ? min2 - mean2 : min2;
      const effMax2 = coupling === 'AC' ? max2 - mean2 : max2;

      // Ищем точку триггера на CH1 в пределах одного периода
      let trigT: number | null = null;
      for (let i = 1; i < periodSamples; i++) {
        const prev = (coupling === 'AC' ? periodVals1[i - 1] - mean1 : periodVals1[i - 1]);
        const curr = (coupling === 'AC' ? periodVals1[i] - mean1 : periodVals1[i]);
        if (prev < triggerLevel && curr >= triggerLevel) {
          trigT = (i / periodSamples) * periodSec;
          break;
        }
      }

      // Если триггер захвачен — ставим фронт на 2-е деление (20% экрана); иначе free-run
      const startT = trigT !== null ? trigT - windowSec * 0.2 : timeOffsetSec;

      const pts1: number[] = new Array(sampleCount);
      const pts2: number[] = new Array(sampleCount);
      for (let i = 0; i < sampleCount; i++) {
        const t = startT + (i / (sampleCount - 1)) * windowSec;
        const s = sampleWaveforms(t);
        pts1[i] = coupling === 'AC' ? s.ch1 - mean1 : s.ch1;
        pts2[i] = coupling === 'AC' ? s.ch2 - mean2 : s.ch2;
      }

      // Масштаб чтения CH1 с учётом делителя 10:1 (в ignition считаем кВ или В)
      const displayMult1 = presetId === 'ignition' ? (probe10x ? 1 : 0.1) : probeMult;

      return {
        pts1,
        pts2,
        triggered: trigT !== null,
        stats1: {
          vpp: (effMax1 - effMin1) * displayMult1,
          vmax: effMax1 * displayMult1,
          vmin: effMin1 * displayMult1,
          freqHz: 1 / periodSec,
          periodMs: periodSec * 1000,
        },
        stats2: {
          vpp: effMax2 - effMin2,
          vmax: effMax2,
          vmin: effMin2,
          freqHz: 1 / periodSec,
          periodMs: periodSec * 1000,
        },
      };
    },
    [sampleWaveforms, coupling, triggerLevel, probe10x, presetId]
  );

  useEffect(() => {
    let rafId = 0;
    let frameCounter = 0;

    const render = (now: number) => {
      if (!lastFrameTimeRef.current) lastFrameTimeRef.current = now;
      const dt = (now - lastFrameTimeRef.current) / 1000;
      lastFrameTimeRef.current = now;

      if (running) {
        phaseRef.current += dt * 0.04;
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(320, Math.floor(rect.width));
        const height = Math.max(260, Math.floor(rect.height));

        if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
          canvas.width = Math.floor(width * dpr);
          canvas.height = Math.floor(height * dpr);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);

          // CRT / LCD dark phosphor background
          ctx.fillStyle = '#060c14';
          ctx.fillRect(0, 0, width, height);

          // 10x8 Grid
          const cols = 10;
          const rows = 8;
          const cellW = width / cols;
          const cellH = height / rows;

          ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
          ctx.lineWidth = 1;
          for (let c = 1; c < cols; c++) {
            const x = c * cellW;
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, height);
            ctx.stroke();
          }
          for (let r = 1; r < rows; r++) {
            const y = r * cellH;
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(width, y);
            ctx.stroke();
          }

          // Center axes
          const centerX = width / 2;
          const centerY = height / 2;
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          ctx.beginPath();
          ctx.moveTo(0, centerY);
          ctx.lineTo(width, centerY);
          ctx.moveTo(centerX, 0);
          ctx.lineTo(centerX, height);
          ctx.stroke();

          // Sub-ticks on center axes
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
          for (let i = 0; i <= 50; i++) {
            const x = (i / 50) * width;
            ctx.beginPath();
            ctx.moveTo(x, centerY - 3);
            ctx.lineTo(x, centerY + 3);
            ctx.stroke();
          }
          for (let i = 0; i <= 40; i++) {
            const y = (i / 40) * height;
            ctx.beginPath();
            ctx.moveTo(centerX - 3, y);
            ctx.lineTo(centerX + 3, y);
            ctx.stroke();
          }

          const windowSec = (timeMsDiv * 10) / 1000;
          const frame = computeFrameAndStats(phaseRef.current, windowSec);

          // Вторичка зажигания с делителем 10:1 сжимается по вертикали в 10x, чтобы поместиться на экран
          const ch1EffectiveVDiv =
            presetId === 'ignition'
              ? ch1VDiv * (probe10x ? 1.5 : 0.15)
              : ch1VDiv * (probe10x ? 10 : 1);

          // CH1 Zero reference at row 5 (1 div below center) for DC clarity, or centerY for AC
          const zeroY1 = coupling === 'AC' ? centerY : height * 0.65;
          const zeroY2 = coupling === 'AC' ? centerY : height * 0.78;

          // Trigger level dashed line
          const trigY = zeroY1 - (triggerLevel / ch1EffectiveVDiv) * cellH;
          if (trigY >= 0 && trigY <= height) {
            ctx.save();
            ctx.setLineDash([6, 5]);
            ctx.strokeStyle = frame.triggered ? 'rgba(250, 204, 21, 0.75)' : 'rgba(244, 63, 94, 0.75)';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(0, trigY);
            ctx.lineTo(width, trigY);
            ctx.stroke();
            ctx.restore();

            ctx.fillStyle = frame.triggered ? '#facc15' : '#fb7185';
            ctx.font = 'bold 11px ui-monospace, monospace';
            ctx.fillText(
              `TRIG ${triggerLevel.toFixed(1)} ${frame.triggered ? 'LOCKED' : 'FREE'}`,
              8,
              Math.max(14, trigY - 5)
            );
          }

          // Draw CH1 (#facc15) underneath so CH2 stays visible when traces overlap
          if (ch1Enabled) {
            ctx.save();
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 2.0;
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = 5;
            ctx.beginPath();
            for (let i = 0; i < frame.pts1.length; i++) {
              const x = (i / (frame.pts1.length - 1)) * width;
              const y = Math.max(
                2,
                Math.min(height - 2, zeroY1 - (frame.pts1[i] / ch1EffectiveVDiv) * cellH)
              );
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
            ctx.restore();
          }

          // Draw CH2 (#38bdf8) on top for crisp visibility
          if (ch2Enabled) {
            ctx.save();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 2.4;
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 7;
            ctx.beginPath();
            for (let i = 0; i < frame.pts2.length; i++) {
              const x = (i / (frame.pts2.length - 1)) * width;
              const y = Math.max(2, Math.min(height - 2, zeroY2 - (frame.pts2[i] / ch2VDiv) * cellH));
              if (i === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
            ctx.restore();
          }

          // Top-right HUD
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.fillRect(width - 178, 8, 170, 44);
          ctx.fillStyle = '#e2e8f0';
          ctx.font = 'bold 11px ui-monospace, monospace';
          ctx.fillText(`${timeMsDiv} мс/дел · ${coupling}`, width - 168, 25);
          ctx.fillStyle = running ? '#34d399' : '#f87171';
          ctx.fillText(running ? '● RUN (60 fps)' : '❚❚ HOLD (Стоп-кадр)', width - 168, 43);

          ctx.restore();

          frameCounter++;
          if (frameCounter % 6 === 0 || !running) {
            setStats({ ch1: frame.stats1, ch2: frame.stats2 });
          }
        }
      }

      if (running) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [
    running,
    ch1Enabled,
    ch2Enabled,
    ch1VDiv,
    ch2VDiv,
    timeMsDiv,
    coupling,
    probe10x,
    triggerLevel,
    presetId,
    computeFrameAndStats,
  ]);

  const diagnosticTip = useMemo(() => {
    if (presetId === 'ignition') {
      if (ignFault === 'normal') {
        return 'Норма COP: пик пробоя ~10 кВ, стабильная полка горения ~1.5 мс, затем 4 плавных затухающих колебания исправной катушки.';
      }
      if (ignFault === 'shorted_coil') {
        return 'Межвитковое КЗ катушки: энергия не запасается — затухающие колебания после полки исчезли, время горения сжалось до 0.45 мс!';
      }
      if (ignFault === 'wide_gap') {
        return 'Увеличенный зазор свечи (2.0 мм): для пробоя требуется 22 кВ (включите Делитель 10:1!), полка горения короткая и высоко поднята.';
      }
      return 'Пробой изолятора свечи / наконечника: искра уходит по поверхности при низком пике 3 кВ, на полке видны хаотичные срывы.';
    }
    if (presetId === 'timing') {
      return chainStretchTeeth === 0
        ? 'Эталон синхронизации: пропуск 2 зубьев ДПКВ (CH1) стабилен, фронт ДПРВ (CH2) находится в заводском окне. Потяните ползунок растяжения цепи!'
        : `Растяжение цепи на ${chainStretchTeeth.toFixed(2)} зуба: импульс ДПРВ (CH2) уехал вправо относительно пропуска 60-2 на ДПКВ (CH1) — возможна ошибка P0016.`;
    }
    if (presetId === 'can') {
      if (canFault === 'normal') {
        return 'Норма CAN: идеальная зеркальная симметрия относительно 2.5 В — CAN-H прыгает к 3.5 В, CAN-L одновременно опускается к 1.5 В.';
      }
      if (canFault === 'no_term') {
        return 'Обрыв одного терминатора 120 Ом: на каждом фронте видны «иголки» звона и перерегулирования (отражение сигнала от конца линии).';
      }
      if (canFault === 'short_canl_gnd') {
        return 'КЗ CAN-L на массу: голубой луч лежит на 0 В, шина переходит в однопроводный аварийный режим или полностью теряет связь.';
      }
      return 'Переполюсовка CAN-H и CAN-L: каналы поменялись местами (CH1 уходит вниз к 1.5 В, CH2 — вверх к 3.5 В), блоки не распознают фреймы.';
    }
    if (presetId === 'compression') {
      return compFault === 'normal'
        ? 'Относительная компрессия в норме: 4 ровных токовых горба по ~240 А, синхронизация CH2 привязана к цилиндру №1.'
        : 'Провал компрессии в цилиндре №3: после синхроимпульса Ц1 (CH2) третий горб тока просел до 155 А — в этом цилиндре потеря герметичности!';
    }
    if (presetId === 'pwm_lin') {
      return `ШИМ ${pwmDuty}% на CH1 управляет актуатором (среднее напряжение ~${((12 * pwmDuty) / 100).toFixed(1)} В), а по CH2 (LIN) идут однопроводные пакеты 12В↔0В.`;
    }
    if (presetId === 'px_pressure') {
      if (pxFault === 'normal') {
        return 'Норма Px: высокий пик сжатия на ВМТ 360° (совпадает с искрой CH2), разрежение на впуске и почти нулевое противодавление на такте выпуска.';
      }
      if (pxFault === 'clogged_cat') {
        return 'Забитый катализатор: на такте выпуска (500–715°) давление не уходит в ноль, а взлетает горбом до 1.8 В — выхлопным газам некуда выходить!';
      }
      return 'Сбит выпускной распредвал (поздний выпуск): фаза выпуска открывается с запозданием на 545° вместо 500°, мотор тупит на верхах.';
    }
    return catFault === 'normal'
      ? 'Живой катализатор: ДК1 (CH1) активно переключается 0.1–0.9 В, а ДК2 (CH2) держит ровную линию ~0.67 В — весь лишний кислород накоплен катализатором.'
      : 'Мёртвый катализатор (P0420): кислородная ёмкость исчерпана, и ДК2 (CH2) начинает синхронно повторять синусоиду ДК1!';
  }, [presetId, ignFault, chainStretchTeeth, canFault, compFault, pwmDuty, pxFault, catFault]);

  const ch1Unit = presetId === 'ignition' ? 'кВ' : presetId === 'compression' ? 'В (×100 А)' : 'В';
  const ignitionClippingWarning = presetId === 'ignition' && !probe10x && ignFault === 'wide_gap';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5">
            <Activity className="w-6 h-6 text-amber-500" />
            Живой 2-канальный веб-осциллограф
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Анализ зажигания, синхронизации ГРМ, шины CAN, компрессии по току и ШИМ/LIN в реальном времени.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm shadow-sm transition-colors cursor-pointer ${
            running
              ? 'bg-rose-500 hover:bg-rose-600 text-white'
              : 'bg-emerald-500 hover:bg-emerald-600 text-white'
          }`}
        >
          {running ? (
            <>
              <Pause className="w-4 h-4" />
              HOLD (Стоп-кадр)
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              RUN (Запуск)
            </>
          )}
        </button>
      </div>

      {/* 5 Presets selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {PRESETS.map((p) => {
          const active = p.id === presetId;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => selectPreset(p.id)}
              className={`text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                active
                  ? 'bg-amber-500/15 border-amber-500 text-amber-600 dark:text-amber-400 shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="font-bold text-xs">{p.title}</div>
              <div className="text-[12px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                {p.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Scope screen + Controls */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left 2 cols: Canvas + Measurements + Tip */}
        <div className="xl:col-span-2 space-y-4">
          <div className="bg-slate-950 border-2 border-slate-800 rounded-2xl p-3 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-2 text-xs">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-bold text-yellow-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-yellow-400" />
                  CH1: {presetMeta.ch1Label}
                </span>
                <span className="inline-flex items-center gap-1.5 font-bold text-sky-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
                  CH2: {presetMeta.ch2Label}
                </span>
              </div>
              {probe10x && (
                <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono font-bold">
                  ДЕЛИТЕЛЬ 10:1 АКТИВЕН
                </span>
              )}
            </div>

            <canvas
              ref={canvasRef}
              className="w-full h-[340px] sm:h-[380px] rounded-xl block"
            />
          </div>

          {ignitionClippingWarning && (
            <div className="flex items-center gap-2.5 p-3.5 rounded-xl bg-amber-500/15 border border-amber-500/40 text-xs text-amber-700 dark:text-amber-300">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                <strong>Внимание:</strong> высокий пик пробоя (22 кВ) выходит за верхнюю границу
                экрана! Включите галочку <strong>«Делитель 10:1»</strong>.
              </span>
            </div>
          )}

          {/* Live measurements bar */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="text-xs font-extrabold text-yellow-500 mb-2 flex items-center justify-between">
                <span>ИЗМЕРЕНИЯ CH1</span>
                <span className="font-mono">{ch1VDiv} В/дел</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center font-mono">
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/70">
                  <div className="text-[11px] text-slate-500">Vpp</div>
                  <div className="text-xs font-bold">
                    {stats.ch1.vpp.toFixed(2)} {ch1Unit}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/70">
                  <div className="text-[11px] text-slate-500">Vmax</div>
                  <div className="text-xs font-bold">
                    {stats.ch1.vmax.toFixed(2)} {ch1Unit}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/70">
                  <div className="text-[11px] text-slate-500">Vmin</div>
                  <div className="text-xs font-bold">
                    {stats.ch1.vmin.toFixed(2)} {ch1Unit}
                  </div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/70">
                  <div className="text-[11px] text-slate-500">
                    {presetId === 'compression' ? 'Пик тока' : 'Частота / T'}
                  </div>
                  <div className="text-xs font-bold">
                    {presetId === 'compression'
                      ? `${Math.round(stats.ch1.vmax * 100)} А`
                      : `${stats.ch1.freqHz >= 1000 ? `${(stats.ch1.freqHz / 1000).toFixed(2)} кГц` : `${stats.ch1.freqHz.toFixed(1)} Гц`}`}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="text-xs font-extrabold text-sky-500 mb-2 flex items-center justify-between">
                <span>ИЗМЕРЕНИЯ CH2</span>
                <span className="font-mono">{ch2VDiv} В/дел</span>
              </div>
              <div className="grid grid-cols-4 gap-2 text-center font-mono">
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/70">
                  <div className="text-[11px] text-slate-500">Vpp</div>
                  <div className="text-xs font-bold">{stats.ch2.vpp.toFixed(2)} В</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/70">
                  <div className="text-[11px] text-slate-500">Vmax</div>
                  <div className="text-xs font-bold">{stats.ch2.vmax.toFixed(2)} В</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/70">
                  <div className="text-[11px] text-slate-500">Vmin</div>
                  <div className="text-xs font-bold">{stats.ch2.vmin.toFixed(2)} В</div>
                </div>
                <div className="p-2 rounded-lg bg-slate-50 dark:bg-slate-950/70">
                  <div className="text-[11px] text-slate-500">Период</div>
                  <div className="text-xs font-bold">{stats.ch2.periodMs.toFixed(2)} мс</div>
                </div>
              </div>
            </div>
          </div>

          {/* Diagnostic hint */}
          <div className="bg-white dark:bg-slate-900 border border-sky-500/30 rounded-2xl p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-sky-500 shrink-0 mt-0.5" />
            <div className="text-sm leading-relaxed">
              <span className="font-bold text-sky-500 block mb-0.5">
                На что смотреть на осциллограмме:
              </span>
              {diagnosticTip}
            </div>
          </div>
        </div>

        {/* Right col: Knobs & "Break the component" */}
        <div className="space-y-4">
          {/* Break component / Interactive preset controls */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2 font-extrabold text-sm text-rose-500">
              <Zap className="w-4 h-4" />
              Сломай узел / Параметры стенда
            </div>

            {presetId === 'ignition' && (
              <div className="space-y-1.5">
                {(
                  [
                    { id: 'normal', label: 'Норма (пробой 10 кВ, полка 1.5 мс, 4 колебания)' },
                    { id: 'shorted_coil', label: 'Межвитковое КЗ катушки (нет колебаний)' },
                    { id: 'wide_gap', label: 'Увеличенный зазор свечи 2.0 мм (пик 22 кВ)' },
                    { id: 'insulator_leak', label: 'Пробой изолятора свечи (низкий пик 3 кВ)' },
                  ] as { id: IgnitionFault; label: string }[]
                ).map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer ${
                      ignFault === item.id
                        ? 'bg-amber-500/10 border-amber-500 font-bold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="ign-fault"
                      checked={ignFault === item.id}
                      onChange={() => setIgnFault(item.id)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            )}

            {presetId === 'timing' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Растяжение цепи ГРМ</span>
                  <span className="text-amber-500 font-mono">{chainStretchTeeth.toFixed(2)} зуба</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={0.25}
                  value={chainStretchTeeth}
                  onChange={(e) => setChainStretchTeeth(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
                <div className="flex justify-between text-[12px] text-slate-500">
                  <span>0 (Норма)</span>
                  <span>1.5 зуба</span>
                  <span>3 зуба (Перескок)</span>
                </div>
              </div>
            )}

            {presetId === 'can' && (
              <div className="space-y-1.5">
                {(
                  [
                    { id: 'normal', label: 'Норма (2.5 В ↔ 3.5 / 1.5 В)' },
                    { id: 'no_term', label: 'Обрыв одного терминатора (звон фронтов)' },
                    { id: 'short_canl_gnd', label: 'КЗ CAN-L на массу (0 В)' },
                    { id: 'swapped', label: 'Переполюсовка CAN-H и CAN-L' },
                  ] as { id: CanFault; label: string }[]
                ).map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer ${
                      canFault === item.id
                        ? 'bg-amber-500/10 border-amber-500 font-bold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="can-fault"
                      checked={canFault === item.id}
                      onChange={() => setCanFault(item.id)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            )}

            {presetId === 'compression' && (
              <div className="space-y-1.5">
                {(
                  [
                    { id: 'normal', label: 'Норма (ровные 4 пика 240 А)' },
                    { id: 'cyl3_low', label: 'Провал компрессии в цилиндре 3 (пик 155 А)' },
                  ] as { id: CompressionFault; label: string }[]
                ).map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer ${
                      compFault === item.id
                        ? 'bg-amber-500/10 border-amber-500 font-bold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="comp-fault"
                      checked={compFault === item.id}
                      onChange={() => setCompFault(item.id)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            )}

            {presetId === 'pwm_lin' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Скважность ШИМ (CH1)</span>
                  <span className="text-amber-500 font-mono">{pwmDuty}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={90}
                  step={5}
                  value={pwmDuty}
                  onChange={(e) => setPwmDuty(Number(e.target.value))}
                  className="w-full accent-amber-500"
                />
                <div className="flex justify-between text-[12px] text-slate-500">
                  <span>10%</span>
                  <span>50%</span>
                  <span>90%</span>
                </div>
              </div>
            )}

            {presetId === 'px_pressure' && (
              <div className="space-y-1.5">
                {(
                  [
                    { id: 'normal', label: 'Норма (чистый выпуск, фазы на месте)' },
                    { id: 'clogged_cat', label: 'Забитый катализатор (противодавление выпуска)' },
                    { id: 'late_exhaust', label: 'Поздний выпускной распредвал (+45°)' },
                  ] as { id: PxFault; label: string }[]
                ).map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer ${
                      pxFault === item.id
                        ? 'bg-amber-500/10 border-amber-500 font-bold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="px-fault"
                      checked={pxFault === item.id}
                      onChange={() => setPxFault(item.id)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            )}

            {presetId === 'cat_o2' && (
              <div className="space-y-1.5">
                {(
                  [
                    { id: 'normal', label: 'Живой катализатор (ДК2 ровная ~0.67 В)' },
                    { id: 'dead_cat', label: 'Мёртвый катализатор P0420 (ДК2 = ДК1)' },
                  ] as { id: CatFault; label: string }[]
                ).map((item) => (
                  <label
                    key={item.id}
                    className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer ${
                      catFault === item.id
                        ? 'bg-amber-500/10 border-amber-500 font-bold'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <input
                      type="radio"
                      name="cat-fault"
                      checked={catFault === item.id}
                      onChange={() => setCatFault(item.id)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Oscilloscope panel knobs */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-4">
            <div className="flex items-center gap-2 font-extrabold text-sm">
              <Sliders className="w-4 h-4 text-sky-500" />
              Панель управления осциллографом
            </div>

            {/* Channels enable & Volts/Div */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <label className="flex items-center gap-2 text-xs font-bold text-yellow-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ch1Enabled}
                    onChange={(e) => setCh1Enabled(e.target.checked)}
                    className="accent-yellow-400"
                  />
                  CH1 Вкл
                </label>
                <div className="text-[12px] text-slate-500">CH1 В/дел</div>
                <select
                  value={ch1VDiv}
                  onChange={(e) => setCh1VDiv(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold"
                >
                  {VOLTS_PER_DIV_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {v} В/дел
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-2">
                <label className="flex items-center gap-2 text-xs font-bold text-sky-500 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ch2Enabled}
                    onChange={(e) => setCh2Enabled(e.target.checked)}
                    className="accent-sky-400"
                  />
                  CH2 Вкл
                </label>
                <div className="text-[12px] text-slate-500">CH2 В/дел</div>
                <select
                  value={ch2VDiv}
                  onChange={(e) => setCh2VDiv(Number(e.target.value))}
                  className="w-full px-2 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-mono font-bold"
                >
                  {VOLTS_PER_DIV_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {v} В/дел
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Timebase */}
            <div className="space-y-1.5">
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Развёртка времени (мс/дел)
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {TIME_PER_DIV_MS_OPTIONS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTimeMsDiv(t)}
                    className={`py-1.5 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer ${
                      timeMsDiv === t
                        ? 'bg-sky-500 text-white border-sky-500'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-sky-400'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* Coupling + 10:1 divider */}
            <div className="flex items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-slate-500 mr-1">Связь:</span>
                {(['DC', 'AC'] as CouplingMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setCoupling(mode)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border cursor-pointer ${
                      coupling === mode
                        ? 'bg-amber-500 text-slate-950 border-amber-500'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={probe10x}
                  onChange={(e) => setProbe10x(e.target.checked)}
                  className="accent-amber-500"
                />
                Делитель 10:1
              </label>
            </div>

            {/* Trigger level slider */}
            <div className="space-y-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Уровень триггера (CH1)</span>
                <span className="font-mono text-amber-500">{triggerLevel.toFixed(1)} В</span>
              </div>
              <input
                type="range"
                min={-5}
                max={15}
                step={0.1}
                value={triggerLevel}
                onChange={(e) => setTriggerLevel(Number(e.target.value))}
                className="w-full accent-amber-500"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
