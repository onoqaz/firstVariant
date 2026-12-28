import {
  FUSE_RES_MOHM,
  SECTION_MAX_CURRENT,
  STANDARD_FUSES,
  STANDARD_SECTIONS,
  type FuseRating,
  type FuseType,
} from '../data/toolsData';

export type WireSchool = 'all' | 'DIN/VAG' | 'Toyota/Hyundai' | 'USA/Ford/GM';

export interface ColorDef {
  ru: string;
  hex: string;
  isLight?: boolean;
}

export const DIN_COLORS: Record<string, ColorDef> = {
  SW: { ru: 'Чёрный', hex: '#1e293b' },
  BR: { ru: 'Коричневый', hex: '#78350f' },
  RT: { ru: 'Красный', hex: '#dc2626' },
  WS: { ru: 'Белый', hex: '#f8fafc', isLight: true },
  GE: { ru: 'Жёлтый', hex: '#eab308', isLight: true },
  GN: { ru: 'Зелёный', hex: '#16a34a' },
  BL: { ru: 'Синий', hex: '#2563eb' },
  GR: { ru: 'Серый', hex: '#64748b' },
  LI: { ru: 'Фиолетовый', hex: '#9333ea' },
  VI: { ru: 'Фиолетовый', hex: '#9333ea' },
  RS: { ru: 'Розовый', hex: '#ec4899' },
  OR: { ru: 'Оранжевый', hex: '#f97316' },
  TK: { ru: 'Бирюзовый', hex: '#14b8a6' },
};

export const ASIAN_COLORS: Record<string, ColorDef> = {
  B: { ru: 'Чёрный', hex: '#1e293b' },
  W: { ru: 'Белый', hex: '#f8fafc', isLight: true },
  R: { ru: 'Красный', hex: '#dc2626' },
  L: { ru: 'Синий', hex: '#2563eb' },
  G: { ru: 'Зелёный', hex: '#16a34a' },
  Y: { ru: 'Жёлтый', hex: '#eab308', isLight: true },
  BR: { ru: 'Коричневый', hex: '#78350f' },
  GR: { ru: 'Серый', hex: '#64748b' },
  O: { ru: 'Оранжевый', hex: '#f97316' },
  P: { ru: 'Розовый', hex: '#ec4899' },
  V: { ru: 'Фиолетовый', hex: '#9333ea' },
  LG: { ru: 'Салатовый', hex: '#84cc16', isLight: true },
  SB: { ru: 'Голубой', hex: '#38bdf8' },
};

export const USA_COLORS: Record<string, ColorDef> = {
  BLK: { ru: 'Чёрный', hex: '#1e293b' },
  BK: { ru: 'Чёрный', hex: '#1e293b' },
  WHT: { ru: 'Белый', hex: '#f8fafc', isLight: true },
  WT: { ru: 'Белый', hex: '#f8fafc', isLight: true },
  RED: { ru: 'Красный', hex: '#dc2626' },
  RD: { ru: 'Красный', hex: '#dc2626' },
  'DK BLU': { ru: 'Тёмно-синий', hex: '#1d4ed8' },
  DB: { ru: 'Тёмно-синий', hex: '#1d4ed8' },
  BLU: { ru: 'Синий', hex: '#2563eb' },
  'LT BLU': { ru: 'Голубой', hex: '#38bdf8' },
  LB: { ru: 'Голубой', hex: '#38bdf8' },
  'DK GRN': { ru: 'Тёмно-зелёный', hex: '#15803d' },
  DG: { ru: 'Тёмно-зелёный', hex: '#15803d' },
  GRN: { ru: 'Зелёный', hex: '#16a34a' },
  'LT GRN': { ru: 'Салатовый', hex: '#84cc16', isLight: true },
  LG: { ru: 'Салатовый', hex: '#84cc16', isLight: true },
  YEL: { ru: 'Жёлтый', hex: '#eab308', isLight: true },
  YL: { ru: 'Жёлтый', hex: '#eab308', isLight: true },
  ORN: { ru: 'Оранжевый', hex: '#f97316' },
  ORG: { ru: 'Оранжевый', hex: '#f97316' },
  OR: { ru: 'Оранжевый', hex: '#f97316' },
  BRN: { ru: 'Коричневый', hex: '#78350f' },
  BN: { ru: 'Коричневый', hex: '#78350f' },
  TAN: { ru: 'Бежевый (Tan)', hex: '#d6b384', isLight: true },
  TN: { ru: 'Бежевый (Tan)', hex: '#d6b384', isLight: true },
  PNK: { ru: 'Розовый', hex: '#ec4899' },
  PK: { ru: 'Розовый', hex: '#ec4899' },
  PPL: { ru: 'Фиолетовый', hex: '#9333ea' },
  PUR: { ru: 'Фиолетовый', hex: '#9333ea' },
  VT: { ru: 'Фиолетовый', hex: '#9333ea' },
  GRY: { ru: 'Серый', hex: '#64748b' },
  GY: { ru: 'Серый', hex: '#64748b' },
};

export interface DecodedWire {
  school: 'DIN/VAG' | 'Toyota/Hyundai' | 'USA/Ford/GM';
  base: ColorDef;
  stripe: ColorDef | null;
  note: string;
}

export function getWireTrapNote(
  school: DecodedWire['school'],
  baseCode: string,
  stripeCode: string | null
): string {
  if (school === 'DIN/VAG') {
    if (baseCode === 'SW' && !stripeCode) {
      return 'Осторожно! В немецком стандарте DIN чисто чёрный (SW) — это клемма 15 (+12 В зажигание), а НЕ масса!';
    }
    if (baseCode === 'BR' && !stripeCode) {
      return 'Клемма 31: чисто коричневый (BR) у VAG/BMW/Mercedes — штатная силовая или сигнальная масса.';
    }
    if (baseCode === 'RT') {
      return 'Красный (RT) в DIN обычно идёт от клеммы 30 (постоянный +12 В от АКБ).';
    }
    return 'Немецкая маркировка DIN 47002: первый код — основной цвет изоляции, второй — продольная полоса.';
  }
  if (school === 'Toyota/Hyundai') {
    if (baseCode === 'W' && stripeCode === 'B') {
      return 'Фирменная масса Toyota/Lexus (W-B): белый провод с чёрной полосой идёт на кузов/массу!';
    }
    if (baseCode === 'L' || stripeCode === 'L') {
      return 'Ловушка азиатских схем: буква «L» означает синий (Blue), а не Light/Светлый!';
    }
    return 'Японско-корейская маркировка (EWD / GDS): код через дефис «Основа-Полоса».';
  }
  if (baseCode === 'BLK' || baseCode === 'BK') {
    return 'В американских схемах (Ford/GM/Chrysler) чёрный (BLK) обычно используется для массы (GND).';
  }
  return 'Американская маркировка: сокращения английских названий цветов (DK = тёмный, LT = светлый).';
}

export function decodeWireCode(rawInput: string, preferredSchool: WireSchool): DecodedWire[] {
  const cleaned = rawInput.trim().toUpperCase().replace(/\s+/g, ' ');
  if (!cleaned) return [];

  const hasDash = cleaned.includes('-');
  const hasSlash = cleaned.includes('/');
  const parts = cleaned.split(/[/-]/).map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0 || parts.length > 2) return [];

  const [baseToken, stripeToken] = parts;
  const results: DecodedWire[] = [];

  const trySchool = (
    school: DecodedWire['school'],
    dict: Record<string, ColorDef>
  ) => {
    const base = dict[baseToken];
    if (!base) return;
    const stripe = stripeToken ? dict[stripeToken] : null;
    if (stripeToken && !stripe) return;
    results.push({
      school,
      base,
      stripe,
      note: getWireTrapNote(school, baseToken, stripeToken || null),
    });
  };

  if (preferredSchool === 'all' || preferredSchool === 'DIN/VAG') {
    if (!hasDash || preferredSchool === 'DIN/VAG') {
      trySchool('DIN/VAG', DIN_COLORS);
    }
  }
  if (preferredSchool === 'all' || preferredSchool === 'Toyota/Hyundai') {
    if (!hasSlash || preferredSchool === 'Toyota/Hyundai') {
      trySchool('Toyota/Hyundai', ASIAN_COLORS);
    }
  }
  if (preferredSchool === 'all' || preferredSchool === 'USA/Ford/GM') {
    trySchool('USA/Ford/GM', USA_COLORS);
  }

  return results;
}

export interface FuseLeakResult {
  mv: number;
  rMOhm: number;
  currentMa: number;
  daysToDrain60Ah: number | null;
  verdict: 'sleep' | 'border' | 'leak';
}

export function calculateFuseLeak(
  fuseType: FuseType,
  fuseRating: FuseRating,
  measuredMvRaw: string
): FuseLeakResult {
  const mv = Math.max(0, Number(measuredMvRaw.replace(',', '.')) || 0);
  const rMOhm = FUSE_RES_MOHM[fuseType][fuseRating];
  const currentMa = Math.round((mv / rMOhm) * 1000);
  const daysToDrain60Ah = currentMa > 0 ? Math.round((60000 * 0.5) / (currentMa * 24)) : null;
  let verdict: 'sleep' | 'border' | 'leak' = 'sleep';
  if (currentMa > 50) verdict = 'leak';
  else if (currentMa >= 30) verdict = 'border';
  return { mv, rMOhm, currentMa, daysToDrain60Ah, verdict };
}

export interface WireSizingInput {
  systemVoltage: 12 | 24;
  inputMode: 'watts' | 'amps';
  wattsRaw: string;
  ampsRaw: string;
  wireLengthRaw: string;
  twoWires: boolean;
}

export interface WireSizingResult {
  currentA: number;
  powerW: number;
  lenM: number;
  totalConductorM: number;
  recFuse: number;
  recSection: number;
  voltageDrop: number;
  dropPercent: number;
}

export function calculateWireAndFuse({
  systemVoltage,
  inputMode,
  wattsRaw,
  ampsRaw,
  wireLengthRaw,
  twoWires,
}: WireSizingInput): WireSizingResult {
  const watts = Math.max(0, Number(wattsRaw.replace(',', '.')) || 0);
  const ampsInput = Math.max(0, Number(ampsRaw.replace(',', '.')) || 0);
  const currentA = inputMode === 'watts' ? watts / systemVoltage : ampsInput;
  const powerW = inputMode === 'watts' ? watts : ampsInput * systemVoltage;
  const lenM = Math.max(0.2, Number(wireLengthRaw.replace(',', '.')) || 1);
  const totalConductorM = twoWires ? lenM * 2 : lenM;

  const minFuseTarget = currentA * 1.35;
  const recFuse =
    STANDARD_FUSES.find((f) => f >= minFuseTarget) ?? STANDARD_FUSES[STANDARD_FUSES.length - 1];

  // Макс. допуск падения: 0.5 В для 12 В (строже при длине > 3 м), 1.0 В для 24 В
  const maxDropAllowed = systemVoltage === 12 ? 0.5 : 1.0;
  const resistivity = 0.0175; // Ом * мм2 / м (медь)

  const recSection =
    STANDARD_SECTIONS.find((sec) => {
      const ampOk = SECTION_MAX_CURRENT[sec] >= currentA * 1.15;
      const drop = (currentA * totalConductorM * resistivity) / sec;
      const dropOk = lenM > 3 ? drop <= maxDropAllowed : drop <= maxDropAllowed * 1.2;
      return ampOk && dropOk;
    }) ?? STANDARD_SECTIONS[STANDARD_SECTIONS.length - 1];

  const voltageDrop = (currentA * totalConductorM * resistivity) / recSection;
  const dropPercent = (voltageDrop / systemVoltage) * 100;

  return {
    currentA,
    powerW,
    lenM,
    totalConductorM,
    recFuse,
    recSection,
    voltageDrop,
    dropPercent,
  };
}
