export type ConnectorId = '6pin' | '8pin' | 'obd16';
export type ConnectorSide = 'terminal' | 'wire';

export interface ConnectorPreset {
  id: ConnectorId;
  title: string;
  subtitle: string;
  cols: number;
  rows: number;
  wireColors: string[];
  pinNames: string[];
}

export const CONNECTORS: ConnectorPreset[] = [
  {
    id: '6pin',
    title: '6-пиновый разъём',
    subtitle: 'Дроссель / Педаль газа (2×3)',
    cols: 3,
    rows: 2,
    wireColors: ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#64748b'],
    pinNames: ['+5V Ref', 'Sig 1', 'SGND 1', 'Motor +', 'Motor -', 'Sig 2'],
  },
  {
    id: '8pin',
    title: '8-пиновый разъём',
    subtitle: 'Блок фары / Замок двери (2×4)',
    cols: 4,
    rows: 2,
    wireColors: ['#ef4444', '#eab308', '#3b82f6', '#22c55e', '#f97316', '#ec4899', '#8b5cf6', '#334155'],
    pinNames: ['Low Beam', 'High Beam', 'DRL', 'Turn', 'LIN', 'Level', 'Park', 'GND'],
  },
  {
    id: 'obd16',
    title: '16-пиновый OBD-II',
    subtitle: 'Диагностический разъём J1962 (2×8)',
    cols: 8,
    rows: 2,
    wireColors: [
      '#64748b', '#94a3b8', '#64748b', '#1e293b', '#475569', '#2563eb', '#22c55e', '#94a3b8',
      '#64748b', '#94a3b8', '#64748b', '#64748b', '#64748b', '#f59e0b', '#a855f7', '#ef4444',
    ],
    pinNames: [
      'OEM', 'J1850+', 'OEM', 'CGND (4)', 'SGND (5)', 'CAN-H (6)', 'K-Line (7)', 'IGN',
      'OEM', 'J1850-', 'OEM', 'OEM', 'OEM', 'CAN-L (14)', 'L-Line', '+12V BAT (16)',
    ],
  },
];

export interface MirrorQuestion {
  connectorId: ConnectorId;
  schemeSide: ConnectorSide;
  viewSide: ConnectorSide;
  targetPin: number;
}

export function getPinNumberAt(
  cols: number,
  rowIdx: number,
  visualColIdx: number,
  side: ConnectorSide
): number {
  const logicalCol = side === 'wire' ? cols - 1 - visualColIdx : visualColIdx;
  return rowIdx * cols + logicalCol + 1;
}

export function generateMirrorQuestion(
  connectorId: ConnectorId,
  rng: () => number = Math.random
): MirrorQuestion {
  const preset = CONNECTORS.find((c) => c.id === connectorId) ?? CONNECTORS[0];
  const total = preset.cols * preset.rows;
  // Prefer outer or non-center pins so mirroring actually matters!
  const candidates: number[] = [];
  for (let p = 1; p <= total; p++) {
    const colIdx = (p - 1) % preset.cols;
    if (preset.cols % 2 === 1 && colIdx === Math.floor(preset.cols / 2)) continue;
    candidates.push(p);
  }
  const targetPin = candidates[Math.floor(rng() * candidates.length)] ?? 1;
  const schemeIsWire = rng() > 0.5;
  return {
    connectorId,
    schemeSide: schemeIsWire ? 'wire' : 'terminal',
    viewSide: schemeIsWire ? 'terminal' : 'wire',
    targetPin,
  };
}
