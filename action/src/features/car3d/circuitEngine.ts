export type IgnitionMode = 'OFF' | 'IGN' | 'START' | 'RUN';
export type MultimeterMode = 'VDC' | 'mVDC' | 'OHM' | 'AMP';
export type CameraPreset = 'overview' | 'engine' | 'fusebox' | 'battery' | 'fan' | 'cabin';
export type ToolMode = 'hand' | 'probe-red' | 'probe-black';

export type FuseId = 'F1_MAIN' | 'F2_FAN' | 'F3_FUEL' | 'F4_BCM';
export type RelayId = 'K1_EFI' | 'K2_FAN';
export type ConnectorId = 'ECU' | 'FAN' | 'FUEL_PUMP' | 'BCM' | 'ALTERNATOR';

export type ComponentId =
  | 'BATTERY'
  | 'GND_CHASSIS'
  | 'GND_ENGINE'
  | 'FUSEBOX'
  | 'F1_MAIN'
  | 'F2_FAN'
  | 'F3_FUEL'
  | 'F4_BCM'
  | 'K1_EFI'
  | 'K2_FAN'
  | 'STARTER'
  | 'ALTERNATOR'
  | 'ECU'
  | 'FAN'
  | 'FAN_CONN'
  | 'FUEL_PUMP'
  | 'BCM'
  | 'ENGINE';

export type TestPointId =
  | 'TP_BAT_POS'
  | 'TP_BAT_NEG'
  | 'TP_CHASSIS_GND'
  | 'TP_ENGINE_GND'
  | 'TP_ALT_BPLUS'
  | 'TP_STARTER_30'
  | 'TP_F1_IN'
  | 'TP_F1_OUT'
  | 'TP_F2_IN'
  | 'TP_F2_OUT'
  | 'TP_F3_IN'
  | 'TP_F3_OUT'
  | 'TP_F4_IN'
  | 'TP_F4_OUT'
  | 'TP_K1_30'
  | 'TP_K1_87'
  | 'TP_K2_30'
  | 'TP_K2_87'
  | 'TP_ECU_PWR'
  | 'TP_FAN_IN'
  | 'TP_FAN_MOTOR'
  | 'TP_FUEL_PWR'
  | 'TP_BCM_PWR';

export interface TestPointMeta {
  id: TestPointId;
  label: string;
  shortLabel: string;
  componentId: ComponentId;
  description: string;
}

export const TEST_POINTS: Record<TestPointId, TestPointMeta> = {
  TP_BAT_POS: {
    id: 'TP_BAT_POS',
    label: 'АКБ (+)',
    shortLabel: 'АКБ (+)',
    componentId: 'BATTERY',
    description: 'Положительная клемма АКБ (шина 30)',
  },
  TP_BAT_NEG: {
    id: 'TP_BAT_NEG',
    label: 'АКБ (-) штырь',
    shortLabel: 'АКБ (-)',
    componentId: 'BATTERY',
    description: 'Свинцовый штырь минуса АКБ',
  },
  TP_CHASSIS_GND: {
    id: 'TP_CHASSIS_GND',
    label: 'Масса кузова (G100)',
    shortLabel: 'Масса куз.',
    componentId: 'GND_CHASSIS',
    description: 'Болт крепления минусовой косы на лонжероне',
  },
  TP_ENGINE_GND: {
    id: 'TP_ENGINE_GND',
    label: 'Масса ДВС (G102)',
    shortLabel: 'Масса ДВС',
    componentId: 'GND_ENGINE',
    description: 'Корпус двигателя / косичка массы от кузова на блок',
  },
  TP_ALT_BPLUS: {
    id: 'TP_ALT_BPLUS',
    label: 'Генератор B+',
    shortLabel: 'Ген. B+',
    componentId: 'ALTERNATOR',
    description: 'Силовой выход B+ генератора (зарядка 14.3 В)',
  },
  TP_STARTER_30: {
    id: 'TP_STARTER_30',
    label: 'Стартер (кл. 30)',
    shortLabel: 'Стартер 30',
    componentId: 'STARTER',
    description: 'Силовая гайка стартера от плюса АКБ',
  },
  TP_F1_IN: {
    id: 'TP_F1_IN',
    label: 'F1 MAIN (вход)',
    shortLabel: 'F1 IN',
    componentId: 'F1_MAIN',
    description: 'Входная ножка главного предохранителя ЭБУ (30 А)',
  },
  TP_F1_OUT: {
    id: 'TP_F1_OUT',
    label: 'F1 MAIN (выход)',
    shortLabel: 'F1 OUT',
    componentId: 'F1_MAIN',
    description: 'Выходная ножка предохранителя F1 к реле K1',
  },
  TP_F2_IN: {
    id: 'TP_F2_IN',
    label: 'F2 FAN (вход)',
    shortLabel: 'F2 IN',
    componentId: 'F2_FAN',
    description: 'Входная ножка предохранителя вентилятора (30 А)',
  },
  TP_F2_OUT: {
    id: 'TP_F2_OUT',
    label: 'F2 FAN (выход)',
    shortLabel: 'F2 OUT',
    componentId: 'F2_FAN',
    description: 'Выходная ножка предохранителя F2 к реле K2',
  },
  TP_F3_IN: {
    id: 'TP_F3_IN',
    label: 'F3 FUEL (вход)',
    shortLabel: 'F3 IN',
    componentId: 'F3_FUEL',
    description: 'Вход предохранителя топливного насоса (15 А)',
  },
  TP_F3_OUT: {
    id: 'TP_F3_OUT',
    label: 'F3 FUEL (выход)',
    shortLabel: 'F3 OUT',
    componentId: 'F3_FUEL',
    description: 'Выход предохранителя F3 на линию насоса',
  },
  TP_F4_IN: {
    id: 'TP_F4_IN',
    label: 'F4 BCM (вход)',
    shortLabel: 'F4 IN',
    componentId: 'F4_BCM',
    description: 'Вход предохранителя салонного BCM (15 А, постоянный +)',
  },
  TP_F4_OUT: {
    id: 'TP_F4_OUT',
    label: 'F4 BCM (выход)',
    shortLabel: 'F4 OUT',
    componentId: 'F4_BCM',
    description: 'Выход предохранителя F4 (измеряй мВ от F4 IN!)',
  },
  TP_K1_30: {
    id: 'TP_K1_30',
    label: 'Реле K1 EFI (конт. 30)',
    shortLabel: 'K1 (30)',
    componentId: 'K1_EFI',
    description: 'Силовой вход главного реле K1',
  },
  TP_K1_87: {
    id: 'TP_K1_87',
    label: 'Реле K1 EFI (конт. 87)',
    shortLabel: 'K1 (87)',
    componentId: 'K1_EFI',
    description: 'Выход главного реле K1 к ЭБУ и форсункам',
  },
  TP_K2_30: {
    id: 'TP_K2_30',
    label: 'Реле K2 FAN (конт. 30)',
    shortLabel: 'K2 (30)',
    componentId: 'K2_FAN',
    description: 'Силовой вход реле вентилятора K2',
  },
  TP_K2_87: {
    id: 'TP_K2_87',
    label: 'Реле K2 FAN (конт. 87)',
    shortLabel: 'K2 (87)',
    componentId: 'K2_FAN',
    description: 'Выход реле K2 на жгут вентилятора',
  },
  TP_ECU_PWR: {
    id: 'TP_ECU_PWR',
    label: 'ЭБУ (пин питания)',
    shortLabel: 'ЭБУ +12V',
    componentId: 'ECU',
    description: 'Контакт питания на разъёме блока управления двигателем',
  },
  TP_FAN_IN: {
    id: 'TP_FAN_IN',
    label: 'Фишка вентилятора (до разъёма)',
    shortLabel: 'Фан IN',
    componentId: 'FAN_CONN',
    description: 'Плюсовой провод жгута на входе в разъём вентилятора',
  },
  TP_FAN_MOTOR: {
    id: 'TP_FAN_MOTOR',
    label: 'Мотор вентилятора (после фишки)',
    shortLabel: 'Фан мотор',
    componentId: 'FAN',
    description: 'Плюсовой вывод внутри мотора вентилятора (после фишки)',
  },
  TP_FUEL_PWR: {
    id: 'TP_FUEL_PWR',
    label: 'Топливный насос (+)',
    shortLabel: 'Насос +12V',
    componentId: 'FUEL_PUMP',
    description: 'Питание на разъёме модуля бензонасоса в баке',
  },
  TP_BCM_PWR: {
    id: 'TP_BCM_PWR',
    label: 'Блок BCM (+30)',
    shortLabel: 'BCM +30',
    componentId: 'BCM',
    description: 'Постоянное питание салонного блока BCM',
  },
};

export interface FuseState {
  inserted: boolean;
  blown: boolean;
  ratingA: number;
  shuntOhm: number;
  label: string;
}

export interface RelayState {
  inserted: boolean;
  faultyContacts: boolean;
  label: string;
}

export interface ConnectorState {
  connected: boolean;
  oxidized: boolean;
  label: string;
}

export interface CarHardwareState {
  ignition: IgnitionMode;
  headlightsOn: boolean;
  fanTestOn: boolean;
  sleepMode: boolean;
  hoodOpen: boolean;
  fuseLidOpen: boolean;
  xrayMode: boolean;
  thermalMode: boolean;
  showCurrentFlow: boolean;
  batteryNegConnected: boolean;
  chassisGroundOxidized: boolean;
  engineGroundOxidized: boolean;
  fuses: Record<FuseId, FuseState>;
  relays: Record<RelayId, RelayState>;
  connectors: Record<ConnectorId, ConnectorState>;
  bcmAwakeFault: boolean;
}

export interface BranchCurrents {
  batteryTotalA: number;
  starterA: number;
  ecuA: number;
  fanA: number;
  fuelPumpA: number;
  headlightsA: number;
  bcmA: number;
  alternatorA: number;
}

export interface MultimeterReading {
  value: number | null;
  text: string;
  unit: string;
  warning?: string;
}

export interface CircuitSolution {
  nodeVoltages: Record<TestPointId, number>;
  currents: BranchCurrents;
  starterActive: boolean;
  starterRpm: number;
  ecuAlive: boolean;
  fuelPumpRunning: boolean;
  fanRunning: boolean;
  headlightsLit: boolean;
  engineRunning: boolean;
  engineRpm: number;
  dashCheckLamp: boolean;
  dashBatteryLamp: boolean;
  batteryVoltage: number;
  hotspots: Partial<Record<ComponentId, number>>;
}

export interface MissionCheckItem {
  text: string;
  ok: boolean;
}

export type MissionId =
  | 'free'
  | 'm1-engine-ground'
  | 'm2-fuel-fuse'
  | 'm3-fan-corrosion'
  | 'm4-parasitic-bcm'
  | 'm5-efi-relay';

export interface RepairMission {
  id: MissionId;
  title: string;
  badge: string;
  symptom: string;
  hint: string;
  rewardXp: number;
  defaultCamera: CameraPreset;
  initialState: CarHardwareState;
  checkSolved: (state: CarHardwareState, sol: CircuitSolution) => {
    solved: boolean;
    checklist: MissionCheckItem[];
  };
}

export function createHealthyState(): CarHardwareState {
  return {
    ignition: 'OFF',
    headlightsOn: false,
    fanTestOn: false,
    sleepMode: false,
    hoodOpen: true,
    fuseLidOpen: true,
    xrayMode: false,
    thermalMode: false,
    showCurrentFlow: true,
    batteryNegConnected: true,
    chassisGroundOxidized: false,
    engineGroundOxidized: false,
    fuses: {
      F1_MAIN: { inserted: true, blown: false, ratingA: 30, shuntOhm: 0.0025, label: 'F1 Главный / ЭБУ (30A)' },
      F2_FAN: { inserted: true, blown: false, ratingA: 30, shuntOhm: 0.0025, label: 'F2 Вентилятор (30A)' },
      F3_FUEL: { inserted: true, blown: false, ratingA: 15, shuntOhm: 0.0055, label: 'F3 Бензонасос (15A)' },
      F4_BCM: { inserted: true, blown: false, ratingA: 15, shuntOhm: 0.0055, label: 'F4 Салон / BCM (15A)' },
    },
    relays: {
      K1_EFI: { inserted: true, faultyContacts: false, label: 'K1 Главное реле ЭБУ' },
      K2_FAN: { inserted: true, faultyContacts: false, label: 'K2 Реле вентилятора' },
    },
    connectors: {
      ECU: { connected: true, oxidized: false, label: 'Разъём ЭБУ' },
      FAN: { connected: true, oxidized: false, label: 'Фишка вентилятора' },
      FUEL_PUMP: { connected: true, oxidized: false, label: 'Фишка бензонасоса' },
      BCM: { connected: true, oxidized: false, label: 'Разъём BCM' },
      ALTERNATOR: { connected: true, oxidized: false, label: 'Фишка B+ генератора' },
    },
    bcmAwakeFault: false,
  };
}

export const REPAIR_MISSIONS: RepairMission[] = [
  {
    id: 'free',
    title: 'Свободный 3D-стенд',
    badge: 'Sandbox',
    symptom: 'Полностью исправный автомобиль. Вынимайте преды, снимайте массу, включайте X-Ray и замеряйте любые цепи щупами.',
    hint: 'Попробуйте повернуть ключ в START, включить фары, активировать тест вентилятора или создать неисправность вручную в инспекторе.',
    rewardXp: 0,
    defaultCamera: 'overview',
    initialState: createHealthyState(),
    checkSolved: () => ({
      solved: true,
      checklist: [{ text: 'Режим свободной лаборатории активен', ok: true }],
    }),
  },
  {
    id: 'm1-engine-ground',
    title: '1. Стартер еле крутит',
    badge: 'Кейс 1',
    symptom: '«Купил новый аккумулятор, а при повороте ключа на START стартер еле проворачивает мотор, напряжение на самом двигателе скачет».',
    hint: 'Поставьте чёрный щуп COM на АКБ (-), а красный на массу ДВС (G102). Включите зажигание в START и посмотрите падение напряжения ΔU!',
    rewardXp: 90,
    defaultCamera: 'battery',
    initialState: {
      ...createHealthyState(),
      engineGroundOxidized: true,
      ignition: 'IGN',
    },
    checkSolved: (state, sol) => ({
      solved: !state.engineGroundOxidized && sol.engineRunning,
      checklist: [
        { text: 'Зачищена окисленная косичка массы ДВС (G102)', ok: !state.engineGroundOxidized },
        { text: 'Двигатель уверенно запущен (START → RUN)', ok: sol.engineRunning },
      ],
    }),
  },
  {
    id: 'm2-fuel-fuse',
    title: '2. Крутит, но не схватывает',
    badge: 'Кейс 2',
    symptom: '«Стартер крутит бодро, искра есть, ошибок по связи с ЭБУ нет, но машина не заводится — не слышно жужжания бензонасоса».',
    hint: 'Откройте крышку блока предохранителей, выберите красный щуп и проверьте напряжение на входе и выходе F3 FUEL при ключе в IGN/START.',
    rewardXp: 90,
    defaultCamera: 'fusebox',
    initialState: {
      ...createHealthyState(),
      ignition: 'IGN',
      fuses: {
        ...createHealthyState().fuses,
        F3_FUEL: { inserted: true, blown: true, ratingA: 15, shuntOhm: 0.0055, label: 'F3 Бензонасос (15A)' },
      },
    },
    checkSolved: (state, sol) => ({
      solved: !state.fuses.F3_FUEL.blown && state.fuses.F3_FUEL.inserted && sol.engineRunning,
      checklist: [
        { text: 'Заменён и установлен предохранитель F3 (15A)', ok: !state.fuses.F3_FUEL.blown && state.fuses.F3_FUEL.inserted },
        { text: 'Давление топлива восстановлено, двигатель заведён', ok: sol.engineRunning },
      ],
    }),
  },
  {
    id: 'm3-fan-corrosion',
    title: '3. Кипит, вентилятор молчит',
    badge: 'Кейс 3',
    symptom: '«В пробке температура ползёт в красную зону, вентилятор радиатора не вращается даже при принудительном тесте со сканера».',
    hint: 'Включите «Тест вентилятора» и проверьте напряжение до фишки вентилятора (Фан IN) и на самом моторе (Фан мотор).',
    rewardXp: 100,
    defaultCamera: 'fan',
    initialState: {
      ...createHealthyState(),
      ignition: 'IGN',
      fanTestOn: true,
      connectors: {
        ...createHealthyState().connectors,
        FAN: { connected: true, oxidized: true, label: 'Фишка вентилятора' },
      },
    },
    checkSolved: (state, sol) => ({
      solved: !state.connectors.FAN.oxidized && state.connectors.FAN.connected && sol.fanRunning,
      checklist: [
        { text: 'Очищена окисленная фишка вентилятора и зафиксирована', ok: !state.connectors.FAN.oxidized && state.connectors.FAN.connected },
        { text: 'Крыльчатка вентилятора вращается при тесте', ok: sol.fanRunning },
      ],
    }),
  },
  {
    id: 'm4-parasitic-bcm',
    title: '4. Утечка тока в покое',
    badge: 'Кейс 4',
    symptom: '«Новый аккумулятор высаживается в ноль за 2 ночи стоянки. Машина закрыта и должна спать, но ток покоя > 400 мА».',
    hint: 'Переключите мультиметр в режим mV DC. Промерьте падение в милливольтах прямо по ножкам предохранителей F1..F4 (красный на IN, чёрный на OUT), не снимая их!',
    rewardXp: 120,
    defaultCamera: 'overview',
    initialState: {
      ...createHealthyState(),
      ignition: 'OFF',
      sleepMode: true,
      xrayMode: true,
      bcmAwakeFault: true,
    },
    checkSolved: (state, sol) => ({
      solved:
        !state.bcmAwakeFault &&
        state.batteryNegConnected &&
        state.fuses.F4_BCM.inserted &&
        sol.currents.batteryTotalA < 0.05,
      checklist: [
        { text: 'Найдена цепь утечки на F4 и удалён нештатный трекер на BCM', ok: !state.bcmAwakeFault },
        { text: 'Клемма АКБ и F4 установлены, ток покоя < 50 мА', ok: state.batteryNegConnected && state.fuses.F4_BCM.inserted && sol.currents.batteryTotalA < 0.05 },
      ],
    }),
  },
  {
    id: 'm5-efi-relay',
    title: '5. Нет связи с ЭБУ',
    badge: 'Кейс 5',
    symptom: '«При включении зажигания (IGN) не загорается Check Engine, сканер не видит ЭБУ двигателя. Предохранитель F1 при этом целый».',
    hint: 'Откройте блок предов и проверьте реле K1 EFI: есть ли 12 В на контакте 30, и уходит ли напряжение на контакт 87 и к ЭБУ.',
    rewardXp: 110,
    defaultCamera: 'fusebox',
    initialState: {
      ...createHealthyState(),
      ignition: 'IGN',
      relays: {
        ...createHealthyState().relays,
        K1_EFI: { inserted: true, faultyContacts: true, label: 'K1 Главное реле ЭБУ' },
      },
    },
    checkSolved: (state, sol) => ({
      solved: !state.relays.K1_EFI.faultyContacts && state.relays.K1_EFI.inserted && sol.ecuAlive && sol.engineRunning,
      checklist: [
        { text: 'Заменено неисправное главное реле K1 EFI', ok: !state.relays.K1_EFI.faultyContacts && state.relays.K1_EFI.inserted },
        { text: 'ЭБУ вышел на связь и двигатель запущен', ok: sol.ecuAlive && sol.engineRunning },
      ],
    }),
  },
];

// ---- Linear DC Nodal Analysis Solver ----

const ALL_NODES: TestPointId[] = Object.keys(TEST_POINTS) as TestPointId[];

interface ConductanceEdge {
  a: number;
  b: number;
  g: number; // Siemens (1 / Ohm)
}

function solveLinearSystem(n: number, A: number[][], b: number[]): number[] {
  const mat = A.map((row, i) => [...row, b[i]]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(mat[col][col]);
    for (let r = col + 1; r < n; r++) {
      const val = Math.abs(mat[r][col]);
      if (val > maxVal) {
        maxVal = val;
        pivotRow = r;
      }
    }
    if (pivotRow !== col) {
      const tmp = mat[col];
      mat[col] = mat[pivotRow];
      mat[pivotRow] = tmp;
    }

    const pivot = mat[col][col];
    if (Math.abs(pivot) < 1e-12) continue;

    for (let j = col; j <= n; j++) {
      mat[col][j] /= pivot;
    }
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = mat[r][col];
      if (Math.abs(factor) < 1e-15) continue;
      for (let j = col; j <= n; j++) {
        mat[r][j] -= factor * mat[col][j];
      }
    }
  }

  return mat.map((row) => (Number.isFinite(row[n]) ? row[n] : 0));
}

function runNodalPass(
  state: CarHardwareState,
  alternatorCharging: boolean
): { voltages: Record<TestPointId, number>; edges: ConductanceEdge[] } {
  const idx = new Map<TestPointId, number>();
  ALL_NODES.forEach((id, i) => idx.set(id, i));
  const n = ALL_NODES.length;

  const G = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const I = new Array<number>(n).fill(0);
  const edges: ConductanceEdge[] = [];

  const addRes = (aId: TestPointId, bId: TestPointId, ohm: number) => {
    const a = idx.get(aId)!;
    const b = idx.get(bId)!;
    const g = 1 / Math.max(ohm, 1e-5);
    G[a][a] += g;
    G[b][b] += g;
    G[a][b] -= g;
    G[b][a] -= g;
    edges.push({ a, b, g });
  };

  const addResToRef = (nodeId: TestPointId, ohm: number) => {
    const a = idx.get(nodeId)!;
    const g = 1 / Math.max(ohm, 1e-5);
    G[a][a] += g;
  };

  // Tiny leakage conductance on every node prevents singular matrix when branches open
  for (let i = 0; i < n; i++) {
    G[i][i] += 1e-9;
  }

  // Reference (0 V) is the battery cell negative chemistry; TP_BAT_NEG sits directly on the post
  addResToRef('TP_BAT_NEG', 0.0002);

  // Battery Norton equivalent: 12.6 V in series with 0.015 Ohm -> I_sc = 12.6 / 0.015 to TP_BAT_POS
  const batV = 12.6;
  const batR = 0.015;
  const batPosIdx = idx.get('TP_BAT_POS')!;
  G[batPosIdx][batPosIdx] += 1 / batR;
  I[batPosIdx] += batV / batR;

  // Negative clamp -> Chassis ground
  if (state.batteryNegConnected) {
    addRes('TP_BAT_NEG', 'TP_CHASSIS_GND', state.chassisGroundOxidized ? 0.35 : 0.0012);
  }

  // Chassis ground -> Engine block ground strap
  addRes('TP_CHASSIS_GND', 'TP_ENGINE_GND', state.engineGroundOxidized ? 0.65 : 0.0015);

  // Bus bars from Battery (+)
  addRes('TP_BAT_POS', 'TP_F1_IN', 0.006);
  addRes('TP_BAT_POS', 'TP_F2_IN', 0.006);
  addRes('TP_BAT_POS', 'TP_F3_IN', 0.007);
  addRes('TP_BAT_POS', 'TP_F4_IN', 0.007);
  addRes('TP_BAT_POS', 'TP_STARTER_30', 0.004);
  addRes('TP_BAT_POS', 'TP_ALT_BPLUS', state.connectors.ALTERNATOR.connected ? 0.008 : 1e8);

  // Alternator charging source when engine runs
  if (alternatorCharging && state.connectors.ALTERNATOR.connected) {
    const altIdx = idx.get('TP_ALT_BPLUS')!;
    const engIdx = idx.get('TP_ENGINE_GND')!;
    const gAlt = 1 / 0.025; // Norton charging source referenced to alternator case (engine gnd)
    const vAlt = 14.35;
    G[altIdx][altIdx] += gAlt;
    G[engIdx][engIdx] += gAlt;
    G[altIdx][engIdx] -= gAlt;
    G[engIdx][altIdx] -= gAlt;
    I[altIdx] += vAlt * gAlt;
    I[engIdx] -= vAlt * gAlt;
  }

  // Fuses F1..F4
  const addFuse = (f: FuseState, inNode: TestPointId, outNode: TestPointId) => {
    if (f.inserted && !f.blown) {
      addRes(inNode, outNode, f.shuntOhm);
    }
  };
  addFuse(state.fuses.F1_MAIN, 'TP_F1_IN', 'TP_F1_OUT');
  addFuse(state.fuses.F2_FAN, 'TP_F2_IN', 'TP_F2_OUT');
  addFuse(state.fuses.F3_FUEL, 'TP_F3_IN', 'TP_F3_OUT');
  addFuse(state.fuses.F4_BCM, 'TP_F4_IN', 'TP_F4_OUT');

  // Fuse outputs -> Relay 30 & Loads
  addRes('TP_F1_OUT', 'TP_K1_30', 0.008);
  addRes('TP_F2_OUT', 'TP_K2_30', 0.008);
  addRes('TP_F4_OUT', 'TP_BCM_PWR', state.connectors.BCM.connected ? 0.02 : 1e8);

  const ignActive = state.ignition === 'IGN' || state.ignition === 'START' || state.ignition === 'RUN';

  // Relay K1 (EFI Main) closes when ignition is ON and F1 has voltage
  if (ignActive && state.relays.K1_EFI.inserted && !state.relays.K1_EFI.faultyContacts) {
    addRes('TP_K1_30', 'TP_K1_87', 0.015);
  }
  addRes('TP_K1_87', 'TP_ECU_PWR', state.connectors.ECU.connected ? 0.02 : 1e8);

  // ECU load (to Engine Ground)
  if (state.connectors.ECU.connected) {
    addRes('TP_ECU_PWR', 'TP_ENGINE_GND', ignActive ? 5.2 : 1500);
  }

  // Fuel pump powered when F3 is ok AND ECU/IGN commands pump (simplified: IGN/START/RUN + K1 output alive or direct F3 path gated by ign)
  const k1AliveRough = ignActive && state.relays.K1_EFI.inserted && !state.relays.K1_EFI.faultyContacts && state.fuses.F1_MAIN.inserted && !state.fuses.F1_MAIN.blown;
  if (ignActive && k1AliveRough && state.connectors.ECU.connected) {
    addRes('TP_F3_OUT', 'TP_FUEL_PWR', 0.04);
  }
  if (state.connectors.FUEL_PUMP.connected) {
    addRes('TP_FUEL_PWR', 'TP_CHASSIS_GND', state.connectors.FUEL_PUMP.oxidized ? 18 : 2.1); // ~6A pump
  }

  // Fan relay K2 closes when fanTestOn or running hot & IGN active
  if (ignActive && state.fanTestOn && state.relays.K2_FAN.inserted && !state.relays.K2_FAN.faultyContacts) {
    addRes('TP_K2_30', 'TP_K2_87', 0.015);
  }
  addRes('TP_K2_87', 'TP_FAN_IN', 0.02);

  // Fan connector (can be unplugged or oxidized!)
  if (state.connectors.FAN.connected) {
    addRes('TP_FAN_IN', 'TP_FAN_MOTOR', state.connectors.FAN.oxidized ? 18 : 0.015);
  }
  addRes('TP_FAN_MOTOR', 'TP_CHASSIS_GND', 0.95); // ~12A cooling fan

  // Starter motor (during START, engages between TP_STARTER_30 and TP_ENGINE_GND)
  if (state.ignition === 'START') {
    addRes('TP_STARTER_30', 'TP_ENGINE_GND', 0.075);
  }

  // BCM + headlights + parasitic draw
  if (state.connectors.BCM.connected) {
    // Normal sleep draw ~18 mA (700 Ohm); awake IGN ~1.2 A (10.5 Ohm); parasitic tracker fault ~420 mA (30 Ohm)
    let rBcm = state.sleepMode && state.ignition === 'OFF' ? 700 : 12;
    if (state.bcmAwakeFault) {
      rBcm = 29.5; // ~0.425 A draw -> 2.34 mV drop across 5.5 mOhm F4 shunt
    }
    addRes('TP_BCM_PWR', 'TP_CHASSIS_GND', rBcm);

    if (state.headlightsOn) {
      // 2 x 55W headlights (~9.2 A) fed from BCM/F4 bus for clean visual feedback
      addRes('TP_BCM_PWR', 'TP_CHASSIS_GND', 1.38);
    }
  }

  const solVec = solveLinearSystem(n, G, I);
  const voltages = {} as Record<TestPointId, number>;
  ALL_NODES.forEach((id, i) => {
    voltages[id] = solVec[i];
  });

  return { voltages, edges };
}

export function solveCarCircuit(state: CarHardwareState): CircuitSolution {
  // Pass 1: battery only
  const pass1 = runNodalPass(state, false);
  const v1 = pass1.voltages;

  const ecuSupply1 = v1.TP_ECU_PWR - v1.TP_ENGINE_GND;
  const ecuAlive1 =
    (state.ignition === 'IGN' || state.ignition === 'START' || state.ignition === 'RUN') &&
    state.connectors.ECU.connected &&
    ecuSupply1 > 8.5;

  const starterDrop1 = v1.TP_STARTER_30 - v1.TP_ENGINE_GND;
  const starterActive = state.ignition === 'START' && starterDrop1 > 1.5;
  const starterRpm = starterActive ? Math.min(320, Math.round(starterDrop1 * 29)) : 0;

  const fuelDrop1 = v1.TP_FUEL_PWR - v1.TP_CHASSIS_GND;
  const fuelPumpRunning1 = ecuAlive1 && state.connectors.FUEL_PUMP.connected && fuelDrop1 > 8.5;

  // Engine catches if starter spins >= 160 RPM with alive ECU and alive Fuel Pump, OR already in RUN with both alive
  const canSustainRun = ecuAlive1 && fuelPumpRunning1;
  const engineRunning =
    (state.ignition === 'RUN' && canSustainRun) ||
    (state.ignition === 'START' && starterRpm >= 160 && canSustainRun);

  // Pass 2: if engineRunning and alternator connected, include alternator 14.35 V back-feed
  const finalPass = engineRunning ? runNodalPass(state, true) : pass1;
  const v = finalPass.voltages;

  const safeDiff = (a: TestPointId, b: TestPointId) => v[a] - v[b];

  const ecuSupply = safeDiff('TP_ECU_PWR', 'TP_ENGINE_GND');
  const ecuAlive =
    (state.ignition === 'IGN' || state.ignition === 'START' || state.ignition === 'RUN') &&
    state.connectors.ECU.connected &&
    ecuSupply > 8.5;

  const fuelDrop = safeDiff('TP_FUEL_PWR', 'TP_CHASSIS_GND');
  const fuelPumpRunning = ecuAlive && state.connectors.FUEL_PUMP.connected && fuelDrop > 8.5;
  const fuelA = state.connectors.FUEL_PUMP.connected
    ? Math.max(0, fuelDrop / (state.connectors.FUEL_PUMP.oxidized ? 18 : 2.1))
    : 0;

  const fanDrop = safeDiff('TP_FAN_MOTOR', 'TP_CHASSIS_GND');
  const fanRunning = fanDrop > 8.0;
  const fanA = Math.max(0, fanDrop / 0.95);

  const starterA = state.ignition === 'START' ? Math.max(0, safeDiff('TP_STARTER_30', 'TP_ENGINE_GND') / 0.075) : 0;
  const ecuA = state.connectors.ECU.connected
    ? Math.max(0, ecuSupply / ((state.ignition !== 'OFF') ? 5.2 : 1500))
    : 0;

  const bcmDrop = Math.max(0, safeDiff('TP_BCM_PWR', 'TP_CHASSIS_GND'));
  const headlightsLit = state.headlightsOn && state.connectors.BCM.connected && bcmDrop > 8.5;
  const headlightsA = headlightsLit ? bcmDrop / 1.38 : 0;
  const bcmA = state.connectors.BCM.connected
    ? bcmDrop / (state.bcmAwakeFault ? 29.5 : state.sleepMode && state.ignition === 'OFF' ? 700 : 12)
    : 0;

  const chassisReturnA = state.batteryNegConnected
    ? Math.max(0, (v.TP_CHASSIS_GND - v.TP_BAT_NEG) / (state.chassisGroundOxidized ? 0.35 : 0.0012))
    : 0;

  const altA =
    engineRunning && state.connectors.ALTERNATOR.connected
      ? Math.max(0, (14.35 - (v.TP_ALT_BPLUS - v.TP_ENGINE_GND)) / 0.025)
      : 0;

  const batteryVoltage = v.TP_BAT_POS - v.TP_BAT_NEG;

  const rChassis = state.chassisGroundOxidized ? 0.35 : 0.0012;
  const rEngineGnd = state.engineGroundOxidized ? 0.65 : 0.0015;
  const engineGndA = Math.abs(v.TP_ENGINE_GND - v.TP_CHASSIS_GND) / rEngineGnd;
  const rFanConn = state.connectors.FAN.oxidized ? 18 : 0.015;
  const fanDropIn = Math.max(0, v.TP_FAN_IN - v.TP_FAN_MOTOR);
  const fanConnHeat = state.connectors.FAN.connected ? (fanDropIn * fanDropIn) / rFanConn : 0;

  const hotspots: Partial<Record<ComponentId, number>> = {
    GND_CHASSIS: Number((chassisReturnA * chassisReturnA * rChassis).toFixed(2)),
    GND_ENGINE: Number((engineGndA * engineGndA * rEngineGnd).toFixed(2)),
    FAN_CONN: Number(fanConnHeat.toFixed(2)),
    STARTER: state.ignition === 'START' ? Number((starterA * 1.4).toFixed(1)) : 0,
    ENGINE: engineRunning ? 28 : 0,
    ALTERNATOR: engineRunning && state.connectors.ALTERNATOR.connected ? 18 : 0,
    BCM: state.bcmAwakeFault ? Number((bcmA * bcmDrop).toFixed(2)) : 0.2,
    F1_MAIN: Number(((ecuA * ecuA) * state.fuses.F1_MAIN.shuntOhm).toFixed(4)),
    F2_FAN: Number(((fanA * fanA) * state.fuses.F2_FAN.shuntOhm).toFixed(4)),
    F3_FUEL: Number(((fuelA * fuelA) * state.fuses.F3_FUEL.shuntOhm).toFixed(4)),
    F4_BCM: Number(((bcmA * bcmA) * state.fuses.F4_BCM.shuntOhm).toFixed(4)),
  };

  return {
    nodeVoltages: v,
    currents: {
      batteryTotalA: chassisReturnA,
      starterA,
      ecuA,
      fanA,
      fuelPumpA: fuelA,
      headlightsA,
      bcmA: bcmA + headlightsA,
      alternatorA: altA,
    },
    starterActive,
    starterRpm,
    ecuAlive,
    fuelPumpRunning,
    fanRunning,
    headlightsLit,
    engineRunning,
    engineRpm: engineRunning ? 820 : starterRpm,
    dashCheckLamp: state.ignition === 'IGN' && ecuAlive,
    dashBatteryLamp: (state.ignition === 'IGN' || (state.ignition === 'RUN' && !state.connectors.ALTERNATOR.connected)) && batteryVoltage > 7,
    batteryVoltage,
    hotspots,
  };
}

export function measureMultimeter(
  state: CarHardwareState,
  sol: CircuitSolution,
  mode: MultimeterMode,
  redProbe: TestPointId,
  blackProbe: TestPointId
): MultimeterReading {
  if (redProbe === blackProbe && mode !== 'AMP') {
    if (mode === 'OHM') return { value: 0.0, text: '0.00', unit: 'Ом' };
    if (mode === 'mVDC') return { value: 0.0, text: '0.00', unit: 'мВ' };
    return { value: 0.0, text: '0.00', unit: 'В' };
  }

  const vDiff = sol.nodeVoltages[redProbe] - sol.nodeVoltages[blackProbe];

  if (mode === 'VDC') {
    const val = Math.abs(vDiff) < 0.005 ? 0 : vDiff;
    return { value: val, text: val.toFixed(2), unit: 'В' };
  }

  if (mode === 'mVDC') {
    const mv = vDiff * 1000;
    const val = Math.abs(mv) < 0.005 ? 0 : mv;
    return { value: val, text: val.toFixed(2), unit: 'мВ' };
  }

  if (mode === 'AMP') {
    // Clamp meter reads the branch current related to redProbe (or total battery negative cable)
    let amps = sol.currents.batteryTotalA;
    if (redProbe.includes('FAN') || redProbe.includes('F2') || redProbe.includes('K2')) {
      amps = sol.currents.fanA;
    } else if (redProbe.includes('FUEL') || redProbe.includes('F3')) {
      amps = sol.currents.fuelPumpA;
    } else if (redProbe.includes('STARTER') || redProbe === 'TP_ENGINE_GND') {
      amps = sol.currents.starterA;
    } else if (redProbe.includes('BCM') || redProbe.includes('F4')) {
      amps = sol.currents.bcmA;
    } else if (redProbe.includes('ALT')) {
      amps = sol.currents.alternatorA;
    } else if (redProbe.includes('ECU') || redProbe.includes('F1') || redProbe.includes('K1')) {
      amps = sol.currents.ecuA;
    }

    if (amps < 1) {
      return { value: amps * 1000, text: Math.round(amps * 1000).toString(), unit: 'мА (клещи)' };
    }
    return { value: amps, text: amps.toFixed(1), unit: 'А (клещи)' };
  }

  // mode === 'OHM'
  const redV = Math.abs(sol.nodeVoltages[redProbe]);
  const blackV = Math.abs(sol.nodeVoltages[blackProbe]);
  const liveHazard =
    Math.abs(vDiff) > 0.25 ||
    (state.batteryNegConnected && (state.ignition !== 'OFF' || redV > 0.5 || blackV > 0.5));

  if (liveHazard) {
    return {
      value: null,
      text: 'ОПАСНО',
      unit: 'U > 0.3 В',
      warning: 'На линии есть напряжение! Снимите клемму АКБ (-) или выдерните пред перед прозвонкой Ω.',
    };
  }

  // Passive Thévenin resistance measurement by injecting 1 A into passive matrix (battery & alternator internal sources removed)
  const idx = new Map<TestPointId, number>();
  ALL_NODES.forEach((id, i) => idx.set(id, i));
  const n = ALL_NODES.length;
  const G = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const I = new Array<number>(n).fill(0);

  const addPassiveRes = (aId: TestPointId, bId: TestPointId, ohm: number) => {
    const a = idx.get(aId)!;
    const b = idx.get(bId)!;
    const g = 1 / Math.max(ohm, 1e-5);
    G[a][a] += g;
    G[b][b] += g;
    G[a][b] -= g;
    G[b][a] -= g;
  };

  for (let i = 0; i < n; i++) G[i][i] += 1e-9;

  if (state.batteryNegConnected) {
    addPassiveRes('TP_BAT_NEG', 'TP_CHASSIS_GND', state.chassisGroundOxidized ? 0.35 : 0.0012);
  }
  addPassiveRes('TP_CHASSIS_GND', 'TP_ENGINE_GND', state.engineGroundOxidized ? 0.65 : 0.0015);
  addPassiveRes('TP_BAT_POS', 'TP_F1_IN', 0.006);
  addPassiveRes('TP_BAT_POS', 'TP_F2_IN', 0.006);
  addPassiveRes('TP_BAT_POS', 'TP_F3_IN', 0.007);
  addPassiveRes('TP_BAT_POS', 'TP_F4_IN', 0.007);
  addPassiveRes('TP_BAT_POS', 'TP_STARTER_30', 0.004);
  if (state.connectors.ALTERNATOR.connected) addPassiveRes('TP_BAT_POS', 'TP_ALT_BPLUS', 0.008);

  if (state.fuses.F1_MAIN.inserted && !state.fuses.F1_MAIN.blown) addPassiveRes('TP_F1_IN', 'TP_F1_OUT', state.fuses.F1_MAIN.shuntOhm);
  if (state.fuses.F2_FAN.inserted && !state.fuses.F2_FAN.blown) addPassiveRes('TP_F2_IN', 'TP_F2_OUT', state.fuses.F2_FAN.shuntOhm);
  if (state.fuses.F3_FUEL.inserted && !state.fuses.F3_FUEL.blown) addPassiveRes('TP_F3_IN', 'TP_F3_OUT', state.fuses.F3_FUEL.shuntOhm);
  if (state.fuses.F4_BCM.inserted && !state.fuses.F4_BCM.blown) addPassiveRes('TP_F4_IN', 'TP_F4_OUT', state.fuses.F4_BCM.shuntOhm);

  addPassiveRes('TP_F1_OUT', 'TP_K1_30', 0.008);
  addPassiveRes('TP_F2_OUT', 'TP_K2_30', 0.008);
  if (state.connectors.BCM.connected) addPassiveRes('TP_F4_OUT', 'TP_BCM_PWR', 0.02);
  if (state.connectors.ECU.connected) addPassiveRes('TP_K1_87', 'TP_ECU_PWR', 0.02);
  addPassiveRes('TP_K2_87', 'TP_FAN_IN', 0.02);
  if (state.connectors.FAN.connected) {
    addPassiveRes('TP_FAN_IN', 'TP_FAN_MOTOR', state.connectors.FAN.oxidized ? 18 : 0.015);
  }
  addPassiveRes('TP_FAN_MOTOR', 'TP_CHASSIS_GND', 0.95);
  if (state.connectors.FUEL_PUMP.connected) {
    addPassiveRes('TP_FUEL_PWR', 'TP_CHASSIS_GND', state.connectors.FUEL_PUMP.oxidized ? 18 : 2.1);
  }

  // Clamp blackProbe heavily to 0V reference and inject 1 A into redProbe
  const bIdx = idx.get(blackProbe)!;
  const rIdx = idx.get(redProbe)!;
  G[bIdx][bIdx] += 1e6;
  I[rIdx] += 1;

  const resVec = solveLinearSystem(n, G, I);
  const rEq = Math.max(0, resVec[rIdx] - resVec[bIdx]);

  if (rEq > 1_000_000) {
    return { value: Infinity, text: 'OL', unit: 'обрыв' };
  }
  if (rEq >= 1000) {
    return { value: rEq, text: (rEq / 1000).toFixed(2), unit: 'кОм' };
  }
  return { value: rEq, text: rEq < 10 ? rEq.toFixed(3) : rEq.toFixed(1), unit: 'Ом' };
}
