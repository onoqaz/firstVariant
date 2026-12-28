export type ToolSection = 'fuse' | 'wire' | 'colors' | 'checklists' | 'resources';
export type ResourceTab = 'schematics' | 'obd' | 'elm';

export interface FreeResource {
  name: string;
  platform: string;
  coverage: string;
  notes: string;
  tags: string[];
}

export const FREE_SCHEMATICS: FreeResource[] = [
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

export const FREE_OBD_APPS: FreeResource[] = [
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

export type FuseType = 'Mini' | 'ATO' | 'Maxi';
export type FuseRating = 5 | 7.5 | 10 | 15 | 20 | 25 | 30;

export const FUSE_RATINGS: FuseRating[] = [5, 7.5, 10, 15, 20, 25, 30];

export const FUSE_COLORS: Record<FuseRating, { label: string; hex: string }> = {
  5: { label: 'Оранжевый', hex: '#f59e0b' },
  7.5: { label: 'Коричневый', hex: '#92400e' },
  10: { label: 'Красный', hex: '#ef4444' },
  15: { label: 'Синий', hex: '#0ea5e9' },
  20: { label: 'Жёлтый', hex: '#eab308' },
  25: { label: 'Белый', hex: '#cbd5e1' },
  30: { label: 'Зелёный', hex: '#10b981' },
};

export const FUSE_RES_MOHM: Record<FuseType, Record<FuseRating, number>> = {
  Mini: { 5: 18.5, 7.5: 11.5, 10: 8.0, 15: 4.9, 20: 3.4, 25: 2.6, 30: 2.0 },
  ATO: { 5: 17.5, 7.5: 11.0, 10: 8.1, 15: 4.8, 20: 3.6, 25: 2.7, 30: 2.1 },
  Maxi: { 5: 16.0, 7.5: 10.2, 10: 7.5, 15: 4.5, 20: 3.1, 25: 2.3, 30: 1.8 },
};

// 2. Калькулятор сечения провода и предохранителя

export const STANDARD_FUSES = [5, 7.5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100];
export const STANDARD_SECTIONS = [0.35, 0.5, 0.75, 1.0, 1.5, 2.5, 4.0, 6.0, 10.0, 16.0, 25.0];
/** Допустимый длительный ток для автопровода в жгуте (А) */
export const SECTION_MAX_CURRENT: Record<number, number> = {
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

export const QUICK_WIRE_CODES = [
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

export interface ChecklistDef {
  id: string;
  title: string;
  subtitle: string;
  items: string[];
}

export const CHECKLISTS: ChecklistDef[] = [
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

