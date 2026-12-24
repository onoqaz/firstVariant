import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Cable,
  CheckCircle2,
  Eye,
  FlipHorizontal2,
  Info,
  Lightbulb,
  RotateCcw,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { useProgress } from '../../store/useProgressStore';

type TabId = 'schools' | 'mirror';
type CircuitId = 'fuel' | 'headlight';
type SchoolId = 'vag' | 'toyota' | 'ford';

interface SchematicItemInfo {
  id: string;
  label: string;
  kind: 'component' | 'wire' | 'bus' | 'ground' | 'ecu';
  designation: string;
  wireCode?: string;
  wireColorRu?: string;
  colorTrap?: string;
  voltageIdle: string;
  voltageActive: string;
  probeGuide: string;
  description: string;
  pathIds: string[];
}

interface SvgNodeDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  subtitle?: string;
  accent?: 'bus' | 'relay' | 'ecu' | 'load' | 'ground' | 'splice';
}

interface SvgWireDef {
  id: string;
  d: string;
  stroke: string;
  stripe?: string;
  label?: string;
  labelX?: number;
  labelY?: number;
  dashed?: boolean;
}

interface SchoolSchematic {
  title: string;
  subtitle: string;
  schoolNote: string;
  trackLabels?: { x: number; text: string }[];
  nodes: SvgNodeDef[];
  wires: SvgWireDef[];
  items: Record<string, SchematicItemInfo>;
  defaultItemId: string;
}

const SCHEMATICS: Record<CircuitId, Record<SchoolId, SchoolSchematic>> = {
  fuel: {
    vag: {
      title: 'VAG ElsaWin: Питание ЭБУ J623, главное реле J271 и насос G6',
      subtitle: 'Вертикальные токовые дорожки 101–104 · Стандарт DIN 72552',
      schoolNote:
        'Ток течёт строго сверху вниз от шин 30 и 15 к шине массы 31. Квадратики с цифрами внизу — номера дорожек. Коричневый (br) — всегда масса, чёрный (sw) — плюс зажигания 15!',
      trackLabels: [
        { x: 120, text: '101' },
        { x: 260, text: '102' },
        { x: 400, text: '103' },
        { x: 540, text: '104' },
      ],
      nodes: [
        { id: 'bus30', x: 40, y: 24, w: 580, h: 32, title: 'Шина 30 (Постоянный +12 В от АКБ)', accent: 'bus' },
        { id: 'bus15', x: 40, y: 68, w: 580, h: 32, title: 'Шина 15 (Зажигание IGN ON +12 В)', accent: 'bus' },
        { id: 'j271', x: 75, y: 145, w: 120, h: 74, title: 'J271', subtitle: 'Главное реле (30→87)', accent: 'relay' },
        { id: 'sb10', x: 225, y: 155, w: 72, h: 50, title: 'SB10', subtitle: 'Пред 15 А', accent: 'splice' },
        { id: 'j17', x: 345, y: 145, w: 120, h: 74, title: 'J17', subtitle: 'Реле бензонасоса', accent: 'relay' },
        { id: 'sc27', x: 498, y: 155, w: 76, h: 50, title: 'SC27', subtitle: 'Пред 15 А', accent: 'splice' },
        { id: 'j623', x: 165, y: 265, w: 190, h: 66, title: 'J623 (ЭБУ ДВС)', subtitle: 'T94/87 · T94/69 · T94/27', accent: 'ecu' },
        { id: 't10a', x: 485, y: 274, w: 102, h: 46, title: 'T10a/3', subtitle: 'Разъём у бака', accent: 'splice' },
        { id: 'g6', x: 482, y: 356, w: 108, h: 60, title: 'G6', subtitle: 'Топливный насос', accent: 'load' },
        { id: 'bus31', x: 40, y: 446, w: 580, h: 32, title: 'Шина 31 (Масса кузова / точка 655)', accent: 'ground' },
      ],
      wires: [
        { id: 'w-vag-30-j271', d: 'M 110 56 L 110 145', stroke: '#ef4444', label: 'rt 2.5', labelX: 116, labelY: 122 },
        { id: 'w-vag-15-j271', d: 'M 160 100 L 160 145', stroke: '#1e293b', label: 'sw 0.5', labelX: 166, labelY: 126 },
        { id: 'w-vag-j271-sb10', d: 'M 195 180 L 225 180', stroke: '#eab308', stripe: '#dc2626', label: 'rt/ge', labelX: 198, labelY: 170 },
        { id: 'w-vag-j271-ecu', d: 'M 160 219 L 160 298 L 165 298', stroke: '#a855f7', label: 'T94/69 (-)', labelX: 82, labelY: 256 },
        { id: 'w-vag-sb10-j17', d: 'M 297 180 L 345 180', stroke: '#f59e0b', label: 'sw/ge', labelX: 302, labelY: 170 },
        { id: 'w-vag-30-j17', d: 'M 385 56 L 385 145', stroke: '#ef4444', label: 'rt 2.5', labelX: 392, labelY: 122 },
        { id: 'w-vag-ecu-j17', d: 'M 355 298 L 420 298 L 420 219', stroke: '#0ea5e9', label: 'T94/27 (-)', labelX: 364, labelY: 288 },
        { id: 'w-vag-j17-sc27', d: 'M 465 180 L 498 180', stroke: '#22c55e', label: 'gn/ge', labelX: 468, labelY: 170 },
        { id: 'w-vag-sc27-t10a', d: 'M 536 205 L 536 274', stroke: '#1e293b', stripe: '#eab308', label: 'sw/ge 1.5', labelX: 544, labelY: 245 },
        { id: 'w-vag-t10a-g6', d: 'M 536 320 L 536 356', stroke: '#1e293b', stripe: '#eab308', label: 'T10a/3', labelX: 544, labelY: 342 },
        { id: 'w-vag-g6-31', d: 'M 536 416 L 536 446', stroke: '#92400e', label: 'br 1.5', labelX: 544, labelY: 434 },
        { id: 'w-vag-ecu-31', d: 'M 260 331 L 260 446', stroke: '#92400e', label: 'br 1.5', labelX: 266, labelY: 390 },
      ],
      defaultItemId: 'j271',
      items: {
        bus30: {
          id: 'bus30',
          label: 'Шина 30 (DIN 72552)',
          kind: 'bus',
          designation: 'Клемма 30',
          wireCode: 'rt (Rot)',
          wireColorRu: 'Красный — постоянный +12 В от АКБ',
          voltageIdle: '+12.4…12.7 В',
          voltageActive: '+13.8…14.4 В',
          probeGuide: 'Красный щуп на шину/предохранитель, чёрный на массу (31).',
          description: 'Питание присутствует всегда, даже при вытащенном ключе зажигания.',
          pathIds: ['bus30', 'w-vag-30-j271', 'w-vag-30-j17'],
        },
        bus15: {
          id: 'bus15',
          label: 'Шина 15 (Зажигание)',
          kind: 'bus',
          designation: 'Клемма 15',
          wireCode: 'sw (Schwarz)',
          wireColorRu: 'Чёрный — +12 В при включённом зажигании',
          colorTrap: 'Ловушка VAG: чисто чёрный (sw) провод — это НЕ масса, а +12 В после замка зажигания!',
          voltageIdle: '0 В',
          voltageActive: '+12.2…14.2 В (не пропадает на стартере)',
          probeGuide: 'Проверяйте лампой 21 Вт: при включении зажигания должна гореть в полный накал.',
          description: 'Питает катушку главного реле J271 и вход пробуждения ЭБУ T94/87.',
          pathIds: ['bus15', 'w-vag-15-j271'],
        },
        j271: {
          id: 'j271',
          label: 'Главное реле J271',
          kind: 'component',
          designation: 'J271 (Motronic Power Supply Relay)',
          voltageIdle: 'Пин 30: +12.6 В · Пин 87: 0 В',
          voltageActive: 'Пин 87: +12.4 В (при замкнутом управлении от T94/69)',
          probeGuide: 'Проверьте +12 В на пине 30 и 86, а затем контрольной лампой управляющий минус от ЭБУ на пине 85.',
          description: 'Включается по команде ЭБУ J623 и подаёт силовое питание на предохранители SB10, форсунки, катушки и обмотку реле J17.',
          pathIds: ['bus30', 'bus15', 'w-vag-30-j271', 'w-vag-15-j271', 'j271', 'w-vag-j271-ecu', 'j623', 'w-vag-j271-sb10', 'sb10'],
        },
        sb10: {
          id: 'sb10',
          label: 'Предохранитель SB10 (под капотом)',
          kind: 'component',
          designation: 'SB10 (15 А)',
          wireCode: 'sw/ge (Schwarz/Gelb)',
          wireColorRu: 'Чёрный с жёлтой полосой',
          voltageIdle: '0 В',
          voltageActive: '+12.4 В с обеих ножек при сработавшем J271',
          probeGuide: 'Поставьте лампу 21 Вт на верхние тест-пины предохранителя относительно массы.',
          description: 'Защищает цепь питания ЭБУ и катушку реле топливного насоса J17.',
          pathIds: ['j271', 'w-vag-j271-sb10', 'sb10', 'w-vag-sb10-j17', 'j17'],
        },
        j17: {
          id: 'j17',
          label: 'Реле топливного насоса J17',
          kind: 'component',
          designation: 'J17 (Fuel Pump Relay)',
          voltageIdle: '0 В на выходе 87',
          voltageActive: '+12.4 В на 1–2 с при IGN ON и постоянно при прокрутке/работе',
          probeGuide: 'На колодке реле проверьте +12 В на контакте 30 и импульс минуса на 85 от пина T94/27.',
          description: 'Управляется минусом с ЭБУ J623 только после того, как ЭБУ видит вращение коленвала по ДПКВ G28.',
          pathIds: ['bus30', 'w-vag-30-j17', 'sb10', 'w-vag-sb10-j17', 'j17', 'w-vag-ecu-j17', 'j623', 'w-vag-j17-sc27', 'sc27'],
        },
        sc27: {
          id: 'sc27',
          label: 'Предохранитель SC27 (в торпедо)',
          kind: 'component',
          designation: 'SC27 (15 А)',
          wireCode: 'sw/ge (Schwarz/Gelb)',
          wireColorRu: 'Чёрный с жёлтой полосой, 1.5 мм²',
          voltageIdle: '0 В',
          voltageActive: '+12.2…14.0 В при работе насоса',
          probeGuide: 'Быстрая проверка без снятия сиденья: если на SC27 при старте есть +12 В — реле J17 исправно!',
          description: 'Отдельный силовой предохранитель линии питания бензонасоса G6.',
          pathIds: ['j17', 'w-vag-j17-sc27', 'sc27', 'w-vag-sc27-t10a', 't10a', 'w-vag-t10a-g6', 'g6'],
        },
        j623: {
          id: 'j623',
          label: 'ЭБУ двигателя J623',
          kind: 'ecu',
          designation: 'J623 (Engine Control Module)',
          wireCode: 'T94/69, T94/27',
          wireColorRu: 'Колодка 94 пина, контакты управления реле (Low-Side)',
          voltageIdle: 'T94/69 ≈ +12 В (ключ закрыт)',
          voltageActive: 'T94/69 ≈ 0.1 В, T94/27 ≈ 0.1 В (притянуты к массе)',
          probeGuide: 'Не тыкайте толстыми щупами в пины T94! Используйте иголку-пробник и светодиодную контрольку.',
          description: 'Притягивает обмотки реле J271 и J17 к массе через выходные транзисторы.',
          pathIds: ['j623', 'w-vag-j271-ecu', 'w-vag-ecu-j17', 'w-vag-ecu-31', 'bus31'],
        },
        t10a: {
          id: 't10a',
          label: 'Переходной разъём T10a/3',
          kind: 'component',
          designation: 'T10a/3 (10-пиновый разъём "a", пин 3)',
          wireCode: 'sw/ge 1.5 мм²',
          wireColorRu: 'Чёрный с жёлтой полосой (силовое питание насоса)',
          voltageIdle: '0 В',
          voltageActive: '+12.0…13.8 В (под нагрузкой насоса)',
          probeGuide: 'Проверяйте разъём на подгорание пина 3 и измеряйте просадку напряжения под нагрузкой.',
          description: 'Буква "T" — разъём, "10" — всего контактов, "a" — индекс колодки, "/3" — номер пина.',
          pathIds: ['sc27', 'w-vag-sc27-t10a', 't10a', 'w-vag-t10a-g6', 'g6'],
        },
        g6: {
          id: 'g6',
          label: 'Топливный насос G6',
          kind: 'component',
          designation: 'G6 (Fuel Delivery Unit)',
          wireCode: 'Питание sw/ge · Масса br',
          wireColorRu: 'Плюс: чёрно-жёлтый · Минус: коричневый',
          voltageIdle: '0 В',
          voltageActive: 'Пин 1: +12.2 В · Пин 4 (br): < 0.1 В относительно кузова',
          probeGuide: 'Подключите мультиметр прямо на разъём насоса при прокрутке: падение на проводе br > 0.2 В указывает на гнилую массу.',
          description: 'Создаёт рабочее давление в топливной рампе. Потребляет 5–8 А.',
          pathIds: ['t10a', 'w-vag-t10a-g6', 'g6', 'w-vag-g6-31', 'bus31'],
        },
        bus31: {
          id: 'bus31',
          label: 'Шина 31 (Масса кузова)',
          kind: 'ground',
          designation: 'Клемма 31 / Точка массы 655',
          wireCode: 'br (Braun)',
          wireColorRu: 'Коричневый — всегда масса в немецкой школе!',
          colorTrap: 'В VAG, BMW и Mercedes коричневый провод (br) — это чистая масса 31.',
          voltageIdle: '0.00 В',
          voltageActive: '< 0.10 В под нагрузкой',
          probeGuide: 'Замер падения напряжения: чёрный щуп на минус АКБ, красный на провод br при работающем насосе.',
          description: 'Замыкает цепь обратно на минусовую клемму аккумуляторной батареи.',
          pathIds: ['g6', 'w-vag-g6-31', 'j623', 'w-vag-ecu-31', 'bus31'],
        },
        'w-vag-sc27-t10a': {
          id: 'w-vag-sc27-t10a',
          label: 'Провод sw/ge от SC27 к разъёму T10a/3',
          kind: 'wire',
          designation: 'Дорожка 104 · Силовая линия насоса',
          wireCode: 'sw/ge 1.5 мм²',
          wireColorRu: 'Чёрный основной цвет, жёлтая продольная полоса',
          colorTrap: 'По стандарту DIN основа sw (чёрный) — плюсовая цепь, жёлтая полоса — уточнение линии потребителя.',
          voltageIdle: '0 В',
          voltageActive: '+12.2…14.0 В (при прокрутке и работе ДВС)',
          probeGuide: 'Протыкайте изоляцию только при крайней необходимости, лучше измерять с тыльной стороны пина T10a/3.',
          description: 'Идёт по левому порогу салона к лючку топливного бака.',
          pathIds: ['j17', 'w-vag-j17-sc27', 'sc27', 'w-vag-sc27-t10a', 't10a', 'w-vag-t10a-g6', 'g6'],
        },
        'w-vag-g6-31': {
          id: 'w-vag-g6-31',
          label: 'Массовый провод br от насоса G6',
          kind: 'wire',
          designation: 'Линия 31 (масса насоса)',
          wireCode: 'br 1.5 мм²',
          wireColorRu: 'Коричневый (Braun)',
          colorTrap: 'У японцев коричневый (BR) может быть сигналом датчика, а у VAG — строго масса!',
          voltageIdle: '0.00 В',
          voltageActive: 'Не выше 0.10 В относительно минуса АКБ',
          probeGuide: 'Проверьте падение напряжения на работающем насосе: 0.5 В и выше означает окисел болта массы.',
          description: 'Возвращает ток 6 А от электродвигателя насоса к кузовной шпильке 31.',
          pathIds: ['g6', 'w-vag-g6-31', 'bus31'],
        },
      },
    },
    toyota: {
      title: 'Toyota EWD: Каскад EFI Main + C/OPN и бензонасос',
      subtitle: 'Функциональные шины B+ / AM2 / IG1 · Блок J/B №1 · Массы E1 и W-B',
      schoolNote:
        'Японцы не рисуют вертикальные дорожки 101–104 — они объединяют цепи внутри серых рамок Junction Block (J/B). Главная ловушка цветов: L = синий (bLue), а W-B (белый с чёрной полосой) = масса!',
      nodes: [
        { id: 'busBplus', x: 40, y: 24, w: 270, h: 34, title: 'Шина B+ (Постоянный +12 В)', accent: 'bus' },
        { id: 'busAM2', x: 340, y: 24, w: 280, h: 34, title: 'Шина AM2 → IG1 / IG2 (+12 В IGN)', accent: 'bus' },
        { id: 'jb1', x: 60, y: 92, w: 540, h: 146, title: 'J/B №1 (Подкапотный монтажный блок)', subtitle: 'Предохранитель EFI 20 А · Внутренние шины', accent: 'splice' },
        { id: 'efiMain', x: 96, y: 136, w: 145, h: 80, title: 'Реле EFI Main', subtitle: 'Пин 5→3 (High-Side)', accent: 'relay' },
        { id: 'copn', x: 376, y: 136, w: 155, h: 80, title: 'Реле C/OPN', subtitle: 'Circuit Opening Relay', accent: 'relay' },
        { id: 'ecm', x: 88, y: 282, w: 215, h: 72, title: 'ECM (ЭБУ ДВС)', subtitle: 'IGSW · MREL (+) · FC (-)', accent: 'ecu' },
        { id: 'pump', x: 410, y: 282, w: 165, h: 72, title: 'Fuel Pump (В баке)', subtitle: 'Разъём F12 / Пин 4→5', accent: 'load' },
        { id: 'e1', x: 120, y: 406, w: 150, h: 42, title: 'Масса E1 (на ГБЦ)', accent: 'ground' },
        { id: 'wbGround', x: 422, y: 406, w: 145, h: 42, title: 'Масса кузова (W-B)', accent: 'ground' },
      ],
      wires: [
        { id: 'w-toy-bplus-efi', d: 'M 135 58 L 135 136', stroke: '#ef4444', label: 'W-R (B+)', labelX: 142, labelY: 82 },
        { id: 'w-toy-am2-ecm', d: 'M 555 58 L 555 256 L 265 256 L 265 282', stroke: '#1e293b', stripe: '#f8fafc', label: 'B-W (IG1)', labelX: 430, labelY: 248 },
        { id: 'w-toy-ecm-efi', d: 'M 135 282 L 135 216', stroke: '#f97316', label: 'MREL (+12В)', labelX: 54, labelY: 258 },
        { id: 'w-toy-efi-copn', d: 'M 241 176 L 376 176', stroke: '#2563eb', stripe: '#f8fafc', label: 'L-W (+B)', labelX: 282, labelY: 166 },
        { id: 'w-toy-ecm-copn', d: 'M 225 282 L 225 264 L 415 264 L 415 216', stroke: '#22c55e', stripe: '#ef4444', label: 'FC (-)', labelX: 315, labelY: 256 },
        { id: 'w-toy-copn-pump', d: 'M 495 216 L 495 282', stroke: '#2563eb', stripe: '#f8fafc', label: 'L-W (Сила)', labelX: 503, labelY: 256 },
        { id: 'w-toy-ecm-e1', d: 'M 195 354 L 195 406', stroke: '#f8fafc', stripe: '#0f172a', label: 'W-B (E1)', labelX: 202, labelY: 386 },
        { id: 'w-toy-pump-wb', d: 'M 495 354 L 495 406', stroke: '#f8fafc', stripe: '#0f172a', label: 'W-B', labelX: 503, labelY: 386 },
      ],
      defaultItemId: 'copn',
      items: {
        busBplus: {
          id: 'busBplus',
          label: 'Шина B+ (Постоянный плюс)',
          kind: 'bus',
          designation: 'B+ / BAT',
          wireCode: 'W-R (White-Red)',
          wireColorRu: 'Белый с красной полосой',
          voltageIdle: '+12.5 В',
          voltageActive: '+14.0 В',
          probeGuide: 'Проверяется на входе предохранителя EFI (20 А) в блоке J/B №1.',
          description: 'Постоянное питание от клеммы АКБ через силовую вставку ALT / MAIN.',
          pathIds: ['busBplus', 'w-toy-bplus-efi', 'efiMain'],
        },
        busAM2: {
          id: 'busAM2',
          label: 'Шины AM2 и IG1 (Замок зажигания)',
          kind: 'bus',
          designation: 'AM2 → IG1 / IG2',
          wireCode: 'B-W (Black-White)',
          wireColorRu: 'Чёрный с белой полосой',
          colorTrap: 'В Toyota B-W — это НЕ масса, а силовой плюс зажигания или стартера!',
          voltageIdle: '0 В',
          voltageActive: '+12.2 В при IGN ON и на стартере',
          probeGuide: 'Если приборка горит, а ЭБУ спит — проверьте пред AM2 (30 А) и сигнал IGSW на ECM.',
          description: 'Питает цепи зажигания и пробуждает блок управления двигателем ECM.',
          pathIds: ['busAM2', 'w-toy-am2-ecm', 'ecm'],
        },
        jb1: {
          id: 'jb1',
          label: 'Блок J/B №1 (Junction Block)',
          kind: 'component',
          designation: 'Engine Room J/B No.1',
          voltageIdle: '+12.5 В на шине B+',
          voltageActive: 'Перемыкает предохранители и реле по внутренним медным шинам',
          probeGuide: 'При попадании влаги внутрь J/B питание заходит в разъём 1A, но не выходит из 1B даже при целых предах.',
          description: 'Монтажный блок с внутренними жёсткими дорожками; на схеме выделен пунктирным контуром.',
          pathIds: ['jb1', 'efiMain', 'copn'],
        },
        efiMain: {
          id: 'efiMain',
          label: 'Главное реле EFI Main',
          kind: 'component',
          designation: 'EFI MAIN Relay',
          wireCode: 'Выход L-W (Синий с белой полосой)',
          wireColorRu: 'L = Blue (Синий), W = White (Белая полоса)',
          voltageIdle: '0 В на выходе',
          voltageActive: '+12.4 В при включении зажигания (управляется +12 В от пина MREL!)',
          probeGuide: 'Фишка Toyota: ECM выдаёт на EFI Main не минус, а +12 В (High-Side) с пина MREL!',
          description: 'Подаёт питание +B на ЭБУ, форсунки и на силовой вход реле насоса C/OPN.',
          pathIds: ['busBplus', 'w-toy-bplus-efi', 'efiMain', 'w-toy-ecm-efi', 'w-toy-efi-copn', 'copn'],
        },
        copn: {
          id: 'copn',
          label: 'Реле топливного насоса C/OPN',
          kind: 'component',
          designation: 'C/OPN (Circuit Opening Relay)',
          wireCode: 'L-W (Синий с белым)',
          wireColorRu: 'Синий основной цвет с белой полосой',
          colorTrap: 'Буква L в азиатских схемах = Синий (bLue), а НЕ Left и НЕ Light!',
          voltageIdle: '0 В на катушке (нет +B пока не включится EFI Main)',
          voltageActive: '+12.2 В на выходе к насосу при прокрутке и работе мотора',
          probeGuide: 'Подайте питание на пин FC контролькой с минуса (или перемкните +B и FP на старых DLC1) — насос должен зажужжать.',
          description: 'Двухступенчатая защита: получает плюс от EFI Main и минус FC от ECM только при импульсах ДПКВ (NE).',
          pathIds: ['efiMain', 'w-toy-efi-copn', 'copn', 'w-toy-ecm-copn', 'ecm', 'w-toy-copn-pump', 'pump'],
        },
        ecm: {
          id: 'ecm',
          label: 'Блок управления двигателем ECM',
          kind: 'ecu',
          designation: 'ECM (Engine Control Module)',
          wireCode: 'IGSW / MREL / FC / E1',
          wireColorRu: 'Сигнальная логика + массы на ГБЦ',
          voltageIdle: 'BATT: +12.5 В · IGSW: 0 В',
          voltageActive: 'IGSW: +12.2 В · MREL: +12 В · FC: 0.1 В (при вращении ДПКВ)',
          probeGuide: 'Сначала проверьте E1 (масса на ГБЦ) и питание IGSW, иначе ECM не поднимет MREL.',
          description: 'Включает главное реле плюсом (MREL), а реле насоса — минусом (FC).',
          pathIds: ['ecm', 'w-toy-am2-ecm', 'w-toy-ecm-efi', 'w-toy-ecm-copn', 'w-toy-ecm-e1', 'e1'],
        },
        pump: {
          id: 'pump',
          label: 'Топливный насос в баке',
          kind: 'component',
          designation: 'Fuel Pump Assembly',
          wireCode: 'L-W (плюс) / W-B (масса)',
          wireColorRu: 'Сине-белый (+) / Бело-чёрный (-)',
          voltageIdle: '0 В',
          voltageActive: '+12.0…13.8 В только при прокрутке стартером или заведённом ДВС',
          probeGuide: 'На большинстве Toyota насос НЕ качает 2 секунды при простом включении зажигания — крутите стартер во время замера!',
          description: 'Электронасос погружного типа; питается через реле C/OPN.',
          pathIds: ['copn', 'w-toy-copn-pump', 'pump', 'w-toy-pump-wb', 'wbGround'],
        },
        e1: {
          id: 'e1',
          label: 'Силовая масса ЭБУ (E1)',
          kind: 'ground',
          designation: 'Точка массы E1 (на ГБЦ / впускном коллекторе)',
          wireCode: 'W-B (White-Black)',
          wireColorRu: 'Белый с чёрной полосой — стандарт массы Toyota',
          colorTrap: 'Никогда не путайте E1 (силовая масса на двигатель) и E2 (чистая сигнальная масса датчиков внутри ECM)!',
          voltageIdle: '0.00 В',
          voltageActive: '< 0.08 В при прокрутке',
          probeGuide: 'Если после ремонта ГБЦ забыли прикрутить косичку E1 — мотор не заведётся, не будет искры и впрыска.',
          description: 'Главная масса блока управления двигателем ECM.',
          pathIds: ['ecm', 'w-toy-ecm-e1', 'e1'],
        },
        wbGround: {
          id: 'wbGround',
          label: 'Кузовная масса W-B',
          kind: 'ground',
          designation: 'Масса кузова (точка в пороге/багажнике)',
          wireCode: 'W-B (White-Black)',
          wireColorRu: 'Белый с чёрной полосой',
          colorTrap: 'Почти у всех японцев Toyota/Lexus стандартный цвет провода массы — W-B!',
          voltageIdle: '0.00 В',
          voltageActive: '< 0.10 В под током насоса',
          probeGuide: 'Проверяйте падение напряжения между контактом W-B на фишке насоса и кузовом.',
          description: 'Силовой возвратный путь тока топливного насоса на массу автомобиля.',
          pathIds: ['pump', 'w-toy-pump-wb', 'wbGround'],
        },
        'w-toy-efi-copn': {
          id: 'w-toy-efi-copn',
          label: 'Цепь L-W (после реле EFI Main)',
          kind: 'wire',
          designation: 'Шина +B внутри J/B №1',
          wireCode: 'L-W (Blue-White)',
          wireColorRu: 'Синий (L) с белой полосой (W)',
          colorTrap: 'Запомните: L = Blue! Многие ищут светлый или левый провод и не находят его в жгуте.',
          voltageIdle: '0 В',
          voltageActive: '+12.4 В при включённом зажигании',
          probeGuide: 'Если здесь 0 В — не вините реле C/OPN и насос, проблема выше: в реле EFI Main или преде EFI.',
          description: 'Передаёт питание от главного реле на катушку и силовую ногу реле насоса C/OPN.',
          pathIds: ['efiMain', 'w-toy-efi-copn', 'copn', 'w-toy-copn-pump', 'pump'],
        },
        'w-toy-pump-wb': {
          id: 'w-toy-pump-wb',
          label: 'Массовый провод W-B от бензонасоса',
          kind: 'wire',
          designation: 'Возврат на кузов',
          wireCode: 'W-B (White-Black)',
          wireColorRu: 'Белый с чёрной полосой',
          colorTrap: 'В Toyota W-B — это земля! А B-W (чёрный с белым) — это плюс зажигания/стартера!',
          voltageIdle: '0.00 В',
          voltageActive: '< 0.10 В',
          probeGuide: 'Замеряйте вольтметром между пином W-B и неокрашенным болтом кузова при работе насоса.',
          description: 'Провод массы от модуля топливного насоса к кузову.',
          pathIds: ['pump', 'w-toy-pump-wb', 'wbGround'],
        },
      },
    },
    ford: {
      title: 'Ford / Mitchell1: Цепь топливного насоса (Circuit 104, S112, G101)',
      subtitle: 'Power Distribution: Hot at all times · Hot in Run/Start · AWG сечения',
      schoolNote:
        'Американцы пишут логику питания словами ("Hot at all times"), каждому проводу дают номер цепи (Circuit 104), а по номеру спайки/разъёма/массы (100–199) сразу ясно, что узел под капотом!',
      nodes: [
        { id: 'hotAll', x: 40, y: 24, w: 270, h: 34, title: 'Hot at all times (Пост. +12 В)', accent: 'bus' },
        { id: 'hotRun', x: 340, y: 24, w: 280, h: 34, title: 'Hot in Run / Start (Зажигание)', accent: 'bus' },
        { id: 'f24', x: 96, y: 92, w: 120, h: 46, title: 'Fuse F24 (20 А)', subtitle: 'В блоке BJB', accent: 'splice' },
        { id: 'fpRelay', x: 255, y: 152, w: 155, h: 74, title: 'Fuel Pump Relay', subtitle: 'Пин 30→87 · 86→85', accent: 'relay' },
        { id: 'pcm', x: 470, y: 152, w: 140, h: 74, title: 'PCM (ЭБУ)', subtitle: 'FP Control (Low-Side)', accent: 'ecu' },
        { id: 's112', x: 148, y: 268, w: 92, h: 48, title: 'Спайка S112', subtitle: 'Разветвление 104', accent: 'splice' },
        { id: 'c102', x: 315, y: 268, w: 112, h: 48, title: 'Разъём C102', subtitle: 'Переход жгута (пин 4)', accent: 'splice' },
        { id: 'fpMotor', x: 300, y: 355, w: 145, h: 62, title: 'Fuel Pump Motor', subtitle: 'Модуль в баке', accent: 'load' },
        { id: 'g101', x: 495, y: 364, w: 115, h: 52, title: 'Масса G101', subtitle: 'У левого лонжерона', accent: 'ground' },
      ],
      wires: [
        { id: 'w-ford-hot-f24', d: 'M 156 58 L 156 92', stroke: '#ef4444', label: 'RED 14 AWG', labelX: 164, labelY: 78 },
        { id: 'w-ford-f24-relay', d: 'M 156 138 L 156 184 L 255 184', stroke: '#ef4444', label: 'RED 14 AWG', labelX: 166, labelY: 174 },
        { id: 'w-ford-run-relay', d: 'M 400 58 L 400 152', stroke: '#ec4899', label: 'Circuit 104 DK BLU/WHT', labelX: 406, labelY: 108 },
        { id: 'w-ford-pcm-relay', d: 'M 470 190 L 410 190', stroke: '#22c55e', label: 'LT GRN/YEL (-)', labelX: 414, labelY: 180 },
        { id: 'w-ford-relay-s112', d: 'M 290 226 L 290 248 L 194 248 L 194 268', stroke: '#1d4ed8', stripe: '#f8fafc', label: 'Ckt 104 DK BLU/WHT', labelX: 82, labelY: 242 },
        { id: 'w-ford-s112-c102', d: 'M 240 292 L 315 292', stroke: '#1d4ed8', stripe: '#f8fafc', label: '104 DK BLU/WHT 16 AWG', labelX: 238, labelY: 325 },
        { id: 'w-ford-c102-pump', d: 'M 371 316 L 371 355', stroke: '#1d4ed8', stripe: '#f8fafc', label: 'DK BLU/WHT', labelX: 378, labelY: 340 },
        { id: 'w-ford-pump-g101', d: 'M 445 388 L 495 388', stroke: '#1e293b', label: 'BLK 16 AWG', labelX: 448, labelY: 378 },
      ],
      defaultItemId: 's112',
      items: {
        hotAll: {
          id: 'hotAll',
          label: 'Шина Hot at all times',
          kind: 'bus',
          designation: 'Power Distribution: Hot at all times',
          wireCode: 'RED 14 AWG (≈ 2.0 мм²)',
          wireColorRu: 'Красный, толщина по американскому калибру 14 AWG',
          voltageIdle: '+12.5 В',
          voltageActive: '+14.0 В',
          probeGuide: 'Всегда под напряжением, даже при выключенном ключе (аналог немецкой клеммы 30).',
          description: 'Питает силовой контакт 30 реле насоса через предохранитель F24.',
          pathIds: ['hotAll', 'w-ford-hot-f24', 'f24', 'w-ford-f24-relay', 'fpRelay'],
        },
        hotRun: {
          id: 'hotRun',
          label: 'Шина Hot in Run / Start',
          kind: 'bus',
          designation: 'Power Distribution: Hot in Run/Start',
          wireCode: 'DK BLU/WHT (Dark Blue / White)',
          wireColorRu: 'Тёмно-синий с белой полосой',
          voltageIdle: '0 В',
          voltageActive: '+12.2…14.0 В (включая режим стартера)',
          probeGuide: 'Надёжная диагностическая шина (аналог клеммы 15): не отключается на время прокрутки стартера.',
          description: 'Питает обмотку реле топливного насоса (пин 86).',
          pathIds: ['hotRun', 'w-ford-run-relay', 'fpRelay'],
        },
        f24: {
          id: 'f24',
          label: 'Предохранитель F24 (20 А)',
          kind: 'component',
          designation: 'BJB Fuse F24 (20 A)',
          voltageIdle: '+12.5 В на обеих ножках',
          voltageActive: '+14.0 В под нагрузкой',
          probeGuide: 'Проверяйте лампой 21 Вт: при сгоревшем F24 реле щёлкает, но насос молчит.',
          description: 'Находится в подкапотном блоке BJB (Battery Junction Box).',
          pathIds: ['hotAll', 'w-ford-hot-f24', 'f24', 'w-ford-f24-relay', 'fpRelay'],
        },
        fpRelay: {
          id: 'fpRelay',
          label: 'Реле топливного насоса (FP Relay)',
          kind: 'component',
          designation: 'Fuel Pump Relay',
          voltageIdle: '0 В на пине 87',
          voltageActive: '+12.4 В при команде PCM на 1.5 сек и при работе двигателя',
          probeGuide: 'Пин 30 — постоянный плюс, пин 86 — Hot in Run/Start, пин 85 — минус от PCM.',
          description: 'Коммутирует цепь Circuit 104 к спайке S112 и насосу.',
          pathIds: ['f24', 'w-ford-f24-relay', 'fpRelay', 'w-ford-pcm-relay', 'pcm', 'w-ford-relay-s112', 's112'],
        },
        pcm: {
          id: 'pcm',
          label: 'Блок управления PCM',
          kind: 'ecu',
          designation: 'PCM (Powertrain Control Module)',
          wireCode: 'LT GRN/YEL',
          wireColorRu: 'Светло-зелёный с жёлтой полосой',
          voltageIdle: '+12 В (обрыв управления)',
          voltageActive: '0.1 В (активный Low-Side минус)',
          probeGuide: 'Если PCM не даёт минус на 85-й пин реле при IGN ON, проверьте сам PCM и сигнал иммобилайзера PATS.',
          description: 'Управляет топливным насосом и следит за сигналом ДПКВ.',
          pathIds: ['pcm', 'w-ford-pcm-relay', 'fpRelay'],
        },
        s112: {
          id: 's112',
          label: 'Жгутовая спайка S112',
          kind: 'component',
          designation: 'Splice S112 (Circuit 104)',
          wireCode: '104 DK BLU/WHT 16 AWG',
          wireColorRu: 'Тёмно-синий с белой полосой (16 AWG ≈ 1.3 мм²)',
          voltageIdle: '0 В',
          voltageActive: '+12.2 В при работе насоса',
          probeGuide: 'Цифра 112 (диапазон 100–199) сразу подсказывает локацию: спайка находится ПОД КАПОТОМ! Ищите зелёный окисел в гофре.',
          description: 'Точка заводской опрессовки/сварки проводов в подкапотном жгуте, раздающая Circuit 104 на насос и подогрев/контроль.',
          pathIds: ['fpRelay', 'w-ford-relay-s112', 's112', 'w-ford-s112-c102', 'c102', 'w-ford-c102-pump', 'fpMotor'],
        },
        c102: {
          id: 'c102',
          label: 'Переходной разъём C102 (пин 4)',
          kind: 'component',
          designation: 'Connector C102 / Pin 4',
          wireCode: '104 DK BLU/WHT',
          wireColorRu: 'Тёмно-синий с белой полосой',
          voltageIdle: '0 В',
          voltageActive: '+12.0 В под нагрузкой насоса',
          probeGuide: 'Префикс C1xx = разъём под капотом (на моторном щите). Измерьте падение напряжения до и после C102.',
          description: 'Соединяет подкапотный жгут с салонным жгутом, идущим к баку.',
          pathIds: ['s112', 'w-ford-s112-c102', 'c102', 'w-ford-c102-pump', 'fpMotor'],
        },
        fpMotor: {
          id: 'fpMotor',
          label: 'Топливный насос (Fuel Pump Motor)',
          kind: 'component',
          designation: 'Fuel Pump Assembly',
          wireCode: 'DK BLU/WHT (+) · BLK (-)',
          wireColorRu: 'Тёмно-синий/белый (+) · Чёрный (-)',
          voltageIdle: '0 В',
          voltageActive: '+11.8…13.6 В',
          probeGuide: 'Проверяйте напряжение на разъёме бака одновременно между DK BLU/WHT и BLK под нагрузкой.',
          description: 'Электродвигатель насоса; качает топливо в рампу.',
          pathIds: ['c102', 'w-ford-c102-pump', 'fpMotor', 'w-ford-pump-g101', 'g101'],
        },
        g101: {
          id: 'g101',
          label: 'Точка массы G101',
          kind: 'ground',
          designation: 'Ground G101 (под капотом / лонжерон)',
          wireCode: 'BLK (Black) 16 AWG',
          wireColorRu: 'Чёрный — в американской школе это МАССА!',
          colorTrap: 'Внимание! В отличие от немцев (где чёрный = IGN +15), в Ford / GM / Mitchell1 провод BLK — это масса!',
          voltageIdle: '0.00 В',
          voltageActive: '< 0.10 В относительно минуса АКБ',
          probeGuide: 'G101 находится в диапазоне 100–199, то есть в моторном отсеке. Очистите болт от реагентов!',
          description: 'Штатная шпилька массы на левом крыле/лонжероне.',
          pathIds: ['fpMotor', 'w-ford-pump-g101', 'g101'],
        },
        'w-ford-s112-c102': {
          id: 'w-ford-s112-c102',
          label: 'Провод Circuit 104 DK BLU/WHT',
          kind: 'wire',
          designation: 'Circuit 104 · 16 AWG',
          wireCode: 'DK BLU/WHT',
          wireColorRu: 'Тёмно-синий (Dark Blue) с белой (White) полосой',
          colorTrap: 'Чем меньше число AWG, тем толще провод: 14 AWG толще, чем 16 AWG!',
          voltageIdle: '0 В',
          voltageActive: '+12.1…13.8 В при работе насоса',
          probeGuide: 'Номер цепи 104 остаётся единым на всех листах схемы, даже если провод уходит через несколько разъёмов.',
          description: 'Основная питающая жила цепи топливного насоса.',
          pathIds: ['fpRelay', 'w-ford-relay-s112', 's112', 'w-ford-s112-c102', 'c102', 'w-ford-c102-pump', 'fpMotor'],
        },
        'w-ford-pump-g101': {
          id: 'w-ford-pump-g101',
          label: 'Массовый провод BLK к G101',
          kind: 'wire',
          designation: 'Ground Wire · 16 AWG',
          wireCode: 'BLK (Black)',
          wireColorRu: 'Чёрный (Black) — масса',
          colorTrap: 'Классика Ford/GM: чёрный провод BLK всегда на земле, розовый PNK — зажигание.',
          voltageIdle: '0.00 В',
          voltageActive: '< 0.10 В',
          probeGuide: 'Замеряйте падение напряжения на BLK проводе: рост вольтажа при включении насоса указывает на ржавый болт G101.',
          description: 'Минусовой провод от бензонасоса до точки массы G101.',
          pathIds: ['fpMotor', 'w-ford-pump-g101', 'g101'],
        },
      },
    },
  },
  headlight: {
    vag: {
      title: 'VAG ElsaWin: Ближний свет фар через блок BCM J519',
      subtitle: 'Дорожки 101–104 · Шина 30 / Шина X · Переключатель E1 · Разъём T10a/3',
      schoolNote:
        'В современных VAG нет привычного реле фар — блок бортовой сети J519 (BCM) коммутирует лампы M29/M31 мощными электронными ключами и контролирует ток каждой лампы.',
      trackLabels: [
        { x: 120, text: '101' },
        { x: 260, text: '102' },
        { x: 400, text: '103' },
        { x: 540, text: '104' },
      ],
      nodes: [
        { id: 'bus30', x: 40, y: 24, w: 580, h: 32, title: 'Шина 30 (Силовой +12 В от АКБ)', accent: 'bus' },
        { id: 'busX', x: 40, y: 68, w: 580, h: 32, title: 'Шина 15 / X (Зажигание, разгрузочная)', accent: 'bus' },
        { id: 'e1', x: 75, y: 145, w: 130, h: 66, title: 'E1', subtitle: 'Переключатель света', accent: 'splice' },
        { id: 'sb16', x: 350, y: 145, w: 110, h: 52, title: 'SB16 (30 А)', subtitle: 'Питание света в J519', accent: 'splice' },
        { id: 'j519', x: 170, y: 252, w: 225, h: 72, title: 'J519 (BCM)', subtitle: 'Блок бортовой сети (T52c / T52a)', accent: 'ecu' },
        { id: 't10a3', x: 465, y: 264, w: 115, h: 48, title: 'T10a/3', subtitle: 'Разъём левой фары', accent: 'splice' },
        { id: 'm29', x: 462, y: 354, w: 122, h: 60, title: 'M29', subtitle: 'Лампа ближнего света L', accent: 'load' },
        { id: 'bus31', x: 40, y: 446, w: 580, h: 32, title: 'Шина 31 (Масса кузова под фарой)', accent: 'ground' },
      ],
      wires: [
        { id: 'w-vl-x-e1', d: 'M 140 100 L 140 145', stroke: '#1e293b', stripe: '#eab308', label: 'sw/ge', labelX: 148, labelY: 126 },
        { id: 'w-vl-e1-j519', d: 'M 140 211 L 140 288 L 170 288', stroke: '#f8fafc', stripe: '#1e293b', label: 'ws/sw', labelX: 76, labelY: 258 },
        { id: 'w-vl-30-sb16', d: 'M 405 56 L 405 145', stroke: '#ef4444', label: 'rt 2.5', labelX: 413, labelY: 122 },
        { id: 'w-vl-sb16-j519', d: 'M 370 197 L 370 252', stroke: '#ef4444', stripe: '#eab308', label: 'rt/ge', labelX: 378, labelY: 230 },
        { id: 'w-vl-j519-t10a', d: 'M 395 288 L 465 288', stroke: '#eab308', stripe: '#1e293b', label: 'ge/sw 1.5', labelX: 402, labelY: 278 },
        { id: 'w-vl-t10a-m29', d: 'M 522 312 L 522 354', stroke: '#eab308', stripe: '#1e293b', label: 'T10a/3', labelX: 530, labelY: 338 },
        { id: 'w-vl-m29-31', d: 'M 522 414 L 522 446', stroke: '#92400e', label: 'br 1.5', labelX: 530, labelY: 434 },
        { id: 'w-vl-j519-31', d: 'M 260 324 L 260 446', stroke: '#92400e', label: 'br 2.5', labelX: 268, labelY: 390 },
      ],
      defaultItemId: 'j519',
      items: {
        bus30: {
          id: 'bus30',
          label: 'Шина 30 (Питание BCM J519)',
          kind: 'bus',
          designation: 'Клемма 30',
          wireCode: 'rt (Красный)',
          wireColorRu: 'Постоянный +12 В от АКБ',
          voltageIdle: '+12.5 В',
          voltageActive: '+14.0 В',
          probeGuide: 'Проверяйте наличие +12 В на обоих плечах силового преда SB16.',
          description: 'Питает силовую группу выходных транзисторов фар внутри блока J519.',
          pathIds: ['bus30', 'w-vl-30-sb16', 'sb16', 'w-vl-sb16-j519', 'j519'],
        },
        busX: {
          id: 'busX',
          label: 'Разгрузочная шина X (75)',
          kind: 'bus',
          designation: 'Клемма X',
          wireCode: 'sw/ge (Чёрно-жёлтый)',
          wireColorRu: 'Чёрный с жёлтой полосой — шина разгрузки',
          colorTrap: 'В отличие от клеммы 15, шина X ОТКЛЮЧАЕТСЯ на время работы стартера, чтобы фары не крали ток при запуске!',
          voltageIdle: '0 В (при выкл. зажигании)',
          voltageActive: '+12.3 В при IGN ON, пропадает на старте',
          probeGuide: 'Если ближний гаснет на прокрутке — это не поломка, а штатная работа шины X!',
          description: 'Подаёт сигнал на переключатель света E1.',
          pathIds: ['busX', 'w-vl-x-e1', 'e1'],
        },
        e1: {
          id: 'e1',
          label: 'Переключатель света E1',
          kind: 'component',
          designation: 'E1 (Light Switch)',
          wireCode: 'ws/sw (Бело-чёрный)',
          wireColorRu: 'Сигнальный провод запроса в J519',
          voltageIdle: '0 В',
          voltageActive: '+12 В при положении "Ближний свет"',
          probeGuide: 'Через сканер в блоке J519 (09 блок, Измеряемые величины) видно, видит ли BCM положение переключателя E1.',
          description: 'Отправляет команду включения ближнего света в блок бортовой сети J519.',
          pathIds: ['busX', 'w-vl-x-e1', 'e1', 'w-vl-e1-j519', 'j519'],
        },
        sb16: {
          id: 'sb16',
          label: 'Силовой предохранитель SB16',
          kind: 'component',
          designation: 'SB16 (30 А)',
          wireCode: 'rt/ge (Красно-жёлтый)',
          wireColorRu: 'Красный с жёлтой полосой',
          voltageIdle: '+12.5 В',
          voltageActive: '+13.8 В под нагрузкой фар',
          probeGuide: 'На современных VAG один крупный предохранитель защищает целую группу выходов BCM.',
          description: 'Питает левый силовой канал блока J519.',
          pathIds: ['bus30', 'w-vl-30-sb16', 'sb16', 'w-vl-sb16-j519', 'j519'],
        },
        j519: {
          id: 'j519',
          label: 'Блок бортовой сети J519 (BCM)',
          kind: 'ecu',
          designation: 'J519 (Onboard Supply Control Unit)',
          wireCode: 'Выход на левую фару: ge/sw (Жёлто-чёрный)',
          wireColorRu: 'Жёлтый с чёрной полосой',
          voltageIdle: '0 В на выходе к фаре',
          voltageActive: '+12.2…13.5 В (ШИМ-стабилизация ~90% для ресурса ламп)',
          probeGuide: 'Если лампа сгорела или было КЗ, J519 может отключить выход до устранения ошибки и перезапуска зажигания!',
          description: 'Управляет фарами через защищённые электронные ключи без внешних реле.',
          pathIds: ['e1', 'w-vl-e1-j519', 'sb16', 'w-vl-sb16-j519', 'j519', 'w-vl-j519-t10a', 't10a3', 'w-vl-t10a-m29', 'm29'],
        },
        t10a3: {
          id: 't10a3',
          label: 'Разъём фары T10a/3',
          kind: 'component',
          designation: 'T10a/3 (10-пиновый разъём фары, пин 3)',
          wireCode: 'ge/sw 1.5 мм²',
          wireColorRu: 'Жёлтый с чёрной полосой',
          voltageIdle: '0 В',
          voltageActive: '+12.2 В при включённом ближнем свете',
          probeGuide: 'Осмотрите пин 3 на подплавление пластика: лампы H7 греют контакты при плохом прижиме.',
          description: 'Ввод питания ближнего света непосредственно на корпус фары.',
          pathIds: ['j519', 'w-vl-j519-t10a', 't10a3', 'w-vl-t10a-m29', 'm29'],
        },
        m29: {
          id: 'm29',
          label: 'Лампа ближнего света M29',
          kind: 'component',
          designation: 'M29 (Left Low Beam Bulb)',
          wireCode: 'ge/sw (+) · br (-)',
          wireColorRu: 'Жёлто-чёрный (+) · Коричневый (-)',
          voltageIdle: '0 В',
          voltageActive: '+12.0…13.5 В между пином 3 и массой br',
          probeGuide: 'При проверке фары на снятом разъёме помните: J519 проверяет нагрузку и без лампы может отрубить выход через 2 секунды!',
          description: 'Нить ближнего света 55 Вт (ток ~4.5 А).',
          pathIds: ['t10a3', 'w-vl-t10a-m29', 'm29', 'w-vl-m29-31', 'bus31'],
        },
        bus31: {
          id: 'bus31',
          label: 'Шина 31 (Масса фары)',
          kind: 'ground',
          designation: 'Клемма 31',
          wireCode: 'br (Braun)',
          wireColorRu: 'Коричневый — всегда масса в DIN!',
          voltageIdle: '0.00 В',
          voltageActive: '< 0.10 В при горящей фаре',
          probeGuide: 'Тусклый свет и одновременное тление поворотника = плохая масса br на кузове.',
          description: 'Масса ламп и блока J519.',
          pathIds: ['m29', 'w-vl-m29-31', 'j519', 'w-vl-j519-31', 'bus31'],
        },
        'w-vl-j519-t10a': {
          id: 'w-vl-j519-t10a',
          label: 'Провод ge/sw от J519 к фаре',
          kind: 'wire',
          designation: 'Линия ближнего света',
          wireCode: 'ge/sw 1.5 мм²',
          wireColorRu: 'Жёлтый основной (Gelb) с чёрной полосой (Schwarz)',
          colorTrap: 'По DIN жёлтый (ge) — традиционный цвет ближнего света, белый (ws) — дальнего!',
          voltageIdle: '0 В',
          voltageActive: '+12.2…13.5 В (ШИМ)',
          probeGuide: 'Проверяйте целостность под нагрузкой лампы 21–55 Вт, но не перегружайте выход J519 коротким замыканием.',
          description: 'Идёт от блока BCM под рулём к левой передней фаре.',
          pathIds: ['j519', 'w-vl-j519-t10a', 't10a3', 'w-vl-t10a-m29', 'm29'],
        },
      },
    },
    toyota: {
      title: 'Toyota EWD: Ближний свет фар (H-LP Relay, J/B №1, Dimmer SW)',
      subtitle: 'Управление минусом (Low-Side) через подрулевой переключатель · Масса E1 / W-B',
      schoolNote:
        'Классика Toyota: +12 В приходит на общую точку фар и катушку реле H-LP, а подрулевой переключатель замыкает цепь НА МАССУ W-B! Плюс на лампе есть даже с одной стороны при выключенном свете — будьте внимательны!',
      nodes: [
        { id: 'busBplus', x: 40, y: 24, w: 330, h: 34, title: 'Шина B+ (Постоянный +12 В)', accent: 'bus' },
        { id: 'busIG1', x: 390, y: 24, w: 230, h: 34, title: 'Шина AM2 / IG1 (+12 В)', accent: 'bus' },
        { id: 'jb1', x: 60, y: 92, w: 540, h: 144, title: 'J/B №1 (Подкапотный монтажный блок)', subtitle: 'Реле H-LP + Предохранители H-LP LH / RH 10 А', accent: 'splice' },
        { id: 'hlpRelay', x: 110, y: 136, w: 155, h: 76, title: 'Реле H-LP', subtitle: 'Headlight Relay (5→3)', accent: 'relay' },
        { id: 'fuseLH', x: 380, y: 146, w: 155, h: 58, title: 'Пред H-LP LH 10 А', subtitle: 'Левая фара внутри J/B', accent: 'splice' },
        { id: 'dimmer', x: 96, y: 282, w: 185, h: 68, title: 'Подрулевой Dimmer SW', subtitle: 'Замыкает катушку на массу', accent: 'ecu' },
        { id: 'headlamp', x: 392, y: 282, w: 175, h: 68, title: 'Фара LH (Low Beam)', subtitle: 'Цвет L-W (+), W-B (-)', accent: 'load' },
        { id: 'gndWB', x: 240, y: 408, w: 210, h: 42, title: 'Точка массы кузова (W-B / E1)', accent: 'ground' },
      ],
      wires: [
        { id: 'w-tl-b-rel', d: 'M 185 58 L 185 136', stroke: '#ef4444', label: 'W-R (B+)', labelX: 194, labelY: 82 },
        { id: 'w-tl-rel-fuse', d: 'M 265 174 L 380 174', stroke: '#ef4444', stripe: '#f8fafc', label: 'R-W', labelX: 306, labelY: 164 },
        { id: 'w-tl-rel-dim', d: 'M 185 212 L 185 282', stroke: '#2563eb', stripe: '#f8fafc', label: 'L-W (Упр. -)', labelX: 193, labelY: 254 },
        { id: 'w-tl-fuse-lamp', d: 'M 475 204 L 475 282', stroke: '#2563eb', stripe: '#f8fafc', label: 'L-W 1.25', labelX: 483, labelY: 254 },
        { id: 'w-tl-dim-gnd', d: 'M 185 350 L 185 428 L 240 428', stroke: '#f8fafc', stripe: '#0f172a', label: 'W-B', labelX: 142, labelY: 394 },
        { id: 'w-tl-lamp-gnd', d: 'M 475 350 L 475 428 L 450 428', stroke: '#f8fafc', stripe: '#0f172a', label: 'W-B (Масса)', labelX: 482, labelY: 394 },
      ],
      defaultItemId: 'hlpRelay',
      items: {
        busBplus: {
          id: 'busBplus',
          label: 'Шина B+ (Постоянный +12 В)',
          kind: 'bus',
          designation: 'B+',
          wireCode: 'W-R (Бело-красный)',
          wireColorRu: 'Питание от плавкой вставки HEAD MAIN',
          voltageIdle: '+12.5 В',
          voltageActive: '+14.0 В',
          probeGuide: 'На многих Toyota фары могут гореть даже без ключа (от B+), и выключаются контроллером или при открытии двери.',
          description: 'Силовое питание реле фар H-LP.',
          pathIds: ['busBplus', 'w-tl-b-rel', 'hlpRelay'],
        },
        busIG1: {
          id: 'busIG1',
          label: 'Шины AM2 / IG1',
          kind: 'bus',
          designation: 'AM2 / IG1',
          wireCode: 'B-W',
          wireColorRu: 'Логика автоматического выключения фар (Auto-Off)',
          voltageIdle: '0 В',
          voltageActive: '+12.2 В при зажигании',
          probeGuide: 'Используется блоком Body ECU для напоминания о невыключенном свете.',
          description: 'Контрольная шина состояния зажигания.',
          pathIds: ['busIG1'],
        },
        jb1: {
          id: 'jb1',
          label: 'Блок J/B №1 (Junction Block)',
          kind: 'component',
          designation: 'Engine Room J/B №1',
          voltageIdle: '+12.5 В на шине реле',
          voltageActive: '+12.3 В на предохранителях LH и RH',
          probeGuide: 'Выньте пред H-LP LH: если на одном из контактов 0 В при включённом свете — проверяйте реле H-LP.',
          description: 'Объединяет реле фар и отдельные предохранители левой и правой фары.',
          pathIds: ['jb1', 'hlpRelay', 'w-tl-rel-fuse', 'fuseLH'],
        },
        hlpRelay: {
          id: 'hlpRelay',
          label: 'Главное реле фар H-LP Relay',
          kind: 'component',
          designation: 'H-LP Relay',
          wireCode: 'L-W (сине-белый управления)',
          wireColorRu: 'Управляется минусом с подрулевого переключателя',
          voltageIdle: '+12.5 В на обоих концах катушки (цепь разомкнута в Dimmer SW)',
          voltageActive: 'На управляющем проводе L-W появляется 0 В (масса от подрулевого)',
          probeGuide: 'Чтобы проверить реле H-LP, замкните провод от Dimmer SW на массу контрольной лампой — фары должны зажечься!',
          description: 'Включает питание сразу на предохранители левой и правой фар.',
          pathIds: ['busBplus', 'w-tl-b-rel', 'hlpRelay', 'w-tl-rel-dim', 'dimmer', 'w-tl-rel-fuse', 'fuseLH'],
        },
        fuseLH: {
          id: 'fuseLH',
          label: 'Предохранитель H-LP LH (10 А)',
          kind: 'component',
          designation: 'H-LP LH 10 A',
          wireCode: 'L-W (Синий с белым)',
          wireColorRu: 'L = Blue (Синий)',
          voltageIdle: '0 В',
          voltageActive: '+12.3 В',
          probeGuide: 'Если не горит только одна фара — 90% виноват этот пред, лампа или разъём самой фары.',
          description: 'Защищает цепь исключительно левой фары ближнего света.',
          pathIds: ['hlpRelay', 'w-tl-rel-fuse', 'fuseLH', 'w-tl-fuse-lamp', 'headlamp'],
        },
        dimmer: {
          id: 'dimmer',
          label: 'Подрулевой переключатель (Dimmer SW)',
          kind: 'ecu',
          designation: 'Headlight & Dimmer Switch',
          wireCode: 'L-W (вход от реле) → W-B (масса)',
          wireColorRu: 'Коммутация на массу W-B',
          voltageIdle: '+12.5 В на контакте H-LP (реле подтянуто к плюсу)',
          voltageActive: '0.05 В (замкнуто на массу)',
          probeGuide: 'Подрулевой у японцев почти никогда не носит силовой ток 10 А — он просто притягивает к массе катушку реле.',
          description: 'Подаёт массу на обмотку реле H-LP и выбирает нить ближнего/дальнего света.',
          pathIds: ['hlpRelay', 'w-tl-rel-dim', 'dimmer', 'w-tl-dim-gnd', 'gndWB'],
        },
        headlamp: {
          id: 'headlamp',
          label: 'Левая фара (Low Beam)',
          kind: 'component',
          designation: 'Headlight LH',
          wireCode: 'L-W (+) / W-B (-)',
          wireColorRu: 'Сине-белый (+) / Бело-чёрный (-)',
          colorTrap: 'L = Синий! Не перепутайте с LG (Light Green — салатовый).',
          voltageIdle: '0 В',
          voltageActive: '+12.1 В на L-W, < 0.1 В на W-B',
          probeGuide: 'Если на разъёме лампы есть +12 В, но лампа не горит — проверьте массу W-B контролькой, подключённой к плюсу АКБ.',
          description: 'Потребитель 55 Вт; заземляется через провод W-B на кузов.',
          pathIds: ['fuseLH', 'w-tl-fuse-lamp', 'headlamp', 'w-tl-lamp-gnd', 'gndWB'],
        },
        gndWB: {
          id: 'gndWB',
          label: 'Масса кузова W-B',
          kind: 'ground',
          designation: 'Body Ground (W-B)',
          wireCode: 'W-B (White-Black)',
          wireColorRu: 'Белый с чёрной полосой',
          voltageIdle: '0.00 В',
          voltageActive: '< 0.10 В',
          probeGuide: 'Измерьте падение напряжения между W-B и минусом АКБ при включённом ближнем и дальнем свете.',
          description: 'Общая точка массы для передней оптики и подрулевого переключателя.',
          pathIds: ['dimmer', 'w-tl-dim-gnd', 'headlamp', 'w-tl-lamp-gnd', 'gndWB'],
        },
      },
    },
    ford: {
      title: 'Ford / Mitchell1: Ближний свет через BCM с FET-защитой (S112, C102, G101)',
      subtitle: 'Hot at all times · Hot in Run/Start · Circuit 104 · Интеллектуальный ключ FET',
      schoolNote:
        'Коварная особенность Ford: на фарах нет внешних сменных предохранителей! Выход внутри BCM защищён электронным ключом FET. После устранения КЗ в жгуте фара НЕ включится, пока вы не сбросите DTC-ошибку сканером!',
      nodes: [
        { id: 'hotAll', x: 40, y: 24, w: 280, h: 34, title: 'Hot at all times (Питание BCM)', accent: 'bus' },
        { id: 'hotRun', x: 340, y: 24, w: 280, h: 34, title: 'Hot in Run / Start (Замок)', accent: 'bus' },
        { id: 'swLight', x: 70, y: 120, w: 145, h: 64, title: 'Headlamp SW', subtitle: 'Запрос по LIN / резист.', accent: 'splice' },
        { id: 'bcm', x: 265, y: 112, w: 215, h: 82, title: 'BCM (Smart FET)', subtitle: 'Защита от КЗ (код B1D00)', accent: 'ecu' },
        { id: 'c102', x: 292, y: 242, w: 130, h: 50, title: 'Разъём C102', subtitle: 'Пин 8 (под капотом)', accent: 'splice' },
        { id: 's112', x: 115, y: 242, w: 115, h: 50, title: 'Спайка S112', subtitle: 'Circuit 104 (габ./св.)', accent: 'splice' },
        { id: 'lampLH', x: 268, y: 342, w: 175, h: 64, title: 'Left Low Beam', subtitle: 'Лампа ближнего света', accent: 'load' },
        { id: 'g101', x: 495, y: 348, w: 115, h: 54, title: 'Масса G101', subtitle: 'Крыло у левой фары', accent: 'ground' },
      ],
      wires: [
        { id: 'w-fl-hot-bcm', d: 'M 300 58 L 300 112', stroke: '#ef4444', label: 'RED 12 AWG', labelX: 224, labelY: 88 },
        { id: 'w-fl-run-bcm', d: 'M 445 58 L 445 112', stroke: '#ec4899', label: 'Hot in Run/Start', labelX: 452, labelY: 88 },
        { id: 'w-fl-sw-bcm', d: 'M 215 152 L 265 152', stroke: '#a855f7', label: 'LIN / Signal', labelX: 216, labelY: 142 },
        { id: 'w-fl-bcm-c102', d: 'M 356 194 L 356 242', stroke: '#1d4ed8', stripe: '#f8fafc', label: 'Ckt 104 DK BLU/WHT', labelX: 364, labelY: 222 },
        { id: 'w-fl-c102-s112', d: 'M 292 267 L 230 267', stroke: '#1d4ed8', stripe: '#f8fafc', label: 'Ckt 104', labelX: 238, labelY: 257 },
        { id: 'w-fl-c102-lamp', d: 'M 356 292 L 356 342', stroke: '#1d4ed8', stripe: '#f8fafc', label: 'DK BLU/WHT 16 AWG', labelX: 364, labelY: 322 },
        { id: 'w-fl-lamp-g101', d: 'M 443 374 L 495 374', stroke: '#1e293b', label: 'BLK 16 AWG', labelX: 446, labelY: 364 },
      ],
      defaultItemId: 'bcm',
      items: {
        hotAll: {
          id: 'hotAll',
          label: 'Шина Hot at all times',
          kind: 'bus',
          designation: 'Hot at all times',
          wireCode: 'RED 12 AWG (≈ 3.3 мм²)',
          wireColorRu: 'Красный силовой провод к BCM',
          voltageIdle: '+12.5 В',
          voltageActive: '+14.0 В',
          probeGuide: 'Питание приходит на BCM постоянно через крупный мегапред у АКБ.',
          description: 'Основное питание силовых каскадов фар в салонном блоке BCM.',
          pathIds: ['hotAll', 'w-fl-hot-bcm', 'bcm'],
        },
        hotRun: {
          id: 'hotRun',
          label: 'Шина Hot in Run/Start',
          kind: 'bus',
          designation: 'Hot in Run / Start',
          wireCode: 'PNK/BLU',
          wireColorRu: 'Логика пробуждения систем зажигания',
          voltageIdle: '0 В',
          voltageActive: '+12.3 В при IGN ON',
          probeGuide: 'Разрешает BCM включать ближний свет при положении переключателя.',
          description: 'Сигнал включённого зажигания.',
          pathIds: ['hotRun', 'w-fl-run-bcm', 'bcm'],
        },
        swLight: {
          id: 'swLight',
          label: 'Переключатель света (Headlamp SW)',
          kind: 'component',
          designation: 'Headlamp Switch (S202)',
          wireCode: 'LIN / Резистивная линия',
          wireColorRu: 'Слаботочный сигнал в BCM',
          voltageIdle: '0–12 В (цифровые пакеты LIN)',
          voltageActive: 'Запрос ближнего света',
          probeGuide: 'Посмотрите в Live Data BCM статус переключателя света — сразу ясно, доходит ли команда.',
          description: 'Не коммутирует ток лампы — передаёт лишь цифровой или резистивный запрос.',
          pathIds: ['swLight', 'w-fl-sw-bcm', 'bcm'],
        },
        bcm: {
          id: 'bcm',
          label: 'Блок BCM с FET-драйвером',
          kind: 'ecu',
          designation: 'Body Control Module (Smart FET)',
          wireCode: 'Circuit 104 DK BLU/WHT',
          wireColorRu: 'Тёмно-синий с белой полосой',
          voltageIdle: '0 В на выходе',
          voltageActive: '+12.2 В (если FET не заблокирован ошибкой B1D00!)',
          probeGuide: 'Если лампа целая, а на проводе DK BLU/WHT ноль вольт — прочитайте BCM на ошибку КЗ (Short to Ground) и сотрите её после ремонта жгута!',
          description: 'Заменяет реле и предохранители фар электронным ключом, отключающим цепь за микросекунды при перегрузке.',
          pathIds: ['hotAll', 'w-fl-hot-bcm', 'swLight', 'w-fl-sw-bcm', 'bcm', 'w-fl-bcm-c102', 'c102', 'w-fl-c102-lamp', 'lampLH'],
        },
        c102: {
          id: 'c102',
          label: 'Переходной разъём C102',
          kind: 'component',
          designation: 'Connector C102 / Pin 8',
          wireCode: 'Circuit 104 DK BLU/WHT',
          wireColorRu: 'Тёмно-синий с белой полосой',
          voltageIdle: '0 В',
          voltageActive: '+12.1 В под нагрузкой',
          probeGuide: 'Цифра 102 (100–199) указывает, что разъём стоит под капотом.',
          description: 'Разъём переднего бамперного/фарного жгута.',
          pathIds: ['bcm', 'w-fl-bcm-c102', 'c102', 'w-fl-c102-s112', 's112', 'w-fl-c102-lamp', 'lampLH'],
        },
        s112: {
          id: 's112',
          label: 'Спайка S112 (Circuit 104)',
          kind: 'component',
          designation: 'Splice S112',
          wireCode: '104 DK BLU/WHT 16 AWG',
          wireColorRu: 'Тёмно-синий с белой полосой',
          voltageIdle: '0 В',
          voltageActive: '+12.1 В',
          probeGuide: 'Сотня (1xx) = под капотом! Влага под левой фарой часто разрушает спайку S112.',
          description: 'Точка ответвления питания (например, на корректор/доп. фонарь той же цепи 104).',
          pathIds: ['c102', 'w-fl-c102-s112', 's112'],
        },
        lampLH: {
          id: 'lampLH',
          label: 'Левая фара (Left Low Beam)',
          kind: 'component',
          designation: 'Headlamp LH',
          wireCode: 'DK BLU/WHT (+) · BLK (-)',
          wireColorRu: 'Тёмно-синий/белый (+) · Чёрный (-)',
          voltageIdle: '0 В',
          voltageActive: '+12.0 В при исправном FET',
          probeGuide: 'Не проверяйте выход BCM мощной перемычкой на массу — FET мгновенно уйдёт в защиту!',
          description: 'Галогенная лампа 55 Вт.',
          pathIds: ['c102', 'w-fl-c102-lamp', 'lampLH', 'w-fl-lamp-g101', 'g101'],
        },
        g101: {
          id: 'g101',
          label: 'Масса G101',
          kind: 'ground',
          designation: 'Ground G101',
          wireCode: 'BLK 16 AWG',
          wireColorRu: 'Чёрный провод массы',
          colorTrap: 'В Ford и Mitchell1 провод BLK — всегда масса, а не плюс зажигания!',
          voltageIdle: '0.00 В',
          voltageActive: '< 0.10 В при горящей фаре',
          probeGuide: 'Болт G101 на левом брызговике за фарой первым страдает от дорожной соли.',
          description: 'Штатная точка заземления передней левой оптики.',
          pathIds: ['lampLH', 'w-fl-lamp-g101', 'g101'],
        },
      },
    },
  },
};

interface ConnectorPreset {
  id: '6pin' | '8pin' | 'obd16';
  title: string;
  subtitle: string;
  cols: number;
  rows: number;
  wireColors: string[];
  pinNames: string[];
}

const CONNECTORS: ConnectorPreset[] = [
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

interface MirrorQuestion {
  connectorId: '6pin' | '8pin' | 'obd16';
  schemeSide: 'terminal' | 'wire';
  viewSide: 'terminal' | 'wire';
  targetPin: number;
}

function generateMirrorQuestion(connectorId: '6pin' | '8pin' | 'obd16'): MirrorQuestion {
  const preset = CONNECTORS.find((c) => c.id === connectorId) ?? CONNECTORS[0];
  const total = preset.cols * preset.rows;
  // Prefer outer or non-center pins so mirroring actually matters!
  const candidates: number[] = [];
  for (let p = 1; p <= total; p++) {
    const colIdx = (p - 1) % preset.cols;
    if (preset.cols % 2 === 1 && colIdx === Math.floor(preset.cols / 2)) continue;
    candidates.push(p);
  }
  const targetPin = candidates[Math.floor(Math.random() * candidates.length)] ?? 1;
  const schemeIsWire = Math.random() > 0.5;
  return {
    connectorId,
    schemeSide: schemeIsWire ? 'wire' : 'terminal',
    viewSide: schemeIsWire ? 'terminal' : 'wire',
    targetPin,
  };
}

export const XRaySchematicsPage: React.FC<{ initialTab?: TabId; initialSchool?: SchoolId }> = ({
  initialTab,
  initialSchool,
}) => {
  const { state, completeMission } = useProgress();
  const [tab, setTab] = useState<TabId>(initialTab ?? 'schools');

  // Tab 1 state
  const [circuit, setCircuit] = useState<CircuitId>('fuel');
  const [school, setSchool] = useState<SchoolId>(initialSchool ?? 'vag');
  const [selectedId, setSelectedId] = useState<string>('j271');
  const [visitedSchools, setVisitedSchools] = useState<Record<SchoolId, boolean>>({
    vag: true,
    toyota: false,
    ford: false,
  });

  const currentSchematic = SCHEMATICS[circuit][school];
  const activeItem = currentSchematic.items[selectedId] ?? currentSchematic.items[currentSchematic.defaultItemId];

  useEffect(() => {
    setSelectedId(SCHEMATICS[circuit][school].defaultItemId);
  }, [circuit, school]);

  useEffect(() => {
    setVisitedSchools((prev) => {
      if (prev[school]) return prev;
      return { ...prev, [school]: true };
    });
  }, [school]);

  const allSchoolsExplored = visitedSchools.vag && visitedSchools.toyota && visitedSchools.ford;
  const schoolMissionDone = state.completedMissions.includes('xray-schools');

  useEffect(() => {
    if (allSchoolsExplored && !schoolMissionDone) {
      completeMission('xray-schools', 40);
    }
  }, [allSchoolsExplored, schoolMissionDone, completeMission]);

  const highlightedSet = useMemo(() => new Set(activeItem?.pathIds ?? []), [activeItem]);

  // Tab 2 state
  const [connectorId, setConnectorId] = useState<'6pin' | '8pin' | 'obd16'>('6pin');
  const [viewSide, setViewSide] = useState<'terminal' | 'wire'>('terminal');
  const [quizActive, setQuizActive] = useState(false);
  const [question, setQuestion] = useState<MirrorQuestion>(() => generateMirrorQuestion('6pin'));
  const [streak, setStreak] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState<{
    ok: boolean;
    clickedPin: number;
    message: string;
  } | null>(null);

  const mirrorMissionDone = state.completedMissions.includes('xray-connector-mirror');
  const activeConnector = CONNECTORS.find((c) => c.id === connectorId) ?? CONNECTORS[0];

  const startQuiz = () => {
    const q = generateMirrorQuestion(connectorId);
    setQuestion(q);
    setViewSide(q.viewSide);
    setQuizFeedback(null);
    setQuizActive(true);
  };

  const handlePinClick = (pinNumber: number) => {
    if (!quizActive) return;
    if (pinNumber === question.targetPin) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setQuizFeedback({
        ok: true,
        clickedPin: pinNumber,
        message: `Точно! Пин №${pinNumber} (${activeConnector.pinNames[pinNumber - 1]}) найден верно при взгляде ${
          viewSide === 'terminal' ? 'со стороны пинов' : 'со стороны проводов'
        }.`,
      });
      if (nextStreak >= 5 && !mirrorMissionDone) {
        completeMission('xray-connector-mirror', 40);
      }
    } else {
      setStreak(0);
      setQuizFeedback({
        ok: false,
        clickedPin: pinNumber,
        message: `Ошибка: вы нажали на пин №${pinNumber}, а нужен пин №${question.targetPin}! Запомните: при взгляде ${
          viewSide === 'terminal' ? 'со стороны пинов' : 'со стороны проводов'
        } нумерация идёт ${viewSide === 'terminal' ? 'слева направо' : 'справа налево'}.`,
      });
    }
  };

  const nextQuizQuestion = () => {
    const q = generateMirrorQuestion(connectorId);
    setQuestion(q);
    setViewSide(q.viewSide);
    setQuizFeedback(null);
  };

  const renderConnectorGrid = (
    preset: ConnectorPreset,
    side: 'terminal' | 'wire',
    interactive: boolean,
    highlightPin?: number | null,
    errorPin?: number | null
  ) => {
    const isWire = side === 'wire';
    const isObd = preset.id === 'obd16';

    return (
      <div className="flex flex-col items-center">
        {/* Locking tab indicator */}
        <div className="px-4 py-1 rounded-t-lg bg-slate-300 dark:bg-slate-700 border border-b-0 border-slate-400 dark:border-slate-600 text-[12px] font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
          Защёлка сверху (ключ)
        </div>

        <div
          className={`relative p-4 sm:p-5 rounded-2xl border-2 transition-all duration-300 shadow-inner ${
            isWire
              ? 'bg-slate-800 border-amber-500/60 text-slate-100'
              : 'bg-slate-200 dark:bg-slate-900 border-sky-500/60 text-slate-900 dark:text-slate-100'
          }`}
          style={{
            clipPath: isObd ? 'polygon(3% 0%, 97% 0%, 91% 100%, 9% 100%)' : undefined,
          }}
        >
          <div
            className="grid gap-2.5 sm:gap-3"
            style={{ gridTemplateColumns: `repeat(${preset.cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: preset.rows }).map((_, rowIdx) =>
              Array.from({ length: preset.cols }).map((__, visualColIdx) => {
                // Terminal Side: 1..N left-to-right; Wire Harness Side: mirrored right-to-left!
                const logicalCol = isWire ? preset.cols - 1 - visualColIdx : visualColIdx;
                const pinNumber = rowIdx * preset.cols + logicalCol + 1;
                const wireColor = preset.wireColors[pinNumber - 1] ?? '#64748b';
                const isTarget = highlightPin === pinNumber;
                const isWrong = errorPin === pinNumber;

                return (
                  <button
                    key={`${rowIdx}-${visualColIdx}`}
                    type="button"
                    disabled={!interactive}
                    onClick={() => handlePinClick(pinNumber)}
                    title={`Пин ${pinNumber}: ${preset.pinNames[pinNumber - 1]}`}
                    className={`relative flex flex-col items-center justify-center rounded-xl border-2 transition-all ${
                      preset.cols === 8 ? 'w-10 h-12 sm:w-12 sm:h-14' : 'w-14 h-14 sm:w-16 sm:h-16'
                    } ${
                      interactive ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-default'
                    } ${
                      isTarget
                        ? 'border-emerald-400 bg-emerald-500/25 ring-2 ring-emerald-400'
                        : isWrong
                        ? 'border-rose-500 bg-rose-500/25 ring-2 ring-rose-500'
                        : isWire
                        ? 'border-slate-600 bg-slate-900/90 hover:border-amber-400'
                        : 'border-slate-400 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-sky-400'
                    }`}
                  >
                    {/* Visual pin contact OR wire grommet */}
                    {isWire ? (
                      <span
                        className="w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 border-white/60 shadow"
                        style={{ backgroundColor: wireColor }}
                      />
                    ) : (
                      <span className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-sm bg-gradient-to-br from-amber-200 to-amber-500 border border-amber-700/60 shadow-inner" />
                    )}

                    {/* Pin number */}
                    <span
                      className={`mt-1 text-xs font-extrabold ${
                        quizActive && !quizFeedback ? 'opacity-25 select-none' : ''
                      }`}
                    >
                      {quizActive && !quizFeedback ? '?' : pinNumber}
                    </span>

                    {!quizActive && preset.cols <= 4 && (
                      <span className="text-[10px] leading-none opacity-75 truncate max-w-full px-1">
                        {preset.pinNames[pinNumber - 1]}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-2 text-xs font-semibold">
          <span
            className={`px-2.5 py-1 rounded-full ${
              isWire
                ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                : 'bg-sky-500/20 text-sky-600 dark:text-sky-400'
            }`}
          >
            {isWire
              ? 'Со стороны проводов (Wire Harness Side): отсчёт СПРАВА НАЛЕВО'
              : 'Со стороны пинов (Terminal Side): отсчёт СЛЕВА НАПРАВО'}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes xrayPulse {
          0% { stroke-dashoffset: 32; }
          100% { stroke-dashoffset: 0; }
        }
        .xray-flow {
          stroke-dasharray: 10 6;
          animation: xrayPulse 0.8s linear infinite;
        }
      `}</style>

      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-400 text-xs font-bold mb-2">
              <Cable className="w-4 h-4" />
              Модули 22–24 · Интерактивный X-Ray
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Режим «X-Ray» для 3 школ электросхем и зеркальность разъёмов
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Сравните логику VAG, Toyota и Ford на одной цепи и отработайте безошибочный счёт пинов при виде спереди и сзади.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                schoolMissionDone
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              3 школы: {Object.values(visitedSchools).filter(Boolean).length}/3
            </span>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
                mirrorMissionDone
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-600 dark:text-emerald-400'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Trophy className="w-4 h-4" />
              Зеркальность: {mirrorMissionDone ? 'Сдано' : `Серия ${streak}/5`}
            </span>
          </div>
        </div>

        {/* Tabs */}
        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200 dark:border-slate-800 pt-4">
          <button
            type="button"
            onClick={() => setTab('schools')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
              tab === 'schools'
                ? 'bg-sky-500 text-white shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Eye className="w-4 h-4" />
            Сравнение 3 школ (VAG / Toyota / Ford)
          </button>
          <button
            type="button"
            onClick={() => setTab('mirror')}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
              tab === 'mirror'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FlipHorizontal2 className="w-4 h-4" />
            Тренажёр зеркальности разъёма
          </button>
        </div>
      </div>

      {/* TAB 1: 3 SCHOOLS */}
      {tab === 'schools' && (
        <div className="space-y-4">
          {/* Controls bar */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
                Цепь:
              </span>
              <button
                type="button"
                onClick={() => setCircuit('fuel')}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                  circuit === 'fuel'
                    ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                1. Топливный насос и реле
              </button>
              <button
                type="button"
                onClick={() => setCircuit('headlight')}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                  circuit === 'headlight'
                    ? 'bg-emerald-500/15 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                2. Ближний свет фар
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mr-1">
                Школа:
              </span>
              {(
                [
                  { id: 'vag', label: 'VAG ElsaWin' },
                  { id: 'toyota', label: 'Toyota EWD' },
                  { id: 'ford', label: 'Ford / Mitchell1' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSchool(s.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                    school === s.id
                      ? 'bg-sky-500 text-white border-sky-500'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-400'
                  }`}
                >
                  {s.label}
                  {visitedSchools[s.id] && <span className="ml-1.5 text-[11px] opacity-80">✓</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Main Grid: SVG Left + X-Ray Inspector Right */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col">
              <div className="mb-3">
                <h2 className="font-extrabold text-base sm:text-lg">{currentSchematic.title}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{currentSchematic.subtitle}</p>
              </div>

              <div className="rounded-xl bg-slate-50 dark:bg-[#080d1a] border border-slate-200 dark:border-slate-800 p-2 overflow-x-auto">
                <svg viewBox="0 0 660 510" className="w-full min-w-[540px] h-auto select-none">
                  {/* Vertical track lines for VAG */}
                  {currentSchematic.trackLabels && (
                    <g>
                      {currentSchematic.trackLabels.map((tr) => (
                        <g key={tr.text}>
                          <line
                            x1={tr.x}
                            y1={16}
                            x2={tr.x}
                            y2={486}
                            stroke="currentColor"
                            className="text-slate-300 dark:text-slate-800"
                            strokeDasharray="4 4"
                          />
                          <rect
                            x={tr.x - 18}
                            y={484}
                            width={36}
                            height={20}
                            rx={4}
                            className="fill-slate-200 dark:fill-slate-800 stroke-slate-400 dark:stroke-slate-700"
                          />
                          <text
                            x={tr.x}
                            y={498}
                            textAnchor="middle"
                            className="fill-slate-700 dark:fill-slate-300 text-[12px] font-bold"
                          >
                            {tr.text}
                          </text>
                        </g>
                      ))}
                    </g>
                  )}

                  {/* Background container nodes (like J/B №1) rendered behind other nodes */}
                  {currentSchematic.nodes
                    .filter((n) => n.id === 'jb1')
                    .map((node) => {
                      const isSelected = selectedId === node.id;
                      const isPath = highlightedSet.has(node.id);
                      return (
                        <g
                          key={node.id}
                          onClick={() => setSelectedId(node.id)}
                          className="cursor-pointer"
                        >
                          <rect
                            x={node.x}
                            y={node.y}
                            width={node.w}
                            height={node.h}
                            rx={12}
                            strokeDasharray="6 4"
                            strokeWidth={isSelected ? 3 : 2}
                            className={
                              isSelected || isPath
                                ? 'fill-sky-500/10 stroke-sky-500'
                                : 'fill-slate-200/40 dark:fill-slate-800/30 stroke-slate-400 dark:stroke-slate-600'
                            }
                          />
                          <text
                            x={node.x + 12}
                            y={node.y + 18}
                            className="fill-slate-700 dark:fill-slate-300 text-[12px] font-bold"
                          >
                            {node.title}
                          </text>
                          {node.subtitle && (
                            <text
                              x={node.x + node.w - 12}
                              y={node.y + 18}
                              textAnchor="end"
                              className="fill-slate-500 dark:fill-slate-400 text-[11px]"
                            >
                              {node.subtitle}
                            </text>
                          )}
                        </g>
                      );
                    })}

                  {/* Wires */}
                  {currentSchematic.wires.map((wire) => {
                    const isClickable = Boolean(currentSchematic.items[wire.id]);
                    const isPath = highlightedSet.has(wire.id);
                    const isSelected = selectedId === wire.id;

                    return (
                      <g
                        key={wire.id}
                        onClick={() => {
                          if (isClickable) setSelectedId(wire.id);
                        }}
                        className={isClickable ? 'cursor-pointer' : ''}
                      >
                        {/* Invisible wide hit area */}
                        <path d={wire.d} fill="none" stroke="transparent" strokeWidth={16} />

                        {/* Base wire */}
                        <path
                          d={wire.d}
                          fill="none"
                          stroke={wire.stroke}
                          strokeWidth={isPath || isSelected ? 5 : 3.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          opacity={highlightedSet.size > 0 && !isPath ? 0.35 : 1}
                        />

                        {/* Stripe if bi-color */}
                        {wire.stripe && (
                          <path
                            d={wire.d}
                            fill="none"
                            stroke={wire.stripe}
                            strokeWidth={2}
                            strokeDasharray="6 6"
                            strokeLinecap="round"
                            opacity={highlightedSet.size > 0 && !isPath ? 0.35 : 0.95}
                          />
                        )}

                        {/* Animated current pulse overlay */}
                        {isPath && (
                          <path
                            d={wire.d}
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth={4}
                            strokeLinecap="round"
                            className="xray-flow"
                          />
                        )}

                        {wire.label && wire.labelX && wire.labelY && (
                          <text
                            x={wire.labelX}
                            y={wire.labelY}
                            className={`text-[11px] font-bold ${
                              isSelected
                                ? 'fill-sky-500'
                                : 'fill-slate-700 dark:fill-slate-300'
                            }`}
                          >
                            {wire.label}
                          </text>
                        )}
                      </g>
                    );
                  })}

                  {/* Foreground nodes */}
                  {currentSchematic.nodes
                    .filter((n) => n.id !== 'jb1')
                    .map((node) => {
                      const isSelected = selectedId === node.id;
                      const isPath = highlightedSet.has(node.id);

                      const fillByAccent: Record<string, string> = {
                        bus: 'fill-red-500/15 stroke-red-500',
                        ground: 'fill-amber-800/20 stroke-amber-600',
                        ecu: 'fill-sky-500/15 stroke-sky-500',
                        relay: 'fill-amber-500/15 stroke-amber-500',
                        load: 'fill-emerald-500/15 stroke-emerald-500',
                        splice: 'fill-violet-500/15 stroke-violet-500',
                      };

                      const baseStyle = fillByAccent[node.accent ?? 'splice'];

                      return (
                        <g
                          key={node.id}
                          onClick={() => setSelectedId(node.id)}
                          className="cursor-pointer transition-opacity"
                          opacity={highlightedSet.size > 0 && !isPath ? 0.55 : 1}
                        >
                          <rect
                            x={node.x}
                            y={node.y}
                            width={node.w}
                            height={node.h}
                            rx={10}
                            strokeWidth={isSelected ? 3 : isPath ? 2.5 : 1.5}
                            className={`${baseStyle} ${
                              isSelected ? 'ring-2 ring-sky-400' : ''
                            }`}
                          />
                          {isSelected && (
                            <rect
                              x={node.x - 3}
                              y={node.y - 3}
                              width={node.w + 6}
                              height={node.h + 6}
                              rx={12}
                              fill="none"
                              stroke="#38bdf8"
                              strokeWidth={2}
                              strokeDasharray="4 3"
                            />
                          )}
                          <text
                            x={node.x + node.w / 2}
                            y={node.subtitle ? node.y + node.h / 2 - 4 : node.y + node.h / 2 + 4}
                            textAnchor="middle"
                            className="fill-slate-900 dark:fill-slate-100 text-[13px] font-extrabold"
                          >
                            {node.title}
                          </text>
                          {node.subtitle && (
                            <text
                              x={node.x + node.w / 2}
                              y={node.y + node.h / 2 + 13}
                              textAnchor="middle"
                              className="fill-slate-600 dark:fill-slate-400 text-[11px] font-medium"
                            >
                              {node.subtitle}
                            </text>
                          )}
                        </g>
                      );
                    })}
                </svg>
              </div>

              <div className="mt-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2">
                <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <span>{currentSchematic.schoolNote}</span>
              </div>
            </div>

            {/* Right panel: X-Ray Decryption */}
            <div className="xl:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
              {activeItem && (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-sky-500/15 text-sky-600 dark:text-sky-400 text-[12px] font-bold uppercase">
                        <Zap className="w-3.5 h-3.5" />
                        Расшифровка X-Ray
                      </span>
                      <h3 className="text-xl font-extrabold mt-1.5">{activeItem.label}</h3>
                      <p className="text-xs font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        {activeItem.designation}
                      </p>
                    </div>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {activeItem.description}
                  </p>

                  {activeItem.wireCode && (
                    <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                      <div className="text-[12px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Код и цвет провода
                      </div>
                      <div className="font-mono font-bold text-sm mt-1 text-sky-600 dark:text-sky-400">
                        {activeItem.wireCode}
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                        {activeItem.wireColorRu}
                      </div>
                    </div>
                  )}

                  {activeItem.colorTrap && (
                    <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <div className="text-xs text-rose-700 dark:text-rose-300 font-medium">
                        {activeItem.colorTrap}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                      <div className="text-[12px] font-bold uppercase text-slate-500 dark:text-slate-400">
                        Напряжение (покой)
                      </div>
                      <div className="text-sm font-bold mt-1">{activeItem.voltageIdle}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                      <div className="text-[12px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                        В работе (IGN / Нагрузка)
                      </div>
                      <div className="text-sm font-bold mt-1">{activeItem.voltageActive}</div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-sky-500/10 border border-sky-500/30">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase text-sky-600 dark:text-sky-400">
                      <Info className="w-4 h-4" />
                      Куда ставить щупы
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-200 mt-1.5 leading-relaxed">
                      {activeItem.probeGuide}
                    </p>
                  </div>
                </div>
              )}

              {/* Quick clickable chips */}
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="text-[12px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Кликните по любому элементу или проводу на схеме:
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.values(currentSchematic.items).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        selectedId === item.id
                          ? 'bg-sky-500 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {item.designation.split(' ')[0]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CONNECTOR MIRRORING */}
      {tab === 'mirror' && (
        <div className="space-y-5">
          {/* Controls */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {CONNECTORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setConnectorId(c.id);
                    if (quizActive) {
                      const q = generateMirrorQuestion(c.id);
                      setQuestion(q);
                      setViewSide(q.viewSide);
                      setQuizFeedback(null);
                    }
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors ${
                    connectorId === c.id
                      ? 'bg-sky-500 text-white border-sky-500'
                      : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {c.title}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={quizActive}
                onClick={() => setViewSide((v) => (v === 'terminal' ? 'wire' : 'terminal'))}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 disabled:opacity-50 transition-colors"
              >
                <FlipHorizontal2 className="w-4 h-4" />
                Перевернуть разъём
              </button>

              {!quizActive ? (
                <button
                  type="button"
                  onClick={startQuiz}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  Запустить мини-викторину
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setQuizActive(false);
                    setQuizFeedback(null);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
                >
                  <RotateCcw className="w-4 h-4" />
                  Режим осмотра
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Interactive Connector Stage */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col items-center justify-center">
              <div className="text-center mb-4">
                <h2 className="text-lg font-extrabold">{activeConnector.title}</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{activeConnector.subtitle}</p>
              </div>

              {quizActive && (
                <div className="w-full mb-5 p-4 rounded-xl bg-amber-500/10 border border-amber-500/40 text-center">
                  <div className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                    Задание · Серия верных ответов: {streak}/5
                  </div>
                  <p className="text-sm sm:text-base font-bold mt-1">
                    На схеме указан вид{' '}
                    <span className="underline decoration-sky-500">
                      {question.schemeSide === 'wire'
                        ? 'со стороны проводов (Wire Harness Side)'
                        : 'со стороны пинов (Terminal Side)'}
                    </span>
                    . Сейчас перед вами разъём{' '}
                    <span className="text-amber-600 dark:text-amber-400">
                      {question.viewSide === 'terminal'
                        ? 'со стороны пинов (Terminal Side)'
                        : 'со стороны проводов (Wire Harness Side)'}
                    </span>{' '}
                    — кликните на нужный <span className="text-sky-500 font-extrabold">пин №{question.targetPin}</span>!
                  </p>
                </div>
              )}

              {renderConnectorGrid(
                activeConnector,
                viewSide,
                quizActive && !quizFeedback,
                quizFeedback ? question.targetPin : null,
                quizFeedback && !quizFeedback.ok ? quizFeedback.clickedPin : null
              )}

              {quizFeedback && (
                <div
                  className={`w-full mt-5 p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    quizFeedback.ok
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'bg-rose-500/15 border-rose-500/40 text-rose-700 dark:text-rose-300'
                  }`}
                >
                  <span className="text-sm font-semibold">{quizFeedback.message}</span>
                  <button
                    type="button"
                    onClick={nextQuizQuestion}
                    className="px-4 py-2 rounded-lg text-xs font-extrabold bg-slate-900 text-white dark:bg-white dark:text-slate-900 shrink-0"
                  >
                    Следующий пин →
                  </button>
                </div>
              )}
            </div>

            {/* Theory / Mirror rule explanation */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-amber-500" />
                Правило зеркальности (Модуль 23)
              </h3>

              <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                <p>
                  Когда вы держите снятую фишку «лицом к себе» (<strong>Terminal Side</strong>), верхний ряд идёт{' '}
                  <strong>слева направо (1 → {activeConnector.cols})</strong>.
                </p>
                <p>
                  Стоит зайти с тыльной стороны — проколоть провод иголкой на нерасстыкованном разъёме (
                  <strong>Wire Harness Side</strong>) — крайний левый пин №1 оказывается{' '}
                  <strong>справа</strong>!
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400">
                  Шпаргалка по цветам выбранного разъёма
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {activeConnector.pinNames.map((name, idx) => (
                    <div key={name + idx} className="flex items-center gap-2 text-xs">
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border border-black/20"
                        style={{ backgroundColor: activeConnector.wireColors[idx] }}
                      />
                      <span className="font-bold">#{idx + 1}</span>
                      <span className="truncate text-slate-600 dark:text-slate-400">{name}</span>
                    </div>
                  ))}
                </div>
              </div>

              {mirrorMissionDone && (
                <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                  <Trophy className="w-4 h-4 shrink-0" />
                  Миссия «Зеркальность разъёма» пройдена (+40 XP)! Вы не перепутаете пины у машины.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
