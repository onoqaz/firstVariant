import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BatteryCharging,
  CheckCircle2,
  Cpu,
  Gauge,
  HelpCircle,
  PlugZap,
  RotateCcw,
  Search,
  Timer,
  Unplug,
  Zap,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';

type HuntTab = 'leak' | 'can';
type FuseType = 'Mini' | 'ATO' | 'Maxi';
type FuseRating = 5 | 7.5 | 10 | 15 | 20 | 25 | 30;
type ProbeMode = 'mv' | 'pull';

interface FuseDefinition {
  slot: string;
  circuit: string;
  type: FuseType;
  rating: FuseRating;
  /** Сопротивление плавкой вставки в мОм */
  resistanceMOhm: number;
  /** Спящий фоновый ток исправной цепи в мА (0..8 мА) */
  baseCurrentMa: number;
}

interface LeakScenario {
  id: string;
  title: string;
  car: string;
  complaint: string;
  normalSleepMa: number;
  culpritSlot: string;
  culpritLeakMa: number;
  explanation: string;
  fuses: FuseDefinition[];
}

const FUSE_COLOR_META: Record<
  FuseRating,
  { label: string; bg: string; border: string; text: string; hex: string }
> = {
  5: {
    label: '5А',
    bg: 'bg-amber-500/20',
    border: 'border-amber-500',
    text: 'text-amber-700 dark:text-amber-300',
    hex: '#f59e0b',
  },
  7.5: {
    label: '7.5А',
    bg: 'bg-amber-900/25',
    border: 'border-amber-700',
    text: 'text-amber-800 dark:text-amber-300',
    hex: '#92400e',
  },
  10: {
    label: '10А',
    bg: 'bg-rose-500/20',
    border: 'border-rose-500',
    text: 'text-rose-700 dark:text-rose-300',
    hex: '#ef4444',
  },
  15: {
    label: '15А',
    bg: 'bg-sky-500/20',
    border: 'border-sky-500',
    text: 'text-sky-700 dark:text-sky-300',
    hex: '#0ea5e9',
  },
  20: {
    label: '20А',
    bg: 'bg-yellow-400/25',
    border: 'border-yellow-500',
    text: 'text-yellow-800 dark:text-yellow-300',
    hex: '#eab308',
  },
  25: {
    label: '25А',
    bg: 'bg-slate-200/70 dark:bg-slate-600/30',
    border: 'border-slate-400',
    text: 'text-slate-700 dark:text-slate-200',
    hex: '#cbd5e1',
  },
  30: {
    label: '30А',
    bg: 'bg-emerald-500/20',
    border: 'border-emerald-500',
    text: 'text-emerald-700 dark:text-emerald-300',
    hex: '#10b981',
  },
};

const FUSE_RESISTANCE_TABLE: Record<FuseType, Record<FuseRating, number>> = {
  Mini: { 5: 18.5, 7.5: 11.5, 10: 8.0, 15: 4.9, 20: 3.4, 25: 2.6, 30: 2.0 },
  ATO: { 5: 17.5, 7.5: 11.0, 10: 8.1, 15: 4.8, 20: 3.6, 25: 2.7, 30: 2.1 },
  Maxi: { 5: 16.0, 7.5: 10.2, 10: 7.5, 15: 4.5, 20: 3.1, 25: 2.3, 30: 1.8 },
};

const BASE_FUSES: Omit<FuseDefinition, 'resistanceMOhm'>[] = [
  { slot: 'F1', circuit: 'Магнитола / ГУ', type: 'ATO', rating: 15, baseCurrentMa: 4 },
  { slot: 'F2', circuit: 'BCM (блок кузова)', type: 'Mini', rating: 10, baseCurrentMa: 8 },
  { slot: 'F3', circuit: 'Климат-контроль', type: 'Mini', rating: 7.5, baseCurrentMa: 2 },
  { slot: 'F4', circuit: 'Освещение салона', type: 'Mini', rating: 10, baseCurrentMa: 0 },
  { slot: 'F5', circuit: 'Модуль двери водителя', type: 'ATO', rating: 20, baseCurrentMa: 3 },
  { slot: 'F6', circuit: 'Приборная панель', type: 'Mini', rating: 5, baseCurrentMa: 4 },
  { slot: 'F7', circuit: 'Усилитель звука', type: 'Maxi', rating: 30, baseCurrentMa: 0 },
  { slot: 'F8', circuit: 'Сигнализация (нештат.)', type: 'Mini', rating: 5, baseCurrentMa: 5 },
  { slot: 'F9', circuit: 'ЭБУ двигателя (пост. +)', type: 'ATO', rating: 15, baseCurrentMa: 3 },
  { slot: 'F10', circuit: 'Топливный насос', type: 'ATO', rating: 20, baseCurrentMa: 0 },
  { slot: 'F11', circuit: 'Подогрев сидений', type: 'Maxi', rating: 25, baseCurrentMa: 0 },
  { slot: 'F12', circuit: 'Люк / зеркала', type: 'ATO', rating: 10, baseCurrentMa: 0 },
];

function buildFuses(): FuseDefinition[] {
  return BASE_FUSES.map((f) => ({
    ...f,
    resistanceMOhm: FUSE_RESISTANCE_TABLE[f.type][f.rating],
  }));
}

const LEAK_SCENARIOS: LeakScenario[] = [
  {
    id: 'leak-1',
    title: 'Сценарий 1: Кроссовер сажает АКБ за 3 дня',
    car: 'Kia Sportage, 2018',
    complaint: 'После постановки на охрану ток покоя держится на уровне ~380 мА вместо нормы < 30 мА.',
    normalSleepMa: 30,
    culpritSlot: 'F2',
    culpritLeakMa: 351,
    explanation:
      'BCM не засыпает из-за неисправного концевика капота и держит шину комфорта активной (~359 мА по F2, падение ~2.9 мВ на Mini 10А). Замер в мВ выявил цепь без пробуждения блоков!',
    fuses: buildFuses(),
  },
  {
    id: 'leak-2',
    title: 'Сценарий 2: Разряд в ноль за одну ночь',
    car: 'Volkswagen Tiguan, 2016',
    complaint: 'Ток покоя на клемме АКБ равен ~845 мА. Клиент недавно установил нештатную камеру и звук.',
    normalSleepMa: 30,
    culpritSlot: 'F7',
    culpritLeakMa: 816,
    explanation:
      'Усилитель звука на Maxi 30А остался под постоянным питанием из-за залипшего провода Remote. Даже при маленьком сопротивлении 1.8 мОм ток 816 мА дал чёткие ~1.5 мВ на корпусе Maxi 30А.',
    fuses: buildFuses(),
  },
  {
    id: 'leak-3',
    title: 'Сценарий 3: Скрытая утечка после мойки',
    car: 'Toyota Camry, 2019',
    complaint: 'Утром машина не заводится, амперметр показывает ~215 мА в спящем режиме.',
    normalSleepMa: 30,
    culpritSlot: 'F5',
    culpritLeakMa: 186,
    explanation:
      'В гофре водительской двери перетёрлась изоляция и попала влага — модуль двери (ATO 20А) постоянно потребляет ~189 мА (~0.7 мВ на пределе 200 mV).',
    fuses: buildFuses(),
  },
  {
    id: 'leak-4',
    title: 'Сценарий 4: «Мелочь», которая убивает за неделю',
    car: 'Hyundai Solaris, 2020',
    complaint: 'АКБ умирает через 5–6 дней простоя. Ток покоя ~155 мА.',
    normalSleepMa: 30,
    culpritSlot: 'F8',
    culpritLeakMa: 126,
    explanation:
      'Нештатная сигнализация с GSM-модулем (Mini 5А) непрерывно пытается найти сеть. Благодаря тонкой вставке 5А (18.5 мОм) даже 131 мА дают очень заметные ~2.4 мВ!',
    fuses: buildFuses(),
  },
];

// ==================== CAN HUNT DATA ====================

type CanFaultKind = 'short-gnd' | 'short-h-l' | 'open-terminator';

interface CanNode {
  id: string;
  name: string;
  fullName: string;
  branch: 'A' | 'B';
  hasTerminator: boolean;
}

interface CanLevel {
  id: string;
  title: string;
  subtitle: string;
  faultKind: CanFaultKind;
  faultyNodeId: string;
  hint: string;
  explanation: string;
}

const CAN_NODES: CanNode[] = [
  { id: 'ecu', name: 'ECU', fullName: 'ЭБУ двигателя (Терминатор 120 Ом)', branch: 'A', hasTerminator: true },
  { id: 'abs', name: 'ABS', fullName: 'Блок ABS / ESP', branch: 'A', hasTerminator: false },
  { id: 'tcu', name: 'TCU', fullName: 'Блок АКПП', branch: 'A', hasTerminator: false },
  { id: 'bcm', name: 'BCM', fullName: 'Блок кузовной электроники', branch: 'A', hasTerminator: false },
  { id: 'ipc', name: 'Приборка', fullName: 'Щиток приборов (Терминатор 120 Ом)', branch: 'B', hasTerminator: true },
  { id: 'eps', name: 'ЭУР', fullName: 'Электроусилитель руля', branch: 'B', hasTerminator: false },
  { id: 'hvac', name: 'Климат', fullName: 'Блок климат-контроля', branch: 'B', hasTerminator: false },
  { id: 'srs', name: 'SRS', fullName: 'Блок подушек безопасности', branch: 'B', hasTerminator: false },
];

const CAN_LEVELS: CanLevel[] = [
  {
    id: 'can-1',
    title: 'Уровень 1: КЗ на массу',
    subtitle: 'Шина CAN лежит, сканер не видит ни один блок. Найдено 0.5 Ом с CAN-H на кузов.',
    faultKind: 'short-gnd',
    faultyNodeId: 'tcu',
    hint: 'Отключите одну ветку в Joint Connector, чтобы за 1 шаг отсечь половину блоков. Если КЗ на массу исчезло — проблема в отключённой ветке!',
    explanation:
      'В блок АКПП (TCU) попало масло через разъём, и трансивер замкнул CAN-H на массу. При отключении ветки А шина сразу ожила, а поочерёдное отключение ECU/ABS/TCU/BCM точно указало на TCU.',
  },
  {
    id: 'can-2',
    title: 'Уровень 2: КЗ CAN-H на CAN-L',
    subtitle: 'Двигатель не запускается, на шине тишина, сопротивление между линиями почти 0 Ом.',
    faultKind: 'short-h-l',
    faultyNodeId: 'hvac',
    hint: 'Посмотрите на сопротивление CAN-H ↔ CAN-L (0.6 Ом вместо 60 Ом) и напряжения (слиплись в ~2.5 В). Делите шину пополам через Joint Connector!',
    explanation:
      'В блоке климат-контроля (ветка B) перетёрся жгут за консолью и замкнул витую пару CAN-H на CAN-L. Отключение ветки B вернуло 60 Ом на шине (точнее 120 Ом от оставшегося терминатора ECU, нормальные 2.6/2.4 В).',
  },
  {
    id: 'can-3',
    title: 'Уровень 3: Обрыв ветки с терминатором',
    subtitle: 'Плавающие ошибки связи U0100/U0155. На OBD-II вместо 60 Ом прибор показывает 120 Ом!',
    faultKind: 'open-terminator',
    faultyNodeId: 'ipc',
    hint: 'На шине два терминатора по 120 Ом: ECU (ветка A) и Приборка (ветка B). Отключите ветку A: если на OBD-II стало OL (∞), значит в ветке B потерян терминатор!',
    explanation:
      'Окислился пин CAN в разъёме Приборки (ветка B), где стоит второй терминатор 120 Ом. Когда отключали ветку A, OBD-II видел бесконечность (OL), хотя должен был видеть 120 Ом от Приборки.',
  },
];

interface CanMetrics {
  resistanceHL: string;
  resistanceHGnd: string;
  voltageH: string;
  voltageL: string;
  busStatus: 'healthy' | 'single-term' | 'short-gnd' | 'short-hl' | 'open';
  statusText: string;
}

function computeCanMetrics(
  level: CanLevel,
  branchConnected: { A: boolean; B: boolean },
  disconnectedNodes: string[]
): CanMetrics {
  const isNodeActive = (node: CanNode) =>
    branchConnected[node.branch] && !disconnectedNodes.includes(node.id);

  const faultyNode = CAN_NODES.find((n) => n.id === level.faultyNodeId)!;
  const faultPresentOnBus = isNodeActive(faultyNode);

  // Сколько исправных терминаторов 120 Ом сейчас видно с OBD-II
  const activeTerminators = CAN_NODES.filter((n) => {
    if (!n.hasTerminator) return false;
    if (!isNodeActive(n)) return false;
    if (level.faultKind === 'open-terminator' && n.id === level.faultyNodeId) {
      return false;
    }
    return true;
  }).length;

  if (faultPresentOnBus && level.faultKind === 'short-gnd') {
    return {
      resistanceHL: '48.2 Ом',
      resistanceHGnd: '0.4 Ом',
      voltageH: '0.02 В',
      voltageL: '0.05 В',
      busStatus: 'short-gnd',
      statusText: 'Авария: жёсткое КЗ линии CAN на массу!',
    };
  }

  if (faultPresentOnBus && level.faultKind === 'short-h-l') {
    return {
      resistanceHL: '0.6 Ом',
      resistanceHGnd: '18.4 кОм',
      voltageH: '2.50 В',
      voltageL: '2.50 В',
      busStatus: 'short-hl',
      statusText: 'Авария: CAN-H и CAN-L замкнуты между собой!',
    };
  }

  if (activeTerminators === 2) {
    return {
      resistanceHL: '60.0 Ом',
      resistanceHGnd: '> 20 кОм',
      voltageH: '2.65 В',
      voltageL: '2.35 В',
      busStatus: 'healthy',
      statusText: 'Норма: 60 Ом (два терминатора в параллель), обмен идёт!',
    };
  }

  if (activeTerminators === 1) {
    return {
      resistanceHL: '120.0 Ом',
      resistanceHGnd: '> 20 кОм',
      voltageH: '2.62 В',
      voltageL: '2.38 В',
      busStatus: 'single-term',
      statusText: 'Виден только 1 терминатор (120 Ом). Второй отключён или в обрыве!',
    };
  }

  return {
    resistanceHL: 'OL (∞)',
    resistanceHGnd: '> 20 кОм',
    voltageH: '0.00 В',
    voltageL: '0.00 В',
    busStatus: 'open',
    statusText: 'Нет ни одного терминатора на линии (OL) — обе ветки без 120 Ом!',
  };
}

export const HuntGamesPage: React.FC = () => {
  const { state, completeMission } = useProgress();
  const [activeTab, setActiveTab] = useState<HuntTab>('leak');

  // ==================== STATE: LEAK HUNT ====================
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const scenario = LEAK_SCENARIOS[scenarioIdx];
  const [probeMode, setProbeMode] = useState<ProbeMode>('mv');
  const [measuredMv, setMeasuredMv] = useState<Record<string, number>>({});
  const [pulledSlots, setPulledSlots] = useState<string[]>([]);
  const [awakeMode, setAwakeMode] = useState(false);
  const [penaltyMinutes, setPenaltyMinutes] = useState(0);
  const [lastProbedSlot, setLastProbedSlot] = useState<string | null>(null);
  const [selectedAccuseSlot, setSelectedAccuseSlot] = useState<string>('');
  const [leakFeedback, setLeakFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const totalIdleMa = useMemo(() => {
    if (awakeMode) return 2420;
    return scenario.fuses.reduce((acc, f) => {
      if (pulledSlots.includes(f.slot)) return acc;
      const isCulprit = f.slot === scenario.culpritSlot;
      return acc + f.baseCurrentMa + (isCulprit ? scenario.culpritLeakMa : 0);
    }, 0);
  }, [awakeMode, pulledSlots, scenario]);

  const resetLeakScenario = (nextIdx = scenarioIdx) => {
    setScenarioIdx(nextIdx);
    setMeasuredMv({});
    setPulledSlots([]);
    setAwakeMode(false);
    setPenaltyMinutes(0);
    setLastProbedSlot(null);
    setSelectedAccuseSlot('');
    setLeakFeedback(null);
  };

  const handleFuseClick = (fuse: FuseDefinition) => {
    setLastProbedSlot(fuse.slot);
    if (probeMode === 'mv') {
      const isCulprit = fuse.slot === scenario.culpritSlot;
      const currentMa = pulledSlots.includes(fuse.slot)
        ? 0
        : fuse.baseCurrentMa + (isCulprit ? scenario.culpritLeakMa : 0);
      // U(mV) = I(A) * R(mOhm) = (currentMa / 1000) * resistanceMOhm
      const dropMv = Number(((currentMa / 1000) * fuse.resistanceMOhm).toFixed(2));
      setMeasuredMv((prev) => ({ ...prev, [fuse.slot]: dropMv }));
    } else {
      // Выдёргивание будит шину CAN/BCM и даёт штраф +30 мин
      setPulledSlots((prev) => (prev.includes(fuse.slot) ? prev : [...prev, fuse.slot]));
      setAwakeMode(true);
      setPenaltyMinutes((prev) => prev + 30);
    }
  };

  const handleSleepAgain = () => {
    setAwakeMode(false);
    setPulledSlots([]);
  };

  const handleAccuseLeak = () => {
    if (!selectedAccuseSlot) return;
    if (selectedAccuseSlot === scenario.culpritSlot) {
      completeMission(`hunt-${scenario.id}`, 40);
      setLeakFeedback({
        ok: true,
        msg: `Верно! ${scenario.explanation}`,
      });
    } else {
      const picked = scenario.fuses.find((f) => f.slot === selectedAccuseSlot);
      setLeakFeedback({
        ok: false,
        msg: `Цепь ${picked?.slot} (${picked?.circuit}) не является главной причиной утечки. Сделайте замер мВ на всех подозреваемых и пересчитайте мА по таблице!`,
      });
    }
  };

  const lastProbedFuse = scenario.fuses.find((f) => f.slot === lastProbedSlot) || null;
  const lastProbedMv = lastProbedSlot ? measuredMv[lastProbedSlot] : undefined;

  // ==================== STATE: CAN HUNT ====================
  const [canLevelIdx, setCanLevelIdx] = useState(0);
  const canLevel = CAN_LEVELS[canLevelIdx];
  const [branchConnected, setBranchConnected] = useState<{ A: boolean; B: boolean }>({
    A: true,
    B: true,
  });
  const [disconnectedNodes, setDisconnectedNodes] = useState<string[]>([]);
  const [canSteps, setCanSteps] = useState(0);
  const [probedStubNodeId, setProbedStubNodeId] = useState<string | null>(null);
  const [accusedCanNodeId, setAccusedCanNodeId] = useState<string>('');
  const [canFeedback, setCanFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const canMetrics = useMemo(
    () => computeCanMetrics(canLevel, branchConnected, disconnectedNodes),
    [canLevel, branchConnected, disconnectedNodes]
  );

  const resetCanLevel = (nextIdx = canLevelIdx) => {
    setCanLevelIdx(nextIdx);
    setBranchConnected({ A: true, B: true });
    setDisconnectedNodes([]);
    setCanSteps(0);
    setProbedStubNodeId(null);
    setAccusedCanNodeId('');
    setCanFeedback(null);
  };

  const toggleBranch = (branch: 'A' | 'B') => {
    setBranchConnected((prev) => ({ ...prev, [branch]: !prev[branch] }));
    setCanSteps((s) => s + 1);
  };

  const toggleNodePlug = (nodeId: string) => {
    setDisconnectedNodes((prev) =>
      prev.includes(nodeId) ? prev.filter((id) => id !== nodeId) : [...prev, nodeId]
    );
    setCanSteps((s) => s + 1);
  };

  const probeStubDirectly = (nodeId: string) => {
    setProbedStubNodeId(nodeId);
    setCanSteps((s) => s + 1);
  };

  const handleAccuseCan = () => {
    if (!accusedCanNodeId) return;
    if (accusedCanNodeId === canLevel.faultyNodeId) {
      completeMission(`hunt-${canLevel.id}`, 45);
      const efficiency =
        canSteps <= 4
          ? `Идеальный половинный поиск за ${canSteps} шага(ов)!`
          : `Блок найден за ${canSteps} шагов (стремитесь к ≤ 4 шагам методом половинного деления).`;
      setCanFeedback({
        ok: true,
        msg: `Точно в цель! ${efficiency} ${canLevel.explanation}`,
      });
    } else {
      setCanFeedback({
        ok: false,
        msg: 'Этот блок не виновник проблемы. Проверьте реакцию мультиметра при отключении ветки A/B в Joint Connector!',
      });
    }
  };

  const probedStubReading = useMemo(() => {
    if (!probedStubNodeId) return null;
    const node = CAN_NODES.find((n) => n.id === probedStubNodeId)!;
    const isFaulty = node.id === canLevel.faultyNodeId;
    if (isFaulty && canLevel.faultKind === 'short-gnd') {
      return { node, value: '0.4 Ом на массу (КЗ!)', bad: true };
    }
    if (isFaulty && canLevel.faultKind === 'short-h-l') {
      return { node, value: '0.6 Ом между CAN-H и CAN-L (КЗ!)', bad: true };
    }
    if (isFaulty && canLevel.faultKind === 'open-terminator') {
      return { node, value: 'OL (обрыв цепи терминатора 120 Ом!)', bad: true };
    }
    if (node.hasTerminator) {
      return { node, value: '120.0 Ом (терминатор исправен)', bad: false };
    }
    return { node, value: '> 25 кОм (трансивер исправен, КЗ нет)', bad: false };
  }, [probedStubNodeId, canLevel]);

  const solvedLeakCount = LEAK_SCENARIOS.filter((s) =>
    state.completedMissions.includes(`hunt-${s.id}`)
  ).length;
  const solvedCanCount = CAN_LEVELS.filter((l) =>
    state.completedMissions.includes(`hunt-${l.id}`)
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 mb-2">
              <Zap className="w-3.5 h-3.5" />
              Игровые головоломки диагноста
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Охота на утечку по мВ и поиск блока на CAN
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Не будите спящие блоки выдёргиванием предохранителей и находите аварийный узел на шине
              методом половинного деления.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">
              Утечки: <span className="text-emerald-500">{solvedLeakCount}/{LEAK_SCENARIOS.length}</span>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold">
              CAN: <span className="text-sky-500">{solvedCanCount}/{CAN_LEVELS.length}</span>
            </div>
          </div>
        </div>

        {/* Main tabs */}
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('leak')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
              activeTab === 'leak'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <BatteryCharging className="w-4 h-4" />
            Игра 1: Охота на утечку по мВ
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('can')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
              activeTab === 'can'
                ? 'bg-sky-500 text-slate-950 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Cpu className="w-4 h-4" />
            Игра 2: Найди блок, положивший CAN
          </button>
        </div>
      </div>

      {/* ==================== TAB 1: LEAK HUNT ==================== */}
      {activeTab === 'leak' && (
        <div className="space-y-6">
          {/* Scenario selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {LEAK_SCENARIOS.map((sc, idx) => {
              const solved = state.completedMissions.includes(`hunt-${sc.id}`);
              const active = idx === scenarioIdx;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => resetLeakScenario(idx)}
                  className={`text-left p-3.5 rounded-2xl border transition-all ${
                    active
                      ? 'bg-amber-500/10 border-amber-500 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                      {sc.car}
                    </span>
                    {solved && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                  </div>
                  <div className="text-sm font-bold mt-1 line-clamp-2">{sc.title}</div>
                </button>
              );
            })}
          </div>

          {/* Top telemetry & mode bar */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Battery ammeter */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-400">
                <span>Общий ток на минусе АКБ</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] ${
                    awakeMode
                      ? 'bg-rose-500/15 text-rose-500'
                      : 'bg-sky-500/15 text-sky-500'
                  }`}
                >
                  {awakeMode ? 'ШИНА ПРОСНУЛАСЬ!' : 'Автомобиль спит'}
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span
                  className={`text-3xl font-black font-mono ${
                    awakeMode
                      ? 'text-rose-500'
                      : totalIdleMa > scenario.normalSleepMa
                      ? 'text-amber-500'
                      : 'text-emerald-500'
                  }`}
                >
                  {awakeMode ? `${(totalIdleMa / 1000).toFixed(2)} А` : `${totalIdleMa} мА`}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  (норма &lt; {scenario.normalSleepMa} мА)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">{scenario.complaint}</p>
              {awakeMode && (
                <button
                  type="button"
                  onClick={handleSleepAgain}
                  className="mt-3 w-full py-2 px-3 rounded-xl text-xs font-bold bg-rose-500 text-white hover:bg-rose-600 transition-colors"
                >
                  Закрыть двери и ждать усыпления (сбросить пробуждение)
                </button>
              )}
            </div>

            {/* Probe mode & penalty timer */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Инструмент в руке
                  </span>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-500">
                    <Timer className="w-4 h-4" />
                    Штраф: +{penaltyMinutes} мин
                  </div>
                </div>
                <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setProbeMode('mv')}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      probeMode === 'mv'
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-extrabold">Щупы мВ (200 mV)</div>
                    <div className="text-[11px] opacity-80">Не будит блоки · 0 мин</div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setProbeMode('pull')}
                    className={`p-2.5 rounded-xl border text-left transition-all ${
                      probeMode === 'pull'
                        ? 'bg-rose-500/15 border-rose-500 text-rose-700 dark:text-rose-300'
                        : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="text-xs font-extrabold">Выдернуть пред</div>
                    <div className="text-[11px] opacity-80">Будит CAN · +30 мин</div>
                  </button>
                </div>
              </div>
              <div className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
                Кликайте по предохранителям ниже, чтобы снять падение напряжения прямо на выводах сверху.
              </div>
            </div>

            {/* Live mV meter */}
            <div className="bg-slate-950 text-emerald-400 border border-slate-800 rounded-2xl p-4 font-mono flex flex-col justify-between">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>МУЛЬТИМЕТР · ПРЕДЕЛ 200 mV DC</span>
                <Gauge className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="my-2">
                <div className="text-3xl font-black tracking-tight">
                  {lastProbedMv !== undefined ? `${lastProbedMv.toFixed(2)} мВ` : '--- мВ'}
                </div>
                <div className="text-xs text-slate-300 mt-1">
                  {lastProbedFuse
                    ? `${lastProbedFuse.slot}: ${lastProbedFuse.circuit} (${lastProbedFuse.type} ${lastProbedFuse.rating}А)`
                    : 'Ткните щупами в любой предохранитель'}
                </div>
              </div>
              <div className="text-[11px] text-amber-400">
                Формула: I (мА) = (U мВ / R мОм) × 1000
              </div>
            </div>
          </div>

          {/* Fuse box (12 fuses) + Conversion table */}
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-extrabold">Монтажный блок салона (12 цепей)</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Нажмите на предохранитель для замера падения напряжения
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => resetLeakScenario(scenarioIdx)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Сбросить
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {scenario.fuses.map((fuse) => {
                  const color = FUSE_COLOR_META[fuse.rating];
                  const mv = measuredMv[fuse.slot];
                  const isPulled = pulledSlots.includes(fuse.slot);
                  const isLast = lastProbedSlot === fuse.slot;
                  const isHighDrop = mv !== undefined && mv >= 0.4;

                  return (
                    <button
                      key={fuse.slot}
                      type="button"
                      onClick={() => handleFuseClick(fuse)}
                      className={`relative text-left p-3 rounded-xl border transition-all ${
                        isLast
                          ? 'ring-2 ring-amber-500 border-amber-500'
                          : isHighDrop
                          ? 'border-rose-500/70 bg-rose-500/5'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 hover:border-slate-400 dark:hover:border-slate-600'
                      } ${isPulled ? 'opacity-55' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {/* Mini SVG Fuse */}
                          <svg width="34" height="24" viewBox="0 0 34 24" className="shrink-0">
                            <rect
                              x="2"
                              y="3"
                              width="30"
                              height="18"
                              rx="4"
                              fill={color.hex}
                              fillOpacity="0.28"
                              stroke={color.hex}
                              strokeWidth="2"
                            />
                            <circle cx="9" cy="12" r="2.2" fill="#94a3b8" />
                            <circle cx="25" cy="12" r="2.2" fill="#94a3b8" />
                            <path
                              d="M11 12 Q17 7 23 12"
                              fill="none"
                              stroke={color.hex}
                              strokeWidth="1.8"
                            />
                          </svg>
                          <div>
                            <div className="text-xs font-black">
                              {fuse.slot} ·{' '}
                              <span className={color.text}>{color.label}</span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              Тип {fuse.type}
                            </div>
                          </div>
                        </div>
                        {mv !== undefined && (
                          <span
                            className={`px-2 py-0.5 rounded-md text-[11px] font-mono font-bold ${
                              isHighDrop
                                ? 'bg-rose-500 text-white'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {mv.toFixed(2)} мВ
                          </span>
                        )}
                      </div>
                      <div className="mt-2 text-xs font-bold truncate">{fuse.circuit}</div>
                      {isPulled && (
                        <div className="mt-1 text-[10px] font-bold text-rose-500">
                          ВЫДЕРНУТ (шина проснулась!)
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Conversion table & Verdict */}
            <div className="space-y-4">
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <h3 className="text-sm font-extrabold mb-2">
                  Таблица пересчёта: 1.0 мВ → мА
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
                  Умножьте измеренные <strong>мВ</strong> на ток при 1.0 мВ для данного номинала:
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                        <th className="py-1.5 text-left">Номинал</th>
                        <th className="py-1.5 text-right">Mini</th>
                        <th className="py-1.5 text-right">ATO</th>
                        <th className="py-1.5 text-right">Maxi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono">
                      {([5, 7.5, 10, 15, 20, 25, 30] as FuseRating[]).map((r) => (
                        <tr key={r}>
                          <td className="py-1.5 font-bold">{r} А</td>
                          <td className="py-1.5 text-right">
                            {Math.round(1000 / FUSE_RESISTANCE_TABLE.Mini[r])} мА
                          </td>
                          <td className="py-1.5 text-right">
                            {Math.round(1000 / FUSE_RESISTANCE_TABLE.ATO[r])} мА
                          </td>
                          <td className="py-1.5 text-right">
                            {Math.round(1000 / FUSE_RESISTANCE_TABLE.Maxi[r])} мА
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {lastProbedFuse && lastProbedMv !== undefined && (
                  <div className="mt-3 p-2.5 rounded-xl bg-sky-500/10 border border-sky-500/30 text-xs">
                    Расчёт для <strong>{lastProbedFuse.slot}</strong>:{' '}
                    <span className="font-mono font-bold">
                      {lastProbedMv.toFixed(2)} мВ ÷ {lastProbedFuse.resistanceMOhm} мОм ≈{' '}
                      {Math.round((lastProbedMv / lastProbedFuse.resistanceMOhm) * 1000)} мА
                    </span>
                  </div>
                )}
              </div>

              {/* Accuse circuit */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
                <h3 className="text-sm font-extrabold mb-2">Выбор виновной цепи</h3>
                <select
                  value={selectedAccuseSlot}
                  onChange={(e) => setSelectedAccuseSlot(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700"
                >
                  <option value="">-- Выберите предохранитель с утечкой --</option>
                  {scenario.fuses.map((f) => (
                    <option key={f.slot} value={f.slot}>
                      {f.slot} — {f.circuit} ({f.type} {f.rating}А)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAccuseLeak}
                  disabled={!selectedAccuseSlot}
                  className="mt-3 w-full py-2.5 px-4 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 transition-colors"
                >
                  Подтвердить диагноз (+40 XP)
                </button>

                {leakFeedback && (
                  <div
                    className={`mt-3 p-3 rounded-xl border text-xs leading-relaxed ${
                      leakFeedback.ok
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {leakFeedback.msg}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: CAN BUS HUNT ==================== */}
      {activeTab === 'can' && (
        <div className="space-y-6">
          {/* Level selector */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {CAN_LEVELS.map((lvl, idx) => {
              const solved = state.completedMissions.includes(`hunt-${lvl.id}`);
              const active = idx === canLevelIdx;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => resetCanLevel(idx)}
                  className={`text-left p-4 rounded-2xl border transition-all ${
                    active
                      ? 'bg-sky-500/10 border-sky-500 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-sky-600 dark:text-sky-400">
                      {lvl.title}
                    </span>
                    {solved && <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{lvl.subtitle}</p>
                </button>
              );
            })}
          </div>

          {/* Live Multimeter Screen */}
          <div className="bg-slate-950 text-slate-100 border border-slate-800 rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
                <Search className="w-4 h-4" />
                Живой мультиметр на разъёме OBD-II (Пины 6 и 14)
              </div>
              <div className="flex items-center gap-3">
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                    canSteps <= 4
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-amber-500/15 text-amber-400'
                  }`}
                >
                  Шагов: {canSteps} (идеал ≤ 4)
                </span>
                <button
                  type="button"
                  onClick={() => resetCanLevel(canLevelIdx)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Сброс
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] text-slate-400">Сопротивление CAN-H ↔ L</div>
                <div
                  className={`text-2xl font-black mt-1 ${
                    canMetrics.resistanceHL === '60.0 Ом'
                      ? 'text-emerald-400'
                      : canMetrics.resistanceHL === '0.6 Ом' || canMetrics.resistanceHL === 'OL (∞)'
                      ? 'text-rose-400'
                      : 'text-amber-400'
                  }`}
                >
                  {canMetrics.resistanceHL}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] text-slate-400">CAN-H на массу</div>
                <div
                  className={`text-2xl font-black mt-1 ${
                    canMetrics.resistanceHGnd === '0.4 Ом' ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {canMetrics.resistanceHGnd}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] text-slate-400">Напряжение CAN-H</div>
                <div className="text-2xl font-black mt-1 text-sky-400">{canMetrics.voltageH}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] text-slate-400">Напряжение CAN-L</div>
                <div className="text-2xl font-black mt-1 text-violet-400">{canMetrics.voltageL}</div>
              </div>
            </div>

            <div
              className={`mt-3 px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${
                canMetrics.busStatus === 'healthy'
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : canMetrics.busStatus === 'single-term'
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'bg-rose-500/15 text-rose-300'
              }`}
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{canMetrics.statusText}</span>
            </div>
          </div>

          {/* Interactive CAN Topology */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold">
                  Топология: OBD-II → Gateway / Joint Connector → 8 блоков
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Отключайте целые ветки в Joint Connector или отдельные фишки блоков, чтобы изолировать
                  неисправность.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 text-xs">
                <HelpCircle className="w-4 h-4 shrink-0" />
                <span>{canLevel.hint}</span>
              </div>
            </div>

            {/* OBD -> Joint Connector Header */}
            <div className="flex flex-col items-center gap-2">
              <div className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-extrabold flex items-center gap-2">
                <PlugZap className="w-4 h-4 text-sky-500" />
                Разъём OBD-II (Pin 6 CAN-H / Pin 14 CAN-L)
              </div>
              <div className="w-0.5 h-4 bg-sky-500" />
              <div className="w-full max-w-2xl p-3 rounded-2xl bg-slate-100 dark:bg-slate-950 border-2 border-dashed border-sky-500/50">
                <div className="text-center text-xs font-black uppercase tracking-wider text-sky-600 dark:text-sky-400 mb-2.5">
                  Gateway / Joint Connector (Гребёнка CAN)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => toggleBranch('A')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                      branchConnected.A
                        ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/50 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-black">Ветка A (Моторная)</div>
                      <div className="text-[11px] opacity-80">ECU · ABS · TCU · BCM</div>
                    </div>
                    <span className="px-2 py-1 rounded-lg text-[11px] font-bold bg-white/70 dark:bg-slate-900">
                      {branchConnected.A ? 'Подключена' : 'Отключена'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleBranch('B')}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                      branchConnected.B
                        ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/50 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-black">Ветка B (Салон / Руль)</div>
                      <div className="text-[11px] opacity-80">Приборка · ЭУР · Климат · SRS</div>
                    </div>
                    <span className="px-2 py-1 rounded-lg text-[11px] font-bold bg-white/70 dark:bg-slate-900">
                      {branchConnected.B ? 'Подключена' : 'Отключена'}
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* 8 Blocks Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {(['A', 'B'] as const).map((branchKey) => {
                const branchNodes = CAN_NODES.filter((n) => n.branch === branchKey);
                const isBranchOnline = branchConnected[branchKey];

                return (
                  <div
                    key={branchKey}
                    className={`p-4 rounded-2xl border transition-opacity ${
                      isBranchOnline
                        ? 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40'
                        : 'border-rose-500/30 bg-rose-500/5 opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-xs font-black uppercase tracking-wider text-slate-500">
                        Ветка {branchKey} {isBranchOnline ? '— на шине' : '— отключена от J/C'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {branchNodes.map((node) => {
                        const isPlugged = !disconnectedNodes.includes(node.id);
                        return (
                          <div
                            key={node.id}
                            className={`p-3 rounded-xl border bg-white dark:bg-slate-900 transition-all ${
                              isPlugged && isBranchOnline
                                ? 'border-slate-200 dark:border-slate-800'
                                : 'border-amber-500/50 bg-amber-500/5'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-black">{node.name}</span>
                              {node.hasTerminator && (
                                <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[10px] font-bold">
                                  120 Ом
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                              {node.fullName}
                            </div>

                            <div className="mt-2.5 flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                onClick={() => toggleNodePlug(node.id)}
                                className={`flex-1 inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                                  isPlugged
                                    ? 'bg-slate-100 hover:bg-rose-500/15 hover:text-rose-500 dark:bg-slate-800'
                                    : 'bg-amber-500 text-slate-950'
                                }`}
                              >
                                <Unplug className="w-3 h-3" />
                                {isPlugged ? 'Снять фишку' : 'Надеть фишку'}
                              </button>
                              <button
                                type="button"
                                onClick={() => probeStubDirectly(node.id)}
                                disabled={isPlugged && isBranchOnline}
                                title="Для прямого замера сопротивления блока снимите фишку или отключите ветку"
                                className="px-2 py-1.5 rounded-lg text-[11px] font-bold bg-sky-500/15 text-sky-600 dark:text-sky-400 disabled:opacity-35 hover:bg-sky-500/25"
                              >
                                Замер
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {probedStubReading && (
              <div
                className={`p-3.5 rounded-xl border text-xs font-bold flex items-center justify-between ${
                  probedStubReading.bad
                    ? 'bg-rose-500/10 border-rose-500/40 text-rose-600 dark:text-rose-300'
                    : 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                }`}
              >
                <span>
                  Прямой замер блока {probedStubReading.node.name}:{' '}
                  <span className="font-mono">{probedStubReading.value}</span>
                </span>
              </div>
            )}

            {/* Final CAN accusation */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center gap-3">
              <div className="flex-1">
                <label className="block text-xs font-bold text-slate-500 mb-1">
                  Укажите виновный блок / ветку:
                </label>
                <select
                  value={accusedCanNodeId}
                  onChange={(e) => setAccusedCanNodeId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="">-- Выберите блок на шине CAN --</option>
                  {CAN_NODES.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name} — {n.fullName} (Ветка {n.branch})
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={handleAccuseCan}
                disabled={!accusedCanNodeId}
                className="md:mt-5 px-5 py-2.5 rounded-xl text-sm font-bold bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-slate-950 inline-flex items-center justify-center gap-2"
              >
                <Award className="w-4 h-4" />
                Вынести вердикт (+45 XP)
              </button>
            </div>

            {canFeedback && (
              <div
                className={`p-4 rounded-xl border text-xs leading-relaxed ${
                  canFeedback.ok
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300'
                }`}
              >
                {canFeedback.msg}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
