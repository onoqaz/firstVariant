import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Battery,
  BookOpen,
  Cable,
  CheckSquare,
  ClipboardCheck,
  Lock,
  Palette,
  RotateCcw,
  Search,
  ShieldAlert,
  Wrench,
  Zap,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';
import { isModuleUnlocked } from '../course/courseSequence';

type ToolSection = 'fuse' | 'wire' | 'colors' | 'checklists' | 'resources';
type ResourceTab = 'schematics' | 'obd' | 'elm';

interface FreeResource {
  name: string;
  platform: string;
  coverage: string;
  notes: string;
  tags: string[];
}

const FREE_SCHEMATICS: FreeResource[] = [
  {
    name: 'Carmin (Carmin Std)',
    platform: 'Android / iOS',
    coverage: 'Европа, Азия, США',
    notes: 'Огромная база схем, распиновок ЭБУ и блоков предохранителей (бесплатно с короткой рекламой — №1 у капота).',
    tags: ['android', 'ios', 'мобильное', 'распиновка', 'предохранители'],
  },
  {
    name: 'Operation CHARM (charm.li)',
    platform: 'Веб (браузер)',
    coverage: '1982–2013 гг. (рынок США)',
    notes: 'Открытый бесплатный архив заводских мануалов и электросхем: Toyota, Honda, Nissan, Hyundai, Ford, GM, VW, BMW.',
    tags: ['toyota', 'honda', 'nissan', 'hyundai', 'ford', 'gm', 'vw', 'bmw', 'веб'],
  },
  {
    name: 'VWTS.ru',
    platform: 'Веб (на русском)',
    coverage: 'VW, Audi, Skoda, Seat',
    notes: 'Бесплатная библиотека заводских схем, программ самообучения (SSP) и руководств по ремонту группы VAG.',
    tags: ['vag', 'vw', 'audi', 'skoda', 'seat', 'русский'],
  },
  {
    name: 'Kolhosniki.ru',
    platform: 'Веб (на русском)',
    coverage: 'VAG, Mercedes, BMW, Toyota',
    notes: 'Онлайн-материалы ElsaWin / WIS и руководства (базовые разделы бесплатны).',
    tags: ['vag', 'mercedes', 'bmw', 'toyota', 'elsawin', 'wis'],
  },
  {
    name: 'StartMyCar / Fuse-Box.info / VsePredohraniteli.ru',
    platform: 'Веб (браузер)',
    coverage: 'Почти все марки',
    notes: 'Интерактивные схемы блоков предохранителей и реле с номиналами по годам выпуска.',
    tags: ['предохранители', 'реле', 'все марки'],
  },
  {
    name: 'Cardiagn / Manualslib / Workshop-Manuals',
    platform: 'Веб / PDF',
    coverage: 'Международные модели',
    notes: 'Бесплатные PDF заводских мануалов (FSM, раздел Wiring Diagrams).',
    tags: ['pdf', 'fsm', 'мануалы'],
  },
  {
    name: 'Chiptuner.ru / Autoelectric.ru',
    platform: 'Веб (на русском)',
    coverage: 'ВАЗ / Lada, ГАЗ, УАЗ',
    notes: 'Бесплатные электросхемы и распиновки ЭБУ (Январь, Bosch, М74 / М86).',
    tags: ['ваз', 'lada', 'газ', 'уаз', 'январь', 'м74', 'м86'],
  },
  {
    name: 'DRIVE2.ru / Autoprogs.ru / MHH Auto',
    platform: 'Форумы и сообщества',
    coverage: 'Любые марки',
    notes: 'Поиск по коду двигателя и запрос нужного листа схемы по VIN в темах взаимопомощи.',
    tags: ['форум', 'vin', 'drive2'],
  },
];

const FREE_OBD_APPS: FreeResource[] = [
  {
    name: 'Car Scanner ELM OBD2',
    platform: 'Android / iOS (ELM327)',
    coverage: 'Универсальное + профили марок',
    notes: 'Лучший бесплатный старт: графики Live Data, Freeze Frame, тесты готовности, часто читает ABS/АКПП/гибриды.',
    tags: ['android', 'ios', 'elm327', 'все марки', 'abs', 'гибрид'],
  },
  {
    name: 'Torque Lite',
    platform: 'Android (ELM327)',
    coverage: 'Базовый OBD-II (ДВС)',
    notes: 'Чтение/сброс ошибок P0xxx, настраиваемые приборы, запись логов.',
    tags: ['android', 'elm327', 'обд', 'двс'],
  },
  {
    name: 'Infocar',
    platform: 'Android / iOS (ELM327)',
    coverage: 'Базовый OBD-II (ДВС)',
    notes: 'Современный бесплатный интерфейс для ошибок ДВС и мониторинга параметров.',
    tags: ['android', 'ios', 'elm327'],
  },
  {
    name: 'OpenDiag Mobile / OpenDiagFree',
    platform: 'Android / Windows',
    coverage: 'ВАЗ / Lada, ГАЗ, УАЗ, ЗАЗ',
    notes: 'Лучший бесплатный инструмент для отечественных авто: ЭБУ, ABS, ЭУР, SRS, климат.',
    tags: ['android', 'windows', 'пк', 'ваз', 'lada', 'газ', 'уаз', 'kkl', 'elm327'],
  },
  {
    name: 'Motordata OBD',
    platform: 'Android / iOS (ELM327)',
    coverage: 'OBD-II + Азия (JP/KR)',
    notes: 'Базовый бесплатный OBD-II, расшифровка кодов и индикаторов панели приборов.',
    tags: ['android', 'ios', 'toyota', 'hyundai', 'kia', 'nissan', 'япония'],
  },
  {
    name: 'FORScan',
    platform: 'Windows (ELM327 USB / ELS27)',
    coverage: 'Ford, Mazda, Lincoln, Mercury',
    notes: 'Уровень дилера: все блоки, осциллограф параметров, тесты; расширенная 2-мес. лицензия тоже бесплатна.',
    tags: ['windows', 'пк', 'ford', 'mazda', 'els27', 'elm327'],
  },
  {
    name: 'PyClip / PyRen',
    platform: 'Android / ПК (ELM327)',
    coverage: 'Renault, Dacia, Largus, Vesta',
    notes: 'Бесплатная диагностика уровня дилерского CanClip.',
    tags: ['android', 'windows', 'пк', 'renault', 'dacia', 'largus', 'vesta', 'lada'],
  },
  {
    name: 'DDT4All',
    platform: 'Windows / Linux / macOS',
    coverage: 'Renault, Nissan, Dacia',
    notes: 'Бесплатное инженерное ПО (осторожно: правка параметров без опыта может повредить блок!).',
    tags: ['windows', 'linux', 'пк', 'renault', 'nissan', 'dacia'],
  },
  {
    name: 'Hybrid Assistant / Dr. Prius / LeafSpy Lite',
    platform: 'Android / iOS',
    coverage: 'Гибриды Toyota/Lexus, Nissan Leaf',
    notes: 'Бесплатный контроль ячеек ВВБ, температур и инвертора.',
    tags: ['android', 'ios', 'toyota', 'lexus', 'nissan', 'leaf', 'гибрид', 'ev'],
  },
  {
    name: 'VAG DPF Free / VCDS-Lite (Free)',
    platform: 'Android / Windows (KKL 409.1)',
    coverage: 'VAG (VW, Audi, Skoda, Seat)',
    notes: 'VAG DPF — мониторинг сажевого фильтра; VCDS-Lite — базовое чтение старых VAG (до ~2005 г.) по K-line.',
    tags: ['android', 'windows', 'пк', 'vag', 'vw', 'audi', 'skoda', 'dpf', 'kkl'],
  },
  {
    name: 'CVTz50 Demo',
    platform: 'Android (ELM327)',
    coverage: 'Вариаторы Jatco (Nissan, Mitsubishi, Renault)',
    notes: 'Счётчик старения масла, температуры и давления вариатора CVT.',
    tags: ['android', 'nissan', 'mitsubishi', 'renault', 'cvt', 'вариатор'],
  },
  {
    name: 'MultiECUScan (Free) / AlfaOBD Demo / OBD JScan',
    platform: 'Windows / Android / iOS',
    coverage: 'Fiat, Alfa Romeo, Jeep, Chrysler, Dodge',
    notes: 'Чтение блоков и параметров (в MultiECUScan сессия ограничена 20 минутами).',
    tags: ['fiat', 'alfa', 'jeep', 'chrysler', 'dodge', 'android', 'windows'],
  },
  {
    name: 'FreeSSM / RomRaider',
    platform: 'Windows / Linux (KKL / Tactrix)',
    coverage: 'Subaru',
    notes: 'Открытое бесплатное ПО для диагностики и записи логов Subaru.',
    tags: ['subaru', 'windows', 'пк', 'kkl'],
  },
  {
    name: 'OBD Auto Doctor (Free) / EasyOBDII',
    platform: 'Windows (ELM327 USB)',
    coverage: 'Все марки по OBD-II',
    notes: 'Базовое чтение стандартных ошибок ДВС и Live Data на ноутбуке.',
    tags: ['windows', 'пк', 'elm327', 'все марки'],
  },
];

// 1. Калькулятор утечки по предохранителю (мВ)

type FuseType = 'Mini' | 'ATO' | 'Maxi';
type FuseRating = 5 | 7.5 | 10 | 15 | 20 | 25 | 30;

const FUSE_RATINGS: FuseRating[] = [5, 7.5, 10, 15, 20, 25, 30];

const FUSE_COLORS: Record<FuseRating, { label: string; hex: string }> = {
  5: { label: 'Оранжевый', hex: '#f59e0b' },
  7.5: { label: 'Коричневый', hex: '#92400e' },
  10: { label: 'Красный', hex: '#ef4444' },
  15: { label: 'Синий', hex: '#0ea5e9' },
  20: { label: 'Жёлтый', hex: '#eab308' },
  25: { label: 'Белый', hex: '#cbd5e1' },
  30: { label: 'Зелёный', hex: '#10b981' },
};

const FUSE_RES_MOHM: Record<FuseType, Record<FuseRating, number>> = {
  Mini: { 5: 18.5, 7.5: 11.5, 10: 8.0, 15: 4.9, 20: 3.4, 25: 2.6, 30: 2.0 },
  ATO: { 5: 17.5, 7.5: 11.0, 10: 8.1, 15: 4.8, 20: 3.6, 25: 2.7, 30: 2.1 },
  Maxi: { 5: 16.0, 7.5: 10.2, 10: 7.5, 15: 4.5, 20: 3.1, 25: 2.3, 30: 1.8 },
};

// 2. Калькулятор сечения провода и предохранителя

const STANDARD_FUSES = [5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100];
const STANDARD_SECTIONS = [0.35, 0.5, 0.75, 1.0, 1.5, 2.5, 4.0, 6.0, 10.0, 16.0, 25.0];
/** Допустимый длительный ток для автопровода в жгуте (А) */
const SECTION_MAX_CURRENT: Record<number, number> = {
  0.35: 4,
  0.5: 6,
  0.75: 9,
  1.0: 12,
  1.5: 17,
  2.5: 25,
  4.0: 35,
  6.0: 48,
  10.0: 70,
  16.0: 98,
  25.0: 135,
};

// 3. Переводчик цветов проводов

type WireSchool = 'all' | 'DIN/VAG' | 'Toyota/Hyundai' | 'USA/Ford/GM';

interface ColorDef {
  ru: string;
  hex: string;
  isLight?: boolean;
}

const DIN_COLORS: Record<string, ColorDef> = {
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

const ASIAN_COLORS: Record<string, ColorDef> = {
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

const USA_COLORS: Record<string, ColorDef> = {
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

interface DecodedWire {
  school: 'DIN/VAG' | 'Toyota/Hyundai' | 'USA/Ford/GM';
  base: ColorDef;
  stripe: ColorDef | null;
  note: string;
}

function getWireTrapNote(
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

const QUICK_WIRE_CODES = [
  'SW/GE',
  'WS/BL',
  'BR',
  'SW',
  'L-W',
  'W-B',
  'B-R',
  'DK BLU/WHT',
  'BLK',
  'BLK/PNK',
];

// 4. Чек-листы

interface ChecklistDef {
  id: string;
  title: string;
  subtitle: string;
  items: string[];
}

const CHECKLISTS: ChecklistDef[] = [
  {
    id: 'garage-intake',
    title: 'Приёмка автомобиля',
    subtitle: '8 обязательных пунктов до начала разборки',
    items: [
      'Проверить напряжение АКБ без нагрузки и под нагрузкой (норма 12.4–12.7 В)',
      'Зафиксировать пробег, уровень топлива и горящие лампы чек/SRS/ABS на панели',
      'Осмотреть клеммы АКБ и основные точки массы под капотом на окисел/слабую затяжку',
      'Проверить наличие нештатных скруток, секреток, трекеров и нештатной сигнализации',
      'Считать все сохранённые и текущие коды DTC по всем блокам перед сбросом',
      'Сохранить полный скан-отчёт (Pre-Scan) до снятия клеммы АКБ',
      'Уточнить у клиента историю: после чего появилась неисправность (мойка, ремонт, ДТП)',
      'Убедиться в исправности замков, стеклоподъёмников и магнитолы (или наличии PIN-кода)',
    ],
  },
  {
    id: 'garage-6steps',
    title: '6 шагов диагностики',
    subtitle: 'Классический алгоритм автоэлектрика у капота',
    items: [
      'Шаг 1: Верификация жалобы — воспроизвести неисправность лично',
      'Шаг 2: Визуальный осмотр предохранителей, разъёмов, жгутов и следов влаги',
      'Шаг 3: Изучение электросхемы (выяснить питание, массу, управление High/Low-Side)',
      'Шаг 4: Замеры под нагрузкой (вольтметр, падение напряжения ΔU, контрольная лампа 21 Вт)',
      'Шаг 5: Локализация методом половинного деления (отсечение веток без замены наугад)',
      'Шаг 6: Ремонт + контрольная проверка под нагрузкой и итоговый скан (Post-Scan)',
    ],
  },
  {
    id: 'garage-hv-safety',
    title: 'Безопасность HV / Service Disconnect',
    subtitle: '6 правил допуска к гибридам и электромобилям',
    items: [
      'Надеть диэлектрические перчатки класса 0 (до 1000 В) и проверить их на прокол',
      'Выключить зажигание (READY OFF) и отнести смарт-ключ минимум на 5 метров от авто',
      'Отключить минусовую клемму 12 В АКБ, чтобы разомкнуть контакторы тяговой батареи',
      'Вынуть оранжевую сервисную чеку (Service Disconnect) и убрать её в личный карман',
      'Выждать 5–10 минут для разряда высоковольтных конденсаторов инвертора',
      'Проверить отсутствие напряжения (< 10 В) мультиметром категории CAT III / CAT IV на клеммах инвертора',
    ],
  },
  {
    id: 'garage-prepurchase',
    title: 'Осмотр авто перед покупкой',
    subtitle: '8 проверок б/у автомобиля глазами автоэлектрика-диагноста',
    items: [
      'Сверить VIN во всех ключевых блоках (ECU, TCU/DSG, BCM, ABS, SRS, IPC) на совпадение',
      'Проверить реальный пробег по косвенным блокам (моточасы ECU, DSG/АКПП, DPF-регенерации, BMS)',
      'Проверить Readiness Monitors и PID Distance since DTCs cleared (ловля сброса ошибок и DTC Off)',
      'Проконтролировать раздельное погасание ламп Check / SRS / ABS и сопротивление пиропатронов в Live Data',
      'Осмотреть зоны утопленника и ДТП (разъёмы под порогом, болты сидений, ниша BCM, нештатная изолента)',
      'Оценить холодный пуск (просадка АКБ, время давления масла, коррекции STFT/LTFT и форсунок)',
      'Проверить зарядку под полной нагрузкой (13.8–14.4 В) и все опции: стеклоподъёмники, подогревы, A/C, свет',
      'Провести дорожный тест с записью лога (наддув факт/цель, переключения АКПП/DSG, ДК1+ДК2, пропуски)',
    ],
  },
  {
    id: 'garage-postpurchase',
    title: 'Ревизия после покупки авто',
    subtitle: '8 обязательных дел первого большого ТО по электрике',
    items: [
      'Сделать нагрузочный тест АКБ (SOH/CCA), проверить дату выпуска, зачистить и защитить клеммы',
      'Измерить падение напряжения (ΔU) по массам АКБ→кузов→ДВС и плюсу генератор→АКБ под нагрузкой',
      'Замерить ток покоя через 15–30 минут после закрытия авто (норма ≤ 30–50 мА)',
      'Найти и демонтировать старые GPS-маяки, забытые скрутки сигнализации и скотчлоки регистратора/фаркопа',
      'Проверить через сканер число прописанных ключей в иммобилайзере и удалить «лишние»',
      'Прочистить дренажи жабо под лобовым стеклом, люка и порогов (защита ЭБУ и BCM от воды)',
      'Проверить свечи, почистить дроссель с адаптацией, осмотреть гофры дверей и багажника',
      'Выполнить электронные ТО-процедуры (прописка АКБ, сброс интервала, адаптация АКПП) и сохранить Backup Coding',
    ],
  },
  {
    id: 'garage-seasonal',
    title: 'Сезонная профилактика (зима / лето)',
    subtitle: '8 профилактических проверок перед морозами и жарой',
    items: [
      'Осень: нагрузочный тест АКБ и стационарный дозаряд при коротких городских поездках',
      'Осень: проверить свечи накала/зажигания, катушки, ток утечки, обогревы и Webasto/Eberspächer',
      'Весна: промыть «бутерброд» радиаторов ОЖ и конденсора A/C со снятием или раздвижением',
      'Весна: проверить активными тестами все скорости вентиляторов и давления LP/HP кондиционера',
      'Весна: отмыть реагенты и просушить нижние разъёмы (ABS, ЭУР, массы лонжеронов) и дренажи',
      'Гибрид / EV: почистить фильтр и вентилятор охлаждения ВВБ, проверить разброс ячеек ΔU и 12 В АКБ',
      'Пробег 30–60 тыс. км: почистить MAF профильным спреем, проверить PCV/ВКГ, сетку Haldex и обгонную муфту',
      'Пробег 100+ тыс. км: ревизия щёток генератора/стартера и проверка растяжения цепи ГРМ по ДПКВ+ДПРВ',
    ],
  },
];

export const GarageToolsPage: React.FC = () => {
  const { state, toggleChecklistItem, resetChecklist } = useProgress();
  const [activeSection, setActiveSection] = useState<ToolSection>('fuse');

  // Tool 1: Fuse mV state
  const [fuseType, setFuseType] = useState<FuseType>('ATO');
  const [fuseRating, setFuseRating] = useState<FuseRating>(10);
  const [measuredMvStr, setMeasuredMvStr] = useState('1.0');

  const fuseCalc = useMemo(() => {
    const mv = Math.max(0, Number(measuredMvStr.replace(',', '.')) || 0);
    const rMOhm = FUSE_RES_MOHM[fuseType][fuseRating];
    const currentMa = Math.round((mv / rMOhm) * 1000);
    const daysToDrain60Ah = currentMa > 0 ? Math.round((60000 * 0.5) / (currentMa * 24)) : null;
    let verdict: 'sleep' | 'border' | 'leak' = 'sleep';
    if (currentMa > 50) verdict = 'leak';
    else if (currentMa >= 30) verdict = 'border';
    return { mv, rMOhm, currentMa, daysToDrain60Ah, verdict };
  }, [fuseType, fuseRating, measuredMvStr]);

  // Tool 2: Wire & Fuse state
  const [systemVoltage, setSystemVoltage] = useState<12 | 24>(12);
  const [inputMode, setInputMode] = useState<'watts' | 'amps'>('watts');
  const [wattsStr, setWattsStr] = useState('110');
  const [ampsStr, setAmpsStr] = useState('9.2');
  const [wireLengthStr, setWireLengthStr] = useState('4.5');
  const [twoWires, setTwoWires] = useState(false);

  const wireCalc = useMemo(() => {
    const watts = Math.max(0, Number(wattsStr.replace(',', '.')) || 0);
    const ampsInput = Math.max(0, Number(ampsStr.replace(',', '.')) || 0);
    const currentA = inputMode === 'watts' ? watts / systemVoltage : ampsInput;
    const powerW = inputMode === 'watts' ? watts : ampsInput * systemVoltage;
    const lenM = Math.max(0.2, Number(wireLengthStr.replace(',', '.')) || 1);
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
  }, [systemVoltage, inputMode, wattsStr, ampsStr, wireLengthStr, twoWires]);

  // Tool 3: Wire colors state
  const [colorQuery, setColorQuery] = useState('SW/GE');
  const [schoolFilter, setSchoolFilter] = useState<WireSchool>('all');
  const decodedWires = useMemo(
    () => decodeWireCode(colorQuery, schoolFilter),
    [colorQuery, schoolFilter]
  );

  // Tool 5: Free schematics & OBD-II apps state
  const [resourceTab, setResourceTab] = useState<ResourceTab>('schematics');
  const [resourceQuery, setResourceQuery] = useState('');
  const filteredSchematics = useMemo(() => {
    const q = resourceQuery.trim().toLowerCase();
    if (!q) return FREE_SCHEMATICS;
    return FREE_SCHEMATICS.filter((item) =>
      `${item.name} ${item.platform} ${item.coverage} ${item.notes} ${item.tags.join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }, [resourceQuery]);
  const filteredObdApps = useMemo(() => {
    const q = resourceQuery.trim().toLowerCase();
    if (!q) return FREE_OBD_APPS;
    return FREE_OBD_APPS.filter((item) =>
      `${item.name} ${item.platform} ${item.coverage} ${item.notes} ${item.tags.join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }, [resourceQuery]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 mb-2">
          <Wrench className="w-3.5 h-3.5" />
          Полевой режим для гаража (Mobile-First)
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Карманные инструменты диагноста у капота
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Крупные кнопки под телефон или планшет в боксе: утечка по мВ, сечение провода, расшифровка
          цветов 3 школ и чеклисты приёмки.
        </p>

        {/* Big touch-friendly nav tabs */}
        <div className="mt-5 grid grid-cols-2 lg:grid-cols-5 gap-2.5">
          {[
            { id: 'fuse' as ToolSection, label: 'Утечка по мВ', icon: Battery },
            { id: 'wire' as ToolSection, label: 'Сечение и пред', icon: Cable },
            { id: 'colors' as ToolSection, label: 'Цвета проводов', icon: Palette },
            { id: 'checklists' as ToolSection, label: 'Чеклисты бокса', icon: ClipboardCheck },
            { id: 'resources' as ToolSection, label: 'Схемы и OBD-II', icon: BookOpen },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`min-h-[48px] px-3 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                  active
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. Калькулятор утечки по предохранителю (мВ) */}
      {activeSection === 'fuse' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-6">
          <div>
            <h2 className="text-lg font-extrabold">Калькулятор утечки по мВ на предохранителях</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Поставьте щупы на металлические точки сверху предохранителя (предел 200 mV DC) и выберите
              параметры вставки.
            </p>
          </div>

          {/* Fuse Type */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              1. Тип корпуса предохранителя
            </div>
            <div className="grid grid-cols-3 gap-2.5">
              {(['Mini', 'ATO', 'Maxi'] as FuseType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setFuseType(t)}
                  className={`min-h-[48px] rounded-xl font-extrabold text-sm border transition-all ${
                    fuseType === t
                      ? 'bg-sky-500 text-slate-950 border-sky-500'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Fuse Rating */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              2. Номинал предохранителя (А)
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
              {FUSE_RATINGS.map((r) => {
                const active = fuseRating === r;
                const color = FUSE_COLORS[r];
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setFuseRating(r)}
                    className={`min-h-[52px] rounded-xl border p-2 flex flex-col items-center justify-center transition-all ${
                      active
                        ? 'ring-2 ring-amber-500 border-amber-500 bg-amber-500/10'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <span
                      className="w-5 h-2 rounded-full mb-1"
                      style={{ backgroundColor: color.hex }}
                    />
                    <span className="text-sm font-black">{r} А</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Measured mV Input */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              3. Измеренное падение (мВ)
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 flex items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={measuredMvStr}
                  onChange={(e) => setMeasuredMvStr(e.target.value)}
                  className="w-full min-h-[52px] px-4 rounded-xl text-xl font-mono font-black bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-amber-500"
                />
                <span className="px-4 min-h-[52px] flex items-center rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-sm">
                  мВ
                </span>
              </div>
              <div className="flex gap-2">
                {['0.1', '0.5', '1.0', '2.5'].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setMeasuredMvStr(preset)}
                    className="min-h-[52px] px-3.5 rounded-xl text-xs font-mono font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Result card */}
          <div
            className={`p-5 rounded-2xl border-2 ${
              fuseCalc.verdict === 'sleep'
                ? 'bg-emerald-500/10 border-emerald-500/50'
                : fuseCalc.verdict === 'border'
                ? 'bg-amber-500/10 border-amber-500/50'
                : 'bg-rose-500/10 border-rose-500/50'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider opacity-80">
                  Расчётный ток через предохранитель ({fuseType} {fuseRating}А · {fuseCalc.rMOhm} мОм)
                </div>
                <div className="text-4xl font-black font-mono mt-1">{fuseCalc.currentMa} мА</div>
              </div>
              <div
                className={`px-4 py-2 rounded-xl text-sm font-black text-center ${
                  fuseCalc.verdict === 'sleep'
                    ? 'bg-emerald-500 text-slate-950'
                    : fuseCalc.verdict === 'border'
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-rose-500 text-white'
                }`}
              >
                {fuseCalc.verdict === 'sleep' && 'Спит (норма < 30 мА)'}
                {fuseCalc.verdict === 'border' && 'Погранично (30–50 мА)'}
                {fuseCalc.verdict === 'leak' && 'УТЕЧКА! (> 50 мА)'}
              </div>
            </div>
            {fuseCalc.daysToDrain60Ah !== null && fuseCalc.currentMa > 30 && (
              <p className="mt-3 text-xs font-semibold opacity-90">
                При таком токе утечки АКБ 60 А·ч потеряет половину ёмкости (критично для запуска)
                примерно за <strong>{Math.max(1, fuseCalc.daysToDrain60Ah)} дн.</strong>
              </p>
            )}
          </div>
        </div>
      )}

      {/* 2. Калькулятор сечения провода и предохранителя */}
      {activeSection === 'wire' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-6">
          <div>
            <h2 className="text-lg font-extrabold">Калькулятор сечения провода и предохранителя</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Автоматический подбор сечения с учётом падения напряжения на длинных трассах (&gt; 3 м).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Voltage & Mode */}
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Напряжение бортсети
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {([12, 24] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSystemVoltage(v)}
                    className={`min-h-[48px] rounded-xl font-black text-sm border ${
                      systemVoltage === v
                        ? 'bg-sky-500 text-slate-950 border-sky-500'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    {v} В (авто)
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Схема минусового провода
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setTwoWires(false)}
                  className={`min-h-[48px] px-2 rounded-xl font-bold text-xs border ${
                    !twoWires
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  Масса на кузове (1 провод)
                </button>
                <button
                  type="button"
                  onClick={() => setTwoWires(true)}
                  className={`min-h-[48px] px-2 rounded-xl font-bold text-xs border ${
                    twoWires
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  Отдельный минус (2 провода)
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Watts or Amps */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setInputMode('watts')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                    inputMode === 'watts'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                >
                  Ввод в Ваттах (Вт)
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('amps')}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold ${
                    inputMode === 'amps'
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                >
                  Ввод в Амперах (А)
                </button>
              </div>

              {inputMode === 'watts' ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={wattsStr}
                    onChange={(e) => setWattsStr(e.target.value)}
                    className="flex-1 min-h-[48px] px-3 rounded-xl text-lg font-mono font-black bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                  <span className="px-3 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold">
                    Вт
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={ampsStr}
                    onChange={(e) => setAmpsStr(e.target.value)}
                    className="flex-1 min-h-[48px] px-3 rounded-xl text-lg font-mono font-black bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                  <span className="px-3 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold">
                    А
                  </span>
                </div>
              )}
              <div className="text-xs text-slate-500 font-mono">
                Нагрузка: {wireCalc.currentA.toFixed(1)} А · {Math.round(wireCalc.powerW)} Вт
              </div>
            </div>

            {/* Length */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Длина трассы от АКБ до нагрузки (м)
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  value={wireLengthStr}
                  onChange={(e) => setWireLengthStr(e.target.value)}
                  className="flex-1 min-h-[48px] px-3 rounded-xl text-lg font-mono font-black bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
                <span className="px-3 py-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-xs font-bold">
                  м
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['1.5', '3.0', '4.5', '6.0'].map((len) => (
                  <button
                    key={len}
                    type="button"
                    onClick={() => setWireLengthStr(len)}
                    className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-slate-200 dark:bg-slate-800"
                  >
                    {len} м
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Output summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40">
              <div className="text-xs font-bold text-amber-600 dark:text-amber-400">
                Рекомендуемый предохранитель
              </div>
              <div className="text-3xl font-black font-mono mt-1">{wireCalc.recFuse} А</div>
              <div className="text-[12px] text-slate-600 dark:text-slate-400 mt-1">
                С запасом ~35% от рабочего тока {wireCalc.currentA.toFixed(1)} А
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-sky-500/10 border border-sky-500/40">
              <div className="text-xs font-bold text-sky-600 dark:text-sky-400">
                Минимальное сечение меди
              </div>
              <div className="text-3xl font-black font-mono mt-1">{wireCalc.recSection} мм²</div>
              <div className="text-[12px] text-slate-600 dark:text-slate-400 mt-1">
                {wireCalc.lenM > 3
                  ? `Усилено с учётом длинной трассы ${wireCalc.lenM} м (> 3 м)`
                  : 'Оптимально по нагреву и потерям'}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/40">
              <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                Падение напряжения ΔU
              </div>
              <div className="text-3xl font-black font-mono mt-1">
                {wireCalc.voltageDrop.toFixed(2)} В
              </div>
              <div className="text-[12px] text-slate-600 dark:text-slate-400 mt-1">
                Потеря {wireCalc.dropPercent.toFixed(1)}% на длине {wireCalc.totalConductorM.toFixed(1)} м
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. Переводчик цветов проводов */}
      {activeSection === 'colors' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-5">
          <div>
            <h2 className="text-lg font-extrabold">Переводчик цветов проводов (3 школы)</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Введите код со схемы (например <code>SW/GE</code>, <code>L-W</code>,{' '}
              <code>DK BLU/WHT</code>) или выберите быстрый пресет.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={colorQuery}
              onChange={(e) => setColorQuery(e.target.value)}
              placeholder="SW/GE, WS/BL, L-W, B-R, DK BLU/WHT, BLK..."
              className="flex-1 min-h-[50px] px-4 rounded-xl text-base font-mono font-bold uppercase bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 focus:outline-none focus:border-sky-500"
            />
            <div className="flex flex-wrap gap-1.5">
              {(['all', 'DIN/VAG', 'Toyota/Hyundai', 'USA/Ford/GM'] as WireSchool[]).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  onClick={() => setSchoolFilter(sc)}
                  className={`min-h-[50px] px-3 rounded-xl text-xs font-bold border ${
                    schoolFilter === sc
                      ? 'bg-sky-500 text-slate-950 border-sky-500'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {sc === 'all' ? 'Все школы' : sc}
                </button>
              ))}
            </div>
          </div>

          {/* Quick presets */}
          <div className="flex flex-wrap gap-2">
            {QUICK_WIRE_CODES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setColorQuery(code)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-colors ${
                  colorQuery.toUpperCase() === code
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          {/* Decoded results + Visual SVG Wire */}
          {decodedWires.length === 0 ? (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-500">
              Код <strong>{colorQuery}</strong> не распознан. Проверьте сокращение или разделитель (
              <code>/</code> для DIN/USA, <code>-</code> для Toyota/Hyundai).
            </div>
          ) : (
            <div className="space-y-4">
              {decodedWires.map((w, idx) => (
                <div
                  key={`${w.school}-${idx}`}
                  className="p-4 md:p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[12px] font-bold bg-sky-500/15 text-sky-600 dark:text-sky-400 mb-1">
                        Школа: {w.school}
                      </span>
                      <div className="text-lg font-extrabold">
                        {w.base.ru}
                        {w.stripe ? ` с полосой: ${w.stripe.ru.toLowerCase()}` : ' (одноцветный)'}
                      </div>
                    </div>
                  </div>

                  {/* Visual SVG Wire Segment */}
                  <div className="bg-slate-900 rounded-xl p-4 border border-slate-800">
                    <svg viewBox="0 0 440 76" className="w-full h-16">
                      {/* Stripped copper ends */}
                      <rect x="12" y="29" width="38" height="18" rx="3" fill="#d97706" />
                      <line x1="14" y1="34" x2="48" y2="34" stroke="#fbbf24" strokeWidth="1.5" />
                      <line x1="14" y1="42" x2="48" y2="42" stroke="#fbbf24" strokeWidth="1.5" />

                      <rect x="390" y="29" width="38" height="18" rx="3" fill="#d97706" />
                      <line x1="392" y1="34" x2="426" y2="34" stroke="#fbbf24" strokeWidth="1.5" />
                      <line x1="392" y1="42" x2="426" y2="42" stroke="#fbbf24" strokeWidth="1.5" />

                      {/* Main insulation */}
                      <rect
                        x="48"
                        y="18"
                        width="344"
                        height="40"
                        rx="6"
                        fill={w.base.hex}
                        stroke="#94a3b8"
                        strokeWidth="1.5"
                      />

                      {/* Longitudinal stripe */}
                      {w.stripe && (
                        <rect
                          x="48"
                          y="33"
                          width="344"
                          height="10"
                          fill={w.stripe.hex}
                        />
                      )}

                      {/* Gloss highlight */}
                      <rect
                        x="48"
                        y="20"
                        width="344"
                        height="6"
                        rx="3"
                        fill="#ffffff"
                        fillOpacity="0.16"
                      />
                    </svg>
                  </div>

                  <div className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/30 p-3 rounded-xl">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{w.note}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Интерактивные чек-листы */}
      {activeSection === 'checklists' && (
        <div className="space-y-5">
          {CHECKLISTS.map((list) => {
            const total = list.items.length;
            const checkedArray = state.checklists[list.id] || Array(total).fill(false);
            const doneCount = checkedArray.slice(0, total).filter(Boolean).length;
            const pct = Math.round((doneCount / total) * 100);

            return (
              <div
                key={list.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      {list.id === 'garage-hv-safety' ? (
                        <ShieldAlert className="w-5 h-5 text-rose-500" />
                      ) : list.id === 'garage-6steps' ? (
                        <Zap className="w-5 h-5 text-amber-500" />
                      ) : (
                        <CheckSquare className="w-5 h-5 text-sky-500" />
                      )}
                      <h3 className="text-base font-extrabold">{list.title}</h3>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {list.subtitle} · Выполнено: <strong>{doneCount}/{total}</strong>
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => resetChecklist(list.id, total)}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Сбросить
                  </button>
                </div>

                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-4">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="space-y-2">
                  {list.items.map((itemText, idx) => {
                    const checked = Boolean(checkedArray[idx]);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleChecklistItem(list.id, idx, total)}
                        className={`w-full min-h-[48px] p-3 rounded-xl border text-left flex items-center gap-3 transition-all ${
                          checked
                            ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 text-xs font-black ${
                            checked
                              ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                              : 'border-slate-400 dark:border-slate-600'
                          }`}
                        >
                          {checked ? '✓' : ''}
                        </span>
                        <span className={`text-sm ${checked ? 'line-through opacity-80' : 'font-medium'}`}>
                          {itemText}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 5. Бесплатные схемы и ПО OBD-II */}
      {activeSection === 'resources' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 md:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">Бесплатные электросхемы и программы OBD-II</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Быстрый справочник у капота. Подробные разборы — в{' '}
                {isModuleUnlocked('18', state) ? (
                  <Link to="/course/10" className="text-sky-500 font-bold hover:underline">
                    Модуле 10 (Схемы)
                  </Link>
                ) : (
                  <span
                    className="inline-flex items-center gap-0.5 text-slate-400 font-semibold cursor-not-allowed"
                    title="Модуль откроется по ходу курса"
                  >
                    <Lock className="w-3 h-3" />
                    Модуле 10 (Схемы)
                  </span>
                )}{' '}
                и{' '}
                {isModuleUnlocked('09', state) ? (
                  <Link to="/course/25" className="text-sky-500 font-bold hover:underline">
                    Модуле 25 (OBD-II)
                  </Link>
                ) : (
                  <span
                    className="inline-flex items-center gap-0.5 text-slate-400 font-semibold cursor-not-allowed"
                    title="Модуль откроется по ходу курса"
                  >
                    <Lock className="w-3 h-3" />
                    Модуле 25 (OBD-II)
                  </span>
                )}
                .
              </p>
            </div>
          </div>

          {/* Sub-tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {[
              { id: 'schematics' as ResourceTab, label: `Бесплатные схемы (${FREE_SCHEMATICS.length})` },
              { id: 'obd' as ResourceTab, label: `Бесплатные OBD-II (${FREE_OBD_APPS.length})` },
              { id: 'elm' as ResourceTab, label: 'Выбор ELM327 и поиск PDF' },
            ].map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setResourceTab(st.id)}
                className={`min-h-[44px] px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-all ${
                  resourceTab === st.id
                    ? 'bg-sky-500 text-slate-950 border-sky-500'
                    : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* Search Filter for schematics & obd tabs */}
          {resourceTab !== 'elm' && (
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={resourceQuery}
                  onChange={(e) => setResourceQuery(e.target.value)}
                  placeholder="Фильтр по марке или платформе (например: Ford, VAG, Lada, Renault, Android)..."
                  className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['VAG', 'Ford', 'Toyota', 'Renault', 'Lada', 'Android', 'Windows', 'предохранители'].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setResourceQuery(resourceQuery === chip ? '' : chip)}
                    className={`px-2.5 py-1 rounded-lg text-[12px] font-bold border transition-colors ${
                      resourceQuery.toLowerCase() === chip.toLowerCase()
                        ? 'bg-amber-500 text-slate-950 border-amber-500'
                        : 'bg-slate-100 dark:bg-slate-800 border-transparent text-slate-600 dark:text-slate-300 hover:border-slate-400'
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* List: Schematics */}
          {resourceTab === 'schematics' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredSchematics.map((item) => (
                <div
                  key={item.name}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-extrabold text-sky-600 dark:text-sky-400">{item.name}</div>
                    <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {item.platform}
                    </span>
                  </div>
                  <div className="text-[12px] font-bold text-emerald-600 dark:text-emerald-400">
                    Охват: {item.coverage}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.notes}</p>
                </div>
              ))}
              {filteredSchematics.length === 0 && (
                <div className="col-span-full p-6 text-center text-sm text-slate-500">
                  Ничего не найдено по запросу «{resourceQuery}». Попробуйте очистить фильтр.
                </div>
              )}
            </div>
          )}

          {/* List: OBD-II apps */}
          {resourceTab === 'obd' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredObdApps.map((item) => (
                <div
                  key={item.name}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm font-extrabold text-amber-600 dark:text-amber-400">{item.name}</div>
                    <span className="px-2 py-0.5 rounded-md bg-slate-200/80 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {item.platform}
                    </span>
                  </div>
                  <div className="text-[12px] font-bold text-sky-600 dark:text-sky-400">
                    Марки: {item.coverage}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.notes}</p>
                </div>
              ))}
              {filteredObdApps.length === 0 && (
                <div className="col-span-full p-6 text-center text-sm text-slate-500">
                  Ничего не найдено по запросу «{resourceQuery}». Попробуйте очистить фильтр.
                </div>
              )}
            </div>
          )}

          {/* Tips: ELM327 & PDF search */}
          {resourceTab === 'elm' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2 text-xs sm:text-sm">
                <div className="font-extrabold flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="w-4 h-4" />
                  Выбор правильного ELM327
                </div>
                <ul className="list-disc list-inside space-y-1.5 text-slate-700 dark:text-slate-300">
                  <li>
                    Берите строго <strong>ELM327 v1.5 на чипе PIC18F25K80</strong> (или{' '}
                    <code>vLinker MC+/FD+</code>, <code>OBDLink</code>, <code>ELS27</code>).
                  </li>
                  <li>
                    Избегайте дешёвых синих подделок <strong>v2.1</strong> — у них урезаны AT-команды,
                    они не работают с <code>PyClip</code>, <code>OpenDiag</code>, <code>FORScan</code> и
                    марочными профилями <code>Car Scanner</code>.
                  </li>
                  <li>
                    Бесплатные программы закрывают чтение DTC, Live Data и базовые тесты, но не заменяют
                    дилерское ПО для онлайн-кодирования и привязки ключей.
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/30 space-y-2 text-xs sm:text-sm">
                <div className="font-extrabold text-sky-700 dark:text-sky-400">
                  Точные запросы для поиска бесплатных PDF-схем
                </div>
                <div className="space-y-1.5 font-mono text-xs">
                  <div className="p-2 rounded-lg bg-slate-900 text-sky-300">&quot;&lt;Модель&gt; &lt;Год&gt; EWD pdf&quot;</div>
                  <div className="p-2 rounded-lg bg-slate-900 text-sky-300">&quot;&lt;Модель&gt; &lt;Год&gt; wiring diagram pdf&quot;</div>
                  <div className="p-2 rounded-lg bg-slate-900 text-sky-300">&quot;&lt;Модель&gt; &lt;Код ЭБУ&gt; pinout&quot;</div>
                  <div className="p-2 rounded-lg bg-slate-900 text-sky-300">&quot;&lt;Модель&gt; FSM pdf&quot;</div>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  Всегда сверяйте рынок сбыта (EU / US / JP / RU), год и код двигателя — американская и
                  европейская схемы одной модели могут отличаться по цветам и пинам.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
