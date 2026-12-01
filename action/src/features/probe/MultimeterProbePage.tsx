import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  HelpCircle,
  Power,
  RotateCcw,
  Shuffle,
  Unplug,
  Volume2,
  Zap,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';

type CircuitId = 'headlight' | 'starter' | 'ect' | 'injector';
type ScenarioId =
  | 'normal'
  | 'bad_ground'
  | 'open_positive'
  | 'short_to_ground'
  | 'open_load'
  | 'burnt_relay';
type MeterMode = 'dcv' | 'mv' | 'ohm' | 'continuity';
type ActiveProbe = 'red' | 'black';

interface CircuitNode {
  id: string;
  label: string;
  subLabel?: string;
  x: number;
  y: number;
}

interface CircuitEdge {
  from: string;
  to: string;
  resistance: number;
  label?: string;
}

interface CircuitStateInput {
  scenario: ScenarioId;
  ignOn: boolean;
  loadOn: boolean;
  unplugged: boolean;
}

interface NodalResult {
  voltages: Record<string, number>;
  blownFuse: boolean;
  relayEnergized: boolean;
  currentMa: number;
}

interface CircuitDef {
  id: CircuitId;
  title: string;
  subtitle: string;
  ignLabel: string;
  loadLabel: string;
  plugLabel: string;
  defaultRed: string;
  defaultBlack: string;
  nodes: CircuitNode[];
  hints: Record<ScenarioId, string>;
}

const SCENARIOS: { id: ScenarioId; title: string; shortTitle: string; description: string }[] = [
  {
    id: 'normal',
    title: 'Норма (исправная цепь)',
    shortTitle: 'Норма',
    description: 'Все провода, контакты реле, масса и потребитель исправны.',
  },
  {
    id: 'bad_ground',
    title: 'Плохая масса (2.8 Ом под нагрузкой)',
    shortTitle: 'Плохая масса 2.8 Ом',
    description:
      'Окисленная точка массы даёт 2.8 Ом. Без нагрузки вольтметр показывает 0 В, а под нагрузкой на массе вырастает паразитный потенциал!',
  },
  {
    id: 'open_positive',
    title: 'Обрыв плюсового провода',
    shortTitle: 'Обрыв плюса',
    description: 'Повреждена питающая/сигнальная линия — напряжение не доходит до потребителя.',
  },
  {
    id: 'short_to_ground',
    title: 'КЗ сигнального / выходного провода на массу',
    shortTitle: 'КЗ на массу',
    description:
      'Изоляция перетёрлась и провод сидит на кузове (~0.2 Ом). Силовые цепи выбивают предохранитель, а в режиме Ом видна утечка на массу.',
  },
  {
    id: 'open_load',
    title: 'Обрыв датчика / нагрузки',
    shortTitle: 'Обрыв нагрузки',
    description:
      'Сгорела нить/обмотка/термистор внутри самого потребителя. Питание на фишке есть, но ток не течёт (Ω = OL).',
  },
  {
    id: 'burnt_relay',
    title: 'Подгоревшие контакты реле (Voltage Drop)',
    shortTitle: 'Подгоревшее реле',
    description:
      'Силовой контакт реле имеет переходное сопротивление ~3 Ом. На холостом ходу показывает 12 В, но под нагрузкой напряжение проваливается!',
  },
];

const CIRCUITS: CircuitDef[] = [
  {
    id: 'headlight',
    title: '1. Ближний свет (реле 4-pin + масса)',
    subtitle: 'Силовая цепь 12 В, предохранитель 15 А, реле 30/87/85/86 и лампа H7',
    ignLabel: 'Зажигание ON/OFF',
    loadLabel: 'Ближний свет (нагрузка)',
    plugLabel: 'Снять фишку с лампы',
    defaultRed: 'LAMP_IN',
    defaultBlack: 'BAT-',
    nodes: [
      { id: 'BAT+', label: 'BAT+', subLabel: '+12.6В АКБ', x: 70, y: 75 },
      { id: 'BAT-', label: 'BAT-', subLabel: 'Минус АКБ', x: 70, y: 315 },
      { id: 'FUSE_IN', label: 'FUSE_IN', subLabel: 'Вход пред.', x: 185, y: 75 },
      { id: 'FUSE_OUT', label: 'FUSE_OUT', subLabel: 'Выход пред.', x: 285, y: 75 },
      { id: 'RLY_30', label: 'RLY_30', subLabel: 'Силовой 30', x: 395, y: 75 },
      { id: 'RLY_87', label: 'RLY_87', subLabel: 'Выход 87', x: 515, y: 75 },
      { id: 'RLY_86', label: 'RLY_86', subLabel: 'Катушка +', x: 395, y: 175 },
      { id: 'RLY_85', label: 'RLY_85', subLabel: 'Управл. -', x: 515, y: 175 },
      { id: 'LAMP_IN', label: 'LAMP_IN', subLabel: '+ Лампы', x: 645, y: 75 },
      { id: 'LAMP_GND', label: 'LAMP_GND', subLabel: '- Лампы', x: 645, y: 235 },
      { id: 'CHASSIS_GND', label: 'CHASSIS_GND', subLabel: 'Масса кузова', x: 395, y: 315 },
    ],
    hints: {
      normal: 'Питание на LAMP_IN ~12.5 В, падение на LAMP_GND относительно BAT- < 0.2 В.',
      bad_ground: 'При включённой лампе измерьте Voltage Drop между LAMP_GND и BAT- (увидите >5 В!).',
      open_positive: 'Проверьте цепь от FUSE_OUT до RLY_30 при включённом зажигании.',
      short_to_ground: 'Отключите зажигание и прозвоните LAMP_IN на CHASSIS_GND; проверьте FUSE_OUT.',
      open_load: 'На LAMP_IN есть 12 В, но сопротивление между LAMP_IN и LAMP_GND = OL.',
      burnt_relay: 'Под нагрузкой измерьте падение напряжения между RLY_30 и RLY_87 (мВ / DCV).',
    },
  },
  {
    id: 'starter',
    title: '2. Цепь пуска стартера (30 / 50 / P-N)',
    subtitle: 'Замок 50, ингибитор АКПП P/N, реле стартера и втягивающее кл. 50',
    ignLabel: 'Зажигание ON/OFF',
    loadLabel: 'Ключ на «СТАРТ» (50)',
    plugLabel: 'Снять фишку кл. 50',
    defaultRed: 'SOL_50',
    defaultBlack: 'BAT-',
    nodes: [
      { id: 'BAT+', label: 'BAT+', subLabel: '+12.6В АКБ', x: 70, y: 75 },
      { id: 'BAT-', label: 'BAT-', subLabel: 'Минус АКБ', x: 70, y: 315 },
      { id: 'IGN_50', label: 'IGN_50', subLabel: 'Замок кл.50', x: 205, y: 175 },
      { id: 'PN_SW_OUT', label: 'PN_SW_OUT', subLabel: 'После P/N', x: 335, y: 175 },
      { id: 'RLY_87', label: 'RLY_87', subLabel: 'Выход реле', x: 475, y: 175 },
      { id: 'SOL_30', label: 'SOL_30', subLabel: 'Клемма 30', x: 550, y: 75 },
      { id: 'SOL_50', label: 'SOL_50', subLabel: 'Клемма 50', x: 635, y: 175 },
      { id: 'STR_CASE', label: 'STR_CASE', subLabel: 'Корпус стартера', x: 590, y: 315 },
      { id: 'CHASSIS_GND', label: 'CHASSIS_GND', subLabel: 'Масса кузова', x: 335, y: 315 },
    ],
    hints: {
      normal: 'При «СТАРТ» просадка АКБ до ~11.0 В, на SOL_50 около 10.6 В, на STR_CASE < 0.3 В.',
      bad_ground: 'При «СТАРТ» замерьте Voltage Drop между STR_CASE и BAT- — масса двигателя оторвана!',
      open_positive: 'Сравните IGN_50 и PN_SW_OUT при повороте ключа в «СТАРТ».',
      short_to_ground: 'Выключите зажигание и проверьте сопротивление SOL_50 на CHASSIS_GND.',
      open_load: 'На фишке SOL_50 есть +12 В при старте, но обмотка втягивающего на STR_CASE в обрыве.',
      burnt_relay: 'Сравните BAT+ и RLY_87 при удержании ключа в «СТАРТ» — реле просаживает вольтаж.',
    },
  },
  {
    id: 'ect',
    title: '3. Датчик температуры ОЖ (NTC + Pull-Up +5В)',
    subtitle: 'Опорное +5 В, подтяжка 10 кОм в ЭБУ и термистор NTC (2.5 кОм / 0.3 кОм)',
    ignLabel: 'Зажигание ON/OFF',
    loadLabel: 'Прогрев ДВС 90°C (и общ. масса)',
    plugLabel: 'Снять разъём ДТОЖ',
    defaultRed: 'SENS_1',
    defaultBlack: 'ECU_GND',
    nodes: [
      { id: 'ECU_5V_REF', label: 'ECU_5V_REF', subLabel: 'Шина +5В ЭБУ', x: 110, y: 95 },
      { id: 'ECU_SIG', label: 'ECU_SIG', subLabel: 'Пин сигнала ЭБУ', x: 300, y: 95 },
      { id: 'SENS_1', label: 'SENS_1', subLabel: 'Сигнал на фишке', x: 540, y: 95 },
      { id: 'SENS_2', label: 'SENS_2', subLabel: 'Масса на фишке', x: 540, y: 265 },
      { id: 'ECU_GND', label: 'ECU_GND', subLabel: 'Масса датчиков', x: 110, y: 265 },
    ],
    hints: {
      normal: 'При 20°C сигнал ~1.00 В, при прогреве падает до ~0.15 В, при снятой фишке 5.00 В.',
      bad_ground: 'Измерьте SENS_2 относительно ECU_GND при включённой нагрузке и в режиме Ом!',
      open_positive: 'На ECU_SIG висит 5.00 В, а на SENS_1 уже 0 В — обрыв сигнального провода.',
      short_to_ground: 'Даже при снятой фишке датчика на ECU_SIG и SENS_1 ровно 0 В (КЗ на массу).',
      open_load: 'На SENS_1 приходит 5.00 В (как при снятой фишке), а между SENS_1 и SENS_2 — OL.',
      burnt_relay: 'Проверьте опорное напряжение на ECU_5V_REF — оно просело из-за питания ЭБУ!',
    },
  },
  {
    id: 'injector',
    title: '4. Форсунка (управление Low-Side)',
    subtitle: 'Главное реле +12 В, обмотка форсунки 12 Ом и ключевой транзистор ЭБУ',
    ignLabel: 'Зажигание ON/OFF',
    loadLabel: 'Импульс / Открыть форсунку',
    plugLabel: 'Снять фишку форсунки',
    defaultRed: 'INJ_2',
    defaultBlack: 'BAT-',
    nodes: [
      { id: 'BAT+', label: 'BAT+', subLabel: '+12.6В АКБ', x: 70, y: 80 },
      { id: 'BAT-', label: 'BAT-', subLabel: 'Минус АКБ', x: 70, y: 305 },
      { id: 'MAIN_RLY_OUT', label: 'MAIN_RLY_OUT', subLabel: 'Выход Гл. реле', x: 255, y: 80 },
      { id: 'INJ_1', label: 'INJ_1', subLabel: '+ Форсунки', x: 485, y: 80 },
      { id: 'INJ_2', label: 'INJ_2', subLabel: 'Управл. форсунки', x: 635, y: 195 },
      { id: 'ECU_DRV', label: 'ECU_DRV', subLabel: 'Драйвер ЭБУ', x: 425, y: 305 },
      { id: 'CHASSIS_GND', label: 'CHASSIS_GND', subLabel: 'Масса кузова', x: 235, y: 305 },
    ],
    hints: {
      normal: 'При драйвере OFF на обоих пинах INJ_1 и INJ_2 по 12.6 В! При открытии INJ_2 падает к 0 В.',
      bad_ground: 'При открытии форсунки замерьте напряжение на ECU_DRV относительно BAT- (>2 В!).',
      open_positive: 'На MAIN_RLY_OUT есть +12.6 В, а на INJ_1 уже 0 В.',
      short_to_ground: 'INJ_2 постоянно сидит на 0 В даже при отключённом драйвере (проверьте Ω на массу).',
      open_load: 'На INJ_1 есть 12.6 В, на INJ_2 — 0 В. Прозвоните обмотку INJ_1 — INJ_2.',
      burnt_relay: 'Под нагрузкой (открытой форсункой) падение между BAT+ и MAIN_RLY_OUT > 2.5 В.',
    },
  },
];

/**
 * Решает линейную систему G * V = I методом Гаусса с выбором главного элемента.
 * Базовый узел (индекс 0) фиксируется на потенциале 0 В.
 */
function solveLinearSystem(matrix: number[][], rhs: number[]): number[] {
  const n = rhs.length;
  const a = matrix.map((row) => [...row]);
  const b = [...rhs];

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(a[col][col]);
    for (let row = col + 1; row < n; row++) {
      const val = Math.abs(a[row][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = row;
      }
    }
    if (maxVal < 1e-12) continue;
    if (pivotRow !== col) {
      [a[col], a[pivotRow]] = [a[pivotRow], a[col]];
      [b[col], b[pivotRow]] = [b[pivotRow], b[col]];
    }
    const pivot = a[col][col];
    for (let row = col + 1; row < n; row++) {
      const factor = a[row][col] / pivot;
      if (factor === 0) continue;
      for (let k = col; k < n; k++) {
        a[row][k] -= factor * a[col][k];
      }
      b[row] -= factor * b[col];
    }
  }

  const x = Array<number>(n).fill(0);
  for (let row = n - 1; row >= 0; row--) {
    let sum = b[row];
    for (let col = row + 1; col < n; col++) {
      sum -= a[row][col] * x[col];
    }
    x[row] = Math.abs(a[row][row]) > 1e-12 ? sum / a[row][row] : 0;
  }
  return x;
}

function solveNodalVoltages(
  nodeIds: string[],
  edges: CircuitEdge[],
  fixedVoltages: Record<string, number>,
  injectedCurrents: Record<string, number> = {}
): Record<string, number> {
  const indexMap = new Map<string, number>();
  nodeIds.forEach((id, idx) => indexMap.set(id, idx));
  const n = nodeIds.length;
  const g: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0));
  const rhs = Array<number>(n).fill(0);

  // Минимальная утечка на опорный узел для численной устойчивости «висячих» узлов
  const baseIdx = 0;
  for (let i = 0; i < n; i++) {
    g[i][i] += 1e-9;
  }

  for (const edge of edges) {
    const u = indexMap.get(edge.from);
    const v = indexMap.get(edge.to);
    if (u === undefined || v === undefined) continue;
    const cond = 1 / Math.max(1e-4, edge.resistance);
    g[u][u] += cond;
    g[v][v] += cond;
    g[u][v] -= cond;
    g[v][u] -= cond;
  }

  for (const [nodeId, cur] of Object.entries(injectedCurrents)) {
    const idx = indexMap.get(nodeId);
    if (idx !== undefined) rhs[idx] += cur;
  }

  for (const [nodeId, val] of Object.entries(fixedVoltages)) {
    const idx = indexMap.get(nodeId);
    if (idx === undefined) continue;
    for (let c = 0; c < n; c++) g[idx][c] = 0;
    g[idx][idx] = 1;
    rhs[idx] = val;
  }

  if (Object.keys(fixedVoltages).length === 0) {
    for (let c = 0; c < n; c++) g[baseIdx][c] = 0;
    g[baseIdx][baseIdx] = 1;
    rhs[baseIdx] = 0;
  }

  const solved = solveLinearSystem(g, rhs);
  const out: Record<string, number> = {};
  nodeIds.forEach((id, idx) => {
    out[id] = solved[idx];
  });
  return out;
}

function buildCircuitModel(circuitId: CircuitId, input: CircuitStateInput): NodalResult {
  const { scenario, ignOn, loadOn, unplugged } = input;
  const OPEN_R = 1e8;

  if (circuitId === 'headlight') {
    const nodes = CIRCUITS[0].nodes.map((n) => n.id);
    const blownFuse = scenario === 'short_to_ground' && ignOn && loadOn;
    const fuseR = blownFuse ? OPEN_R : 0.02;
    const posWireR = scenario === 'open_positive' ? OPEN_R : 0.03;
    const gndWireR = scenario === 'bad_ground' ? 2.8 : 0.04;
    const lampR = unplugged || scenario === 'open_load' ? OPEN_R : 2.6;
    const relayClosed = ignOn && loadOn && !blownFuse;
    const relayContactR = !relayClosed
      ? OPEN_R
      : scenario === 'burnt_relay'
        ? 3.5
        : 0.03;

    const edges: CircuitEdge[] = [
      { from: 'BAT+', to: 'FUSE_IN', resistance: 0.02 },
      { from: 'FUSE_IN', to: 'FUSE_OUT', resistance: fuseR },
      { from: 'FUSE_OUT', to: 'RLY_30', resistance: posWireR },
      { from: 'RLY_30', to: 'RLY_87', resistance: relayContactR },
      { from: 'RLY_87', to: 'LAMP_IN', resistance: 0.03 },
      { from: 'LAMP_IN', to: 'LAMP_GND', resistance: lampR },
      { from: 'LAMP_GND', to: 'CHASSIS_GND', resistance: gndWireR },
      { from: 'CHASSIS_GND', to: 'BAT-', resistance: 0.02 },
      // Катушка реле 86-85 (80 Ом)
      { from: 'RLY_86', to: 'RLY_85', resistance: 80 },
      { from: 'FUSE_OUT', to: 'RLY_86', resistance: ignOn ? 0.05 : OPEN_R },
      { from: 'RLY_85', to: 'CHASSIS_GND', resistance: loadOn ? 0.1 : OPEN_R },
    ];

    if (scenario === 'short_to_ground') {
      edges.push({ from: 'LAMP_IN', to: 'CHASSIS_GND', resistance: 0.2 });
    }

    const fixed: Record<string, number> = { 'BAT-': 0 };
    if (ignOn) {
      fixed['BAT+'] = relayClosed && !blownFuse && scenario !== 'open_load' ? 12.45 : 12.6;
    } else {
      fixed['BAT+'] = 12.6;
    }

    const voltages = solveNodalVoltages(nodes, edges, fixed);
    const currentMa =
      lampR < 1000 ? Math.abs((voltages['LAMP_IN'] - voltages['LAMP_GND']) / lampR) * 1000 : 0;

    return { voltages, blownFuse, relayEnergized: relayClosed, currentMa };
  }

  if (circuitId === 'starter') {
    const nodes = CIRCUITS[1].nodes.map((n) => n.id);
    const crankAttempt = ignOn && loadOn;
    const blownFuse = scenario === 'short_to_ground' && crankAttempt;
    const pnSwitchR = scenario === 'open_positive' ? OPEN_R : 0.04;
    const strGndR = scenario === 'bad_ground' ? 2.8 : 0.03;
    const solCoilR = unplugged || scenario === 'open_load' ? OPEN_R : 0.9;

    // Если ключ на СТАРТ, зажигание включено и нет обрыва в P/N или КЗ
    const canEnergizeRelay = crankAttempt && scenario !== 'open_positive' && !blownFuse;
    const relayContactR = !canEnergizeRelay
      ? OPEN_R
      : scenario === 'burnt_relay'
        ? 2.8
        : 0.03;

    // Стартерный мотор ~0.18 Ом включается, если втягивающее запитано
    const solActive =
      canEnergizeRelay && !unplugged && scenario !== 'open_load' && scenario !== 'bad_ground' && scenario !== 'burnt_relay';
    const starterMotorR = solActive ? 0.18 : OPEN_R;

    const edges: CircuitEdge[] = [
      { from: 'BAT+', to: 'SOL_30', resistance: 0.015 },
      { from: 'BAT+', to: 'IGN_50', resistance: crankAttempt && !blownFuse ? 0.04 : OPEN_R },
      { from: 'IGN_50', to: 'PN_SW_OUT', resistance: pnSwitchR },
      { from: 'PN_SW_OUT', to: 'CHASSIS_GND', resistance: 65 }, // обмотка реле стартера
      { from: 'BAT+', to: 'RLY_87', resistance: relayContactR },
      { from: 'RLY_87', to: 'SOL_50', resistance: 0.03 },
      { from: 'SOL_50', to: 'STR_CASE', resistance: solCoilR },
      { from: 'SOL_30', to: 'STR_CASE', resistance: starterMotorR },
      { from: 'STR_CASE', to: 'CHASSIS_GND', resistance: strGndR },
      { from: 'CHASSIS_GND', to: 'BAT-', resistance: 0.02 },
    ];

    if (scenario === 'short_to_ground') {
      edges.push({ from: 'SOL_50', to: 'CHASSIS_GND', resistance: 0.2 });
    }

    const fixed: Record<string, number> = {
      'BAT-': 0,
      'BAT+': solActive ? 11.05 : canEnergizeRelay ? 12.2 : 12.6,
    };

    const voltages = solveNodalVoltages(nodes, edges, fixed);
    const currentMa =
      solCoilR < 100 ? Math.abs((voltages['SOL_50'] - voltages['STR_CASE']) / solCoilR) * 1000 : 0;

    return { voltages, blownFuse, relayEnergized: canEnergizeRelay, currentMa };
  }

  if (circuitId === 'ect') {
    const nodes = CIRCUITS[2].nodes.map((n) => n.id);
    const ntcR = unplugged || scenario === 'open_load' ? OPEN_R : loadOn ? 300 : 2500;
    const sigWireR = scenario === 'open_positive' ? OPEN_R : 0.1;
    const sensGndR = scenario === 'bad_ground' ? 2.8 : 0.1;

    const edges: CircuitEdge[] = [
      { from: 'ECU_5V_REF', to: 'ECU_SIG', resistance: 10000 }, // 10 кОм Pull-up
      { from: 'ECU_SIG', to: 'SENS_1', resistance: sigWireR },
      { from: 'SENS_1', to: 'SENS_2', resistance: ntcR },
      { from: 'SENS_2', to: 'ECU_GND', resistance: sensGndR },
    ];

    if (scenario === 'short_to_ground') {
      edges.push({ from: 'SENS_1', to: 'ECU_GND', resistance: 0.3 });
    }

    const fixed: Record<string, number> = { ECU_GND: 0 };
    if (ignOn) {
      fixed['ECU_5V_REF'] = scenario === 'burnt_relay' ? (loadOn ? 3.15 : 4.75) : 5.0;
    }

    // При плохой массе и включённой нагрузке (вентилятор/фары) по проводу массы идёт 0.65 А -> смещение потенциала
    const injected: Record<string, number> = {};
    if (ignOn && scenario === 'bad_ground' && loadOn) {
      injected['SENS_2'] = 0.65;
    }

    const voltages = solveNodalVoltages(nodes, edges, fixed, injected);
    const currentMa =
      ignOn && ntcR < 1e6 ? Math.abs((voltages['SENS_1'] - voltages['SENS_2']) / ntcR) * 1000 : 0;

    return { voltages, blownFuse: false, relayEnergized: ignOn, currentMa };
  }

  // injector (Low-Side)
  const nodes = CIRCUITS[3].nodes.map((n) => n.id);
  const mainRlyR = !ignOn ? OPEN_R : scenario === 'burnt_relay' ? 3.5 : 0.04;
  const injPosWireR = scenario === 'open_positive' ? OPEN_R : 0.05;
  const injCoilR = unplugged || scenario === 'open_load' ? OPEN_R : 12.0;
  const drvGndR = scenario === 'bad_ground' ? 2.8 : 0.04;
  const mosfetR = ignOn && loadOn ? 0.12 : 1e6; // high-Z когда закрыт

  const edges: CircuitEdge[] = [
    { from: 'BAT+', to: 'MAIN_RLY_OUT', resistance: mainRlyR },
    { from: 'MAIN_RLY_OUT', to: 'INJ_1', resistance: injPosWireR },
    { from: 'INJ_1', to: 'INJ_2', resistance: injCoilR },
    { from: 'INJ_2', to: 'ECU_DRV', resistance: 0.05 },
    { from: 'ECU_DRV', to: 'CHASSIS_GND', resistance: mosfetR },
    { from: 'CHASSIS_GND', to: 'BAT-', resistance: drvGndR },
  ];

  if (scenario === 'short_to_ground') {
    edges.push({ from: 'INJ_2', to: 'CHASSIS_GND', resistance: 0.2 });
  }

  const fixed: Record<string, number> = {
    'BAT-': 0,
    'BAT+': ignOn && loadOn ? 12.45 : 12.6,
  };

  const voltages = solveNodalVoltages(nodes, edges, fixed);
  const currentMa =
    ignOn && injCoilR < 1000 ? Math.abs((voltages['INJ_1'] - voltages['INJ_2']) / injCoilR) * 1000 : 0;

  return { voltages, blownFuse: false, relayEnergized: ignOn, currentMa };
}

function measureEquivalentResistance(
  circuitId: CircuitId,
  input: CircuitStateInput,
  redNode: string,
  blackNode: string
): number | null {
  if (redNode === blackNode) return 0;
  const OPEN_R = 1e8;
  const circuit = CIRCUITS.find((c) => c.id === circuitId)!;
  const nodes = circuit.nodes.map((n) => n.id);
  const { scenario, loadOn, unplugged } = input;
  const edges: CircuitEdge[] = [];

  if (circuitId === 'headlight') {
    const posWireR = scenario === 'open_positive' ? OPEN_R : 0.03;
    const gndWireR = scenario === 'bad_ground' ? 2.8 : 0.04;
    const lampR = unplugged || scenario === 'open_load' ? OPEN_R : 2.6;
    edges.push(
      { from: 'BAT+', to: 'FUSE_IN', resistance: 0.02 },
      { from: 'FUSE_IN', to: 'FUSE_OUT', resistance: 0.02 },
      { from: 'FUSE_OUT', to: 'RLY_30', resistance: posWireR },
      { from: 'RLY_30', to: 'RLY_87', resistance: OPEN_R },
      { from: 'RLY_87', to: 'LAMP_IN', resistance: 0.03 },
      { from: 'LAMP_IN', to: 'LAMP_GND', resistance: lampR },
      { from: 'LAMP_GND', to: 'CHASSIS_GND', resistance: gndWireR },
      { from: 'CHASSIS_GND', to: 'BAT-', resistance: 0.02 },
      { from: 'RLY_86', to: 'RLY_85', resistance: 80 },
      { from: 'RLY_85', to: 'CHASSIS_GND', resistance: loadOn ? 0.1 : OPEN_R }
    );
    if (scenario === 'short_to_ground') {
      edges.push({ from: 'LAMP_IN', to: 'CHASSIS_GND', resistance: 0.2 });
    }
  } else if (circuitId === 'starter') {
    const pnSwitchR = scenario === 'open_positive' ? OPEN_R : 0.04;
    const strGndR = scenario === 'bad_ground' ? 2.8 : 0.03;
    const solCoilR = unplugged || scenario === 'open_load' ? OPEN_R : 0.9;
    edges.push(
      { from: 'BAT+', to: 'SOL_30', resistance: 0.015 },
      { from: 'IGN_50', to: 'PN_SW_OUT', resistance: pnSwitchR },
      { from: 'PN_SW_OUT', to: 'CHASSIS_GND', resistance: 65 },
      { from: 'RLY_87', to: 'SOL_50', resistance: 0.03 },
      { from: 'SOL_50', to: 'STR_CASE', resistance: solCoilR },
      { from: 'STR_CASE', to: 'CHASSIS_GND', resistance: strGndR },
      { from: 'CHASSIS_GND', to: 'BAT-', resistance: 0.02 }
    );
    if (scenario === 'short_to_ground') {
      edges.push({ from: 'SOL_50', to: 'CHASSIS_GND', resistance: 0.2 });
    }
  } else if (circuitId === 'ect') {
    const ntcR = unplugged || scenario === 'open_load' ? OPEN_R : loadOn ? 300 : 2500;
    const sigWireR = scenario === 'open_positive' ? OPEN_R : 0.1;
    const sensGndR = scenario === 'bad_ground' ? 2.8 : 0.1;
    edges.push(
      { from: 'ECU_5V_REF', to: 'ECU_SIG', resistance: 10000 },
      { from: 'ECU_SIG', to: 'SENS_1', resistance: sigWireR },
      { from: 'SENS_1', to: 'SENS_2', resistance: ntcR },
      { from: 'SENS_2', to: 'ECU_GND', resistance: sensGndR }
    );
    if (scenario === 'short_to_ground') {
      edges.push({ from: 'SENS_1', to: 'ECU_GND', resistance: 0.3 });
    }
  } else {
    const injPosWireR = scenario === 'open_positive' ? OPEN_R : 0.05;
    const injCoilR = unplugged || scenario === 'open_load' ? OPEN_R : 12.0;
    const drvGndR = scenario === 'bad_ground' ? 2.8 : 0.04;
    edges.push(
      { from: 'MAIN_RLY_OUT', to: 'INJ_1', resistance: injPosWireR },
      { from: 'INJ_1', to: 'INJ_2', resistance: injCoilR },
      { from: 'INJ_2', to: 'ECU_DRV', resistance: 0.05 },
      { from: 'CHASSIS_GND', to: 'BAT-', resistance: drvGndR }
    );
    if (scenario === 'short_to_ground') {
      edges.push({ from: 'INJ_2', to: 'CHASSIS_GND', resistance: 0.2 });
    }
  }

  // Удерживаем blackNode на 0 В, подаём 1 мА в redNode -> R = V(red) / 0.001
  const voltages = solveNodalVoltages(nodes, edges, { [blackNode]: 0 }, { [redNode]: 0.001 });
  const r = voltages[redNode] / 0.001;
  if (!Number.isFinite(r) || r > 500000) return null;
  return Math.max(0, r);
}

export const MultimeterProbePage: React.FC = () => {
  const { state, completeMission } = useProgress();
  const [circuitId, setCircuitId] = useState<CircuitId>('headlight');
  const [scenario, setScenario] = useState<ScenarioId>('normal');
  const [hiddenMode, setHiddenMode] = useState(false);
  const [guess, setGuess] = useState<ScenarioId>('bad_ground');
  const [guessFeedback, setGuessFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const [ignOn, setIgnOn] = useState(true);
  const [loadOn, setLoadOn] = useState(true);
  const [unplugged, setUnplugged] = useState(false);

  const [meterMode, setMeterMode] = useState<MeterMode>('dcv');
  const [activeProbe, setActiveProbe] = useState<ActiveProbe>('red');
  const [redNode, setRedNode] = useState<string>('LAMP_IN');
  const [blackNode, setBlackNode] = useState<string>('BAT-');
  const [soundEnabled, setSoundEnabled] = useState(true);

  const audioCtxRef = useRef<AudioContext | null>(null);

  const circuit = useMemo(() => CIRCUITS.find((c) => c.id === circuitId)!, [circuitId]);

  const playBeep = useCallback(() => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 2150;
      gain.gain.value = 0.03;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.11);
    } catch {
      // ignore audio autoplay block
    }
  }, [soundEnabled]);

  const selectCircuit = (nextId: CircuitId) => {
    const next = CIRCUITS.find((c) => c.id === nextId)!;
    setCircuitId(nextId);
    setRedNode(next.defaultRed);
    setBlackNode(next.defaultBlack);
    setUnplugged(false);
    setGuessFeedback(null);
  };

  const startHiddenChallenge = () => {
    const faults: ScenarioId[] = [
      'bad_ground',
      'open_positive',
      'short_to_ground',
      'open_load',
      'burnt_relay',
    ];
    const picked = faults[Math.floor(Math.random() * faults.length)];
    setScenario(picked);
    setHiddenMode(true);
    setGuess('bad_ground');
    setGuessFeedback(null);
  };

  const simResult = useMemo(
    () => buildCircuitModel(circuitId, { scenario, ignOn, loadOn, unplugged }),
    [circuitId, scenario, ignOn, loadOn, unplugged]
  );

  const ohmValue = useMemo(() => {
    if (ignOn || (meterMode !== 'ohm' && meterMode !== 'continuity')) return null;
    return measureEquivalentResistance(circuitId, { scenario, ignOn, loadOn, unplugged }, redNode, blackNode);
  }, [circuitId, scenario, ignOn, loadOn, unplugged, redNode, blackNode, meterMode]);

  const handleNodeClick = (nodeId: string) => {
    if (activeProbe === 'red') {
      setRedNode(nodeId);
    } else {
      setBlackNode(nodeId);
    }
    if (!ignOn && meterMode === 'continuity') {
      const nextRed = activeProbe === 'red' ? nodeId : redNode;
      const nextBlack = activeProbe === 'black' ? nodeId : blackNode;
      const r = measureEquivalentResistance(circuitId, { scenario, ignOn, loadOn, unplugged }, nextRed, nextBlack);
      if (r !== null && r <= 50) {
        playBeep();
      }
    }
  };

  const voltageDiff = (simResult.voltages[redNode] ?? 0) - (simResult.voltages[blackNode] ?? 0);
  const powerWarning = ignOn && (meterMode === 'ohm' || meterMode === 'continuity');
  const isBeeping = !ignOn && meterMode === 'continuity' && ohmValue !== null && ohmValue <= 50;

  const meterDisplay = useMemo(() => {
    if (powerWarning) {
      return { main: 'ERR !', unit: 'Питание ON', sub: 'Отключите зажигание!' };
    }
    if (meterMode === 'dcv') {
      return {
        main: voltageDiff.toFixed(2),
        unit: 'В (DC)',
        sub: `V(${redNode}) − V(${blackNode})`,
      };
    }
    if (meterMode === 'mv') {
      const mv = voltageDiff * 1000;
      return {
        main: Math.abs(mv) >= 100 ? mv.toFixed(0) : mv.toFixed(1),
        unit: 'мВ',
        sub: `Падение напряжения ${redNode} → ${blackNode}`,
      };
    }
    if (meterMode === 'ohm') {
      if (ohmValue === null) {
        return { main: 'OL', unit: 'Ом', sub: 'Цепь разомкнута (> 500 кОм)' };
      }
      if (ohmValue >= 1000) {
        return { main: (ohmValue / 1000).toFixed(2), unit: 'кОм', sub: `${ohmValue.toFixed(0)} Ом` };
      }
      return { main: ohmValue.toFixed(2), unit: 'Ом', sub: 'Замер на обесточенной схеме' };
    }
    // continuity
    if (ohmValue === null) {
      return { main: 'OL', unit: 'Прозвонка', sub: 'Нет контакта' };
    }
    return {
      main: ohmValue <= 50 ? 'ПИСК ♪' : `${ohmValue.toFixed(1)}`,
      unit: ohmValue <= 50 ? `${ohmValue.toFixed(2)} Ом` : 'Ом (>50 Ом)',
      sub: ohmValue <= 50 ? 'Непрерывность цепи < 50 Ом' : 'Высокое сопротивление (нет писка)',
    };
  }, [powerWarning, meterMode, voltageDiff, redNode, blackNode, ohmValue]);

  const checkGuess = () => {
    if (guess === scenario) {
      completeMission(`probe-${scenario}`, 45);
      setGuessFeedback({
        ok: true,
        text: `Верно! Неисправность: «${SCENARIOS.find((s) => s.id === scenario)?.title}». Начислено +45 XP!`,
      });
      setHiddenMode(false);
    } else {
      setGuessFeedback({
        ok: false,
        text: `Не совсем. Попробуйте переключить нагрузку и проверить: ${circuit.hints[scenario]}`,
      });
    }
  };

  const redPos = circuit.nodes.find((n) => n.id === redNode) ?? circuit.nodes[0];
  const blackPos = circuit.nodes.find((n) => n.id === blackNode) ?? circuit.nodes[1];

  const renderSchematicConnections = () => {
    if (circuitId === 'headlight') {
      return (
        <>
          <path d="M70 75 H645 V235 L395 235 V315 H70" fill="none" stroke="currentColor" strokeWidth="3" className="text-slate-400 dark:text-slate-600" />
          <path d="M285 75 V175 H515 V235" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="6 4" className="text-sky-500/70" />
          {/* Реле рамка */}
          <rect x="360" y="50" width="190" height="150" rx="14" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 4" className="text-amber-500/60" />
          <text x="455" y="132" textAnchor="middle" className="fill-amber-500 text-[11px] font-bold">РЕЛЕ 4-PIN</text>
          {/* Предохранитель */}
          <rect x="208" y="61" width="54" height="28" rx="6" className="fill-slate-100 dark:fill-slate-800 stroke-amber-500" strokeWidth="2" />
          <text x="235" y="79" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[10px] font-bold">
            {simResult.blownFuse ? 'СГОРЕЛ!' : '15A'}
          </text>
          {/* Лампа */}
          <circle cx="645" cy="155" r="24" className={simResult.currentMa > 1500 ? 'fill-amber-400/35 stroke-amber-400' : 'fill-slate-100 dark:fill-slate-800 stroke-slate-400'} strokeWidth="2.5" />
          <text x="645" y="159" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[10px] font-bold">
            {unplugged ? 'ОТКЛ' : 'H7 55W'}
          </text>
        </>
      );
    }
    if (circuitId === 'starter') {
      return (
        <>
          <path d="M70 75 H550 L590 315 H70" fill="none" stroke="currentColor" strokeWidth="4" className="text-rose-500/50" />
          <path d="M70 75 V175 H635 L590 315" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-sky-500/70" />
          <path d="M335 175 V315" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="5 4" className="text-slate-400 dark:text-slate-600" />
          <rect x="248" y="154" width="66" height="42" rx="8" className="fill-slate-100 dark:fill-slate-800 stroke-sky-500" strokeWidth="2" />
          <text x="281" y="179" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[10px] font-bold">P / N</text>
          <rect x="435" y="112" width="80" height="42" rx="8" className="fill-slate-100 dark:fill-slate-800 stroke-amber-500" strokeWidth="2" />
          <text x="475" y="137" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[10px] font-bold">РЕЛЕ СТ.</text>
          <circle cx="590" cy="245" r="28" className={simResult.currentMa > 5000 ? 'fill-emerald-500/25 stroke-emerald-400' : 'fill-slate-100 dark:fill-slate-800 stroke-slate-400'} strokeWidth="2.5" />
          <text x="590" y="249" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[10px] font-bold">СТАРТЕР</text>
        </>
      );
    }
    if (circuitId === 'ect') {
      return (
        <>
          <rect x="55" y="55" width="295" height="250" rx="16" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 4" className="text-sky-500/60" />
          <text x="200" y="76" textAnchor="middle" className="fill-sky-500 text-[11px] font-bold">ЭБУ ДВС (ECU)</text>
          <path d="M110 95 H540 V265 H110" fill="none" stroke="currentColor" strokeWidth="3" className="text-slate-400 dark:text-slate-600" />
          {/* Pull-up 10k */}
          <rect x="175" y="81" width="62" height="28" rx="6" className="fill-slate-100 dark:fill-slate-800 stroke-sky-500" strokeWidth="2" />
          <text x="206" y="99" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[10px] font-bold">10 кОм</text>
          {/* NTC */}
          <rect x="505" y="150" width="70" height="54" rx="10" className="fill-slate-100 dark:fill-slate-800 stroke-amber-500" strokeWidth="2.5" />
          <text x="540" y="174" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[10px] font-bold">
            {unplugged ? 'ОТКЛ' : 'NTC ДТОЖ'}
          </text>
          <text x="540" y="191" textAnchor="middle" className="fill-amber-500 text-[10px] font-bold">
            {unplugged ? 'OL' : loadOn ? '300 Ом' : '2.5 кОм'}
          </text>
        </>
      );
    }
    // injector
    return (
      <>
        <path d="M70 80 H485 L635 195 L425 305 H70" fill="none" stroke="currentColor" strokeWidth="3" className="text-slate-400 dark:text-slate-600" />
        <rect x="132" y="59" width="76" height="42" rx="8" className="fill-slate-100 dark:fill-slate-800 stroke-amber-500" strokeWidth="2" />
        <text x="170" y="84" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[10px] font-bold">ГЛ. РЕЛЕ</text>
        <rect x="515" y="112" width="90" height="48" rx="10" className={simResult.currentMa > 400 ? 'fill-emerald-500/20 stroke-emerald-400' : 'fill-slate-100 dark:fill-slate-800 stroke-sky-500'} strokeWidth="2.5" />
        <text x="560" y="135" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[10px] font-bold">
          {unplugged ? 'ОТКЛ' : 'ФОРСУНКА'}
        </text>
        <text x="560" y="150" textAnchor="middle" className="fill-sky-500 text-[10px] font-bold">12 Ом</text>
        <rect x="370" y="255" width="110" height="36" rx="8" className="fill-slate-100 dark:fill-slate-800 stroke-rose-500/70" strokeWidth="2" />
        <text x="425" y="277" textAnchor="middle" className="fill-slate-800 dark:fill-slate-100 text-[10px] font-bold">
          Low-Side {loadOn && ignOn ? 'ON' : 'OFF'}
        </text>
      </>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight flex items-center gap-2.5">
            <Zap className="w-6 h-6 text-amber-500" />
            Интерактивный мультиметр на электросхеме
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Выбирайте схему, управляйте питанием и нагрузкой, тыкайте красным и чёрным щупом прямо в узлы.
          </p>
        </div>
        <button
          type="button"
          onClick={startHiddenChallenge}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-sm shadow-sm transition-colors cursor-pointer"
        >
          <Shuffle className="w-4 h-4" />
          Случайная скрытая поломка — угадай!
        </button>
      </div>

      {/* Circuit selector */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {CIRCUITS.map((c) => {
          const active = c.id === circuitId;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => selectCircuit(c.id)}
              className={`text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                active
                  ? 'bg-sky-500/10 border-sky-500 text-sky-600 dark:text-sky-400 shadow-sm'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="font-bold text-sm">{c.title}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                {c.subtitle}
              </div>
            </button>
          );
        })}
      </div>

      {/* Main grid: Schematic + Multimeter */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left 2 cols: Bench controls + SVG schematic */}
        <div className="xl:col-span-2 space-y-4">
          {/* Bench switches */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIgnOn((v) => !v)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  ignOn
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Power className="w-4 h-4" />
                {circuit.ignLabel}: {ignOn ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() => setLoadOn((v) => !v)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  loadOn
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-600 dark:text-amber-400'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Zap className="w-4 h-4" />
                {circuit.loadLabel}: {loadOn ? 'ON' : 'OFF'}
              </button>

              <button
                type="button"
                onClick={() => setUnplugged((v) => !v)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  unplugged
                    ? 'bg-rose-500/15 border-rose-500/50 text-rose-600 dark:text-rose-400'
                    : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Unplug className="w-4 h-4" />
                {unplugged ? 'Разъём СНЯТ' : circuit.plugLabel}
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>Ток ветви: {(simResult.currentMa / 1000).toFixed(2)} А</span>
              {simResult.blownFuse && (
                <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-500 font-bold">
                  Предохранитель сгорел!
                </span>
              )}
            </div>
          </div>

          {/* Interactive SVG */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveProbe('red')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    activeProbe === 'red'
                      ? 'bg-rose-500 text-white border-rose-500 shadow-sm'
                      : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
                  }`}
                >
                  Ставлю красный щуп (+): {redNode}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveProbe('black')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                    activeProbe === 'black'
                      ? 'bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900 border-slate-700'
                      : 'bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                  }`}
                >
                  Ставлю чёрный щуп (-): {blackNode}
                </button>
              </div>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Кликните по любому круглому узлу на схеме
              </span>
            </div>

            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 720 370"
                className="w-full min-w-[580px] h-auto select-none rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800"
              >
                {renderSchematicConnections()}

                {/* Nodes */}
                {circuit.nodes.map((node) => {
                  const isRed = redNode === node.id;
                  const isBlack = blackNode === node.id;
                  return (
                    <g
                      key={node.id}
                      onClick={() => handleNodeClick(node.id)}
                      className="cursor-pointer group"
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isRed || isBlack ? 18 : 14}
                        className={`transition-all ${
                          isRed && isBlack
                            ? 'fill-purple-500/30 stroke-purple-500'
                            : isRed
                              ? 'fill-rose-500/25 stroke-rose-500'
                              : isBlack
                                ? 'fill-slate-700/30 stroke-slate-800 dark:stroke-slate-200'
                                : 'fill-white dark:fill-slate-900 stroke-sky-500 group-hover:fill-sky-500/20'
                        }`}
                        strokeWidth={isRed || isBlack ? 3 : 2}
                      />
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={4.5}
                        className={
                          isRed
                            ? 'fill-rose-500'
                            : isBlack
                              ? 'fill-slate-800 dark:fill-slate-100'
                              : 'fill-sky-500'
                        }
                      />
                      <text
                        x={node.x}
                        y={node.y - 22}
                        textAnchor="middle"
                        className="fill-slate-800 dark:fill-slate-100 text-[11px] font-extrabold"
                      >
                        {node.label}
                      </text>
                      {node.subLabel && (
                        <text
                          x={node.x}
                          y={node.y + 30}
                          textAnchor="middle"
                          className="fill-slate-500 dark:fill-slate-400 text-[10px]"
                        >
                          {node.subLabel}
                        </text>
                      )}
                    </g>
                  );
                })}

                {/* Red probe graphic */}
                <g pointerEvents="none">
                  <line
                    x1={redPos.x + 12}
                    y1={redPos.y - 12}
                    x2={redPos.x + 34}
                    y2={redPos.y - 42}
                    stroke="#f43f5e"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <circle cx={redPos.x + 34} cy={redPos.y - 42} r="5" fill="#f43f5e" />
                </g>

                {/* Black probe graphic */}
                <g pointerEvents="none">
                  <line
                    x1={blackPos.x - 12}
                    y1={blackPos.y - 12}
                    x2={blackPos.x - 34}
                    y2={blackPos.y - 42}
                    stroke="#64748b"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                  <circle cx={blackPos.x - 34} cy={blackPos.y - 42} r="5" fill="#475569" />
                </g>
              </svg>
            </div>

            {/* Quick node buttons */}
            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
                Быстрая перестановка ({activeProbe === 'red' ? 'Красный щуп +' : 'Чёрный щуп -'}):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {circuit.nodes.map((node) => {
                  const selected =
                    activeProbe === 'red' ? redNode === node.id : blackNode === node.id;
                  return (
                    <button
                      key={node.id}
                      type="button"
                      onClick={() => handleNodeClick(node.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                        selected
                          ? activeProbe === 'red'
                            ? 'bg-rose-500 text-white border-rose-500'
                            : 'bg-slate-800 text-white dark:bg-slate-100 dark:text-slate-900 border-slate-700'
                          : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-sky-500'
                      }`}
                    >
                      {node.id}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Right column: Virtual Multimeter & Scenarios */}
        <div className="space-y-4">
          {/* Multimeter body */}
          <div className="bg-slate-900 text-slate-100 border-2 border-slate-700 rounded-2xl p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Цифровой мультиметр AUTO-DMM
              </span>
              <button
                type="button"
                onClick={() => setSoundEnabled((v) => !v)}
                className={`p-1.5 rounded-lg border text-xs flex items-center gap-1 cursor-pointer ${
                  soundEnabled
                    ? 'border-emerald-500/40 text-emerald-400 bg-emerald-500/10'
                    : 'border-slate-700 text-slate-400'
                }`}
                title="Звук прозвонки"
              >
                <Volume2 className="w-3.5 h-3.5" />
                {soundEnabled ? 'Звук ВКЛ' : 'Без звука'}
              </button>
            </div>

            {/* LCD screen */}
            <div
              className={`rounded-xl p-4 border-2 font-mono transition-colors ${
                powerWarning
                  ? 'bg-rose-950/80 border-rose-500 text-rose-200'
                  : isBeeping
                    ? 'bg-emerald-950/90 border-emerald-400 text-emerald-300'
                    : 'bg-[#1a2e22] border-slate-700 text-emerald-300'
              }`}
            >
              <div className="flex items-baseline justify-between">
                <span className="text-4xl font-extrabold tracking-tight">
                  {meterDisplay.main}
                </span>
                <span className="text-sm font-bold opacity-90">{meterDisplay.unit}</span>
              </div>
              <div className="text-xs mt-2 opacity-80">{meterDisplay.sub}</div>
            </div>

            {powerWarning && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/20 border border-rose-500/50 text-xs text-rose-200">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                <span>
                  <strong>Отключите питание перед замером Ом!</strong> Переведите тумблер
                  зажигания в <strong>OFF</strong>, иначе мультиметр сгорит или соврёт из-за
                  встречного напряжения.
                </span>
              </div>
            )}

            {/* Mode buttons */}
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: 'dcv', label: 'DCV (В)' },
                  { id: 'mv', label: 'мВ (Voltage Drop)' },
                  { id: 'ohm', label: 'Ω (Ом)' },
                  { id: 'continuity', label: 'Прозвонка (писк)' },
                ] as { id: MeterMode; label: string }[]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMeterMode(m.id)}
                  className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    meterMode === m.id
                      ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                      : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs pt-1">
              <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700">
                <span className="text-rose-400 font-bold">Красный (+):</span>{' '}
                <span className="font-mono">{redNode}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-800/80 border border-slate-700">
                <span className="text-slate-300 font-bold">Чёрный (-):</span>{' '}
                <span className="font-mono">{blackNode}</span>
              </div>
            </div>
          </div>

          {/* Scenario selector OR Guess panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-3">
            {hiddenMode ? (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-amber-500 font-bold text-sm">
                    <HelpCircle className="w-4 h-4" />
                    Режим «Угадай поломку»
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setHiddenMode(false);
                      setGuessFeedback(null);
                    }}
                    className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Выйти
                  </button>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  В схеме зашита случайная неисправность. Сделайте замеры и выберите свой вердикт:
                </p>
                <div className="space-y-1.5">
                  {SCENARIOS.map((s) => (
                    <label
                      key={s.id}
                      className={`flex items-center gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-colors ${
                        guess === s.id
                          ? 'bg-amber-500/10 border-amber-500 font-bold'
                          : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <input
                        type="radio"
                        name="probe-guess"
                        checked={guess === s.id}
                        onChange={() => setGuess(s.id)}
                      />
                      <span>{s.title}</span>
                    </label>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={checkGuess}
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-sm transition-colors cursor-pointer"
                >
                  Проверить гипотезу (+45 XP)
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sm">Состояние схемы (сценарий)</h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    Открыто миссий: {state.completedMissions.filter((m) => m.startsWith('probe-')).length}/5
                  </span>
                </div>
                <div className="space-y-1.5">
                  {SCENARIOS.map((s) => {
                    const active = scenario === s.id;
                    const solved = state.completedMissions.includes(`probe-${s.id}`);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setScenario(s.id);
                          setGuessFeedback(null);
                        }}
                        className={`w-full text-left p-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-sky-500/10 border-sky-500 text-sky-600 dark:text-sky-400'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold">
                          <span>{s.title}</span>
                          {solved && <Award className="w-3.5 h-3.5 text-emerald-500 shrink-0" />}
                        </div>
                        {active && (
                          <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 font-normal">
                            {s.description}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
                <div className="p-3 rounded-xl bg-sky-500/10 border border-sky-500/25 text-xs text-sky-700 dark:text-sky-300">
                  <strong>Подсказка по текущему замеру:</strong> {circuit.hints[scenario]}
                </div>
              </>
            )}

            {guessFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                  guessFeedback.ok
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{guessFeedback.text}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
