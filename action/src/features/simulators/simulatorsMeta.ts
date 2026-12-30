export type SimTab =
  | 'circuit'
  | 'relay'
  | 'motor'
  | 'can-lin'
  | 'vacuum'
  | 'sensor'
  | 'charging'
  | 'ignition'
  | 'pwm';

export interface RelatedModuleLink {
  id: string;
  label: string;
}

export interface SimulatorTabMeta {
  id: SimTab;
  label: string;
  desc: string;
  level: 1 | 2 | 3 | 4;
  moduleId: string;
  moduleLabel: string;
  relatedModules: RelatedModuleLink[];
}

export interface StandaloneLabMeta {
  id: string;
  title: string;
  desc: string;
  to: string;
  badge: string;
  level: 1 | 2 | 3 | 4;
  external?: boolean;
}

export const SIMULATOR_TABS: SimulatorTabMeta[] = [
  {
    id: 'circuit',
    label: 'Автомобильная цепь',
    desc: 'АКБ, предохранитель, провод, падение ΔU и КЗ',
    level: 1,
    moduleId: '01',
    moduleLabel: 'Модуль 01 — Основы электричества',
    relatedModules: [
      { id: '01', label: 'М01' },
      { id: '02', label: 'М02' },
      { id: '03', label: 'М03' },
      { id: '06', label: 'М06' },
      { id: '25', label: 'М25' },
      { id: '33', label: 'М33' },
      { id: '34', label: 'М34' },
    ],
  },
  {
    id: 'relay',
    label: 'Реле',
    desc: 'Обмотка 85–86, порог срабатывания и контакт 30–87',
    level: 1,
    moduleId: '01',
    moduleLabel: 'Модуль 01 — Реле и предохранители',
    relatedModules: [
      { id: '01', label: 'М01' },
      { id: '07', label: 'М07' },
      { id: '10', label: 'М10' },
      { id: '20', label: 'М20' },
      { id: '34', label: 'М34' },
    ],
  },
  {
    id: 'pwm',
    label: 'ШИМ и H-мост',
    desc: 'Скважность, реверс Q1–Q4, клин и защита OCP',
    level: 1,
    moduleId: '01',
    moduleLabel: 'Модуль 01 — ШИМ и драйверы',
    relatedModules: [
      { id: '01', label: 'М01' },
      { id: '07', label: 'М07' },
      { id: '08', label: 'М08' },
      { id: '09', label: 'М09' },
      { id: '18', label: 'М18' },
      { id: '21', label: 'М21' },
    ],
  },
  {
    id: 'charging',
    label: 'АКБ, зарядка и утечки',
    desc: '12/24 В, пробой диода (AC), B+ и мВ на предах',
    level: 1,
    moduleId: '05',
    moduleLabel: 'Модуль 05 — АКБ, пуск и зарядка',
    relatedModules: [
      { id: '05', label: 'М05' },
      { id: '14', label: 'М14' },
      { id: '16', label: 'М16' },
      { id: '20', label: 'М20' },
      { id: '25', label: 'М25' },
      { id: '33', label: 'М33' },
    ],
  },
  {
    id: 'motor',
    label: 'Электродвигатель',
    desc: '3-фазный мотор: P_вх, P_вала, момент и скольжение',
    level: 3,
    moduleId: '08',
    moduleLabel: 'Модуль 08 — Электродвигатели в автомобиле',
    relatedModules: [
      { id: '08', label: 'М08' },
      { id: '32', label: 'М32' },
    ],
  },
  {
    id: 'sensor',
    label: 'Датчики и Pull-Up',
    desc: 'NTC, TPS, MAP, обрыв массы (−40 °C) и Vref 5 В',
    level: 2,
    moduleId: '21',
    moduleLabel: 'Модуль 21 — Датчики и исполнительные механизмы',
    relatedModules: [
      { id: '01', label: 'М01' },
      { id: '02', label: 'М02' },
      { id: '21', label: 'М21' },
    ],
  },
  {
    id: 'can-lin',
    label: 'CAN / LIN-шина',
    desc: 'Терминаторы 60/120 Ом, КЗ/обрывы и карта ЭБУ',
    level: 2,
    moduleId: '21',
    moduleLabel: 'Модуль 21 — Шины CAN и LIN',
    relatedModules: [
      { id: '19', label: 'М19' },
      { id: '20', label: 'М20' },
      { id: '21', label: 'М21' },
      { id: '25', label: 'М25' },
      { id: '33', label: 'М33' },
      { id: '35', label: 'М35' },
    ],
  },
  {
    id: 'ignition',
    label: 'Зажигание DIS / COP',
    desc: 'Пик пробоя кВ, полка горения мс и дефекты катушек',
    level: 2,
    moduleId: '22',
    moduleLabel: 'Модуль 22 — Система зажигания',
    relatedModules: [
      { id: '22', label: 'М22' },
      { id: '29', label: 'М29' },
    ],
  },
  {
    id: 'vacuum',
    label: 'Вакуум, наддув и дым',
    desc: 'MAP/BARO, архивы дыма и удержания, ВУТ и N75/VNT — без допуска к работам',
    level: 2,
    moduleId: '24',
    moduleLabel: 'Модуль 24 — Вакуумные системы автомобиля',
    relatedModules: [
      { id: '23', label: 'М23' },
      { id: '24', label: 'М24' },
      { id: '28', label: 'М28' },
      { id: '29', label: 'М29' },
    ],
  },
];

export const STANDALONE_LABS: StandaloneLabMeta[] = [
  {
    id: 'workbench',
    title: 'Виртуальный верстак',
    desc: 'Лабораторные работы с мультиметром, лампой H4 и проверкой падения ΔU',
    to: '/workbench',
    badge: 'Лаб. работы',
    level: 1,
  },
  {
    id: 'probe',
    title: 'Тренажёр щупа мультиметра',
    desc: 'Практика безопасных замеров в режимах V, mV, Ω и A',
    to: '/probe',
    badge: 'Мультиметр',
    level: 1,
  },
  {
    id: 'car-3d',
    title: '3D-диагностика автомобиля',
    desc: 'Интерактивный подкапотный отсек: преды, реле, массы и щупы в 3D',
    to: '/car-3d',
    badge: '3D-стенд',
    level: 3,
  },
  {
    id: 'xray',
    title: 'Рентген автосхем',
    desc: 'Сравнение школ VAG/DIN, Toyota и USA, правило зеркала разъёмов',
    to: '/xray',
    badge: 'Схемотехника',
    level: 3,
  },
  {
    id: 'mistakes',
    title: 'Лаборатория ошибок',
    desc: 'Разбор классических ловушек новичков с приборами и проводкой',
    to: '/mistakes',
    badge: 'Кейсы',
    level: 1,
  },
  {
    id: 'scope',
    title: 'Осциллограф (мотор-тестер)',
    desc: 'ДПКВ/ДПРВ, CAN, первичное/вторичное, тест относительной компрессии',
    to: '/scope',
    badge: 'Осциллограф',
    level: 2,
  },
  {
    id: 'fuel-trims',
    title: 'Топливные коррекции STFT/LTFT',
    desc: 'Сравнение синтетических коррекций и независимых архивов подачи/воздуха',
    to: '/fuel-trims',
    badge: 'Live Data',
    level: 2,
  },
  {
    id: 'garage-sim',
    title: 'Симулятор автосервиса',
    desc: '15 слепых диагностических кейсов с бюджетом и заказ-нарядами',
    to: '/garage-sim',
    badge: '15 кейсов',
    level: 2,
  },
  {
    id: 'hunt',
    title: 'Охота на неисправности',
    desc: 'Быстрые игровые сценарии на локализацию дефектов за минимум ходов',
    to: '/hunt',
    badge: 'Тренажёр',
    level: 3,
  },
  {
    id: 'starter-3d',
    title: '3D-разрез стартера',
    desc: 'Двухобмоточное втягивающее реле, бендикс и «пулемётные щелчки»',
    to: '/models-3d/automotive-starter.html',
    badge: '3D-разрез',
    level: 1,
    external: true,
  },
  {
    id: 'alternator-3d',
    title: '3D-разрез генератора',
    desc: 'Диодный мост, пульсации AC и «умный» LIN-регулятор напряжения',
    to: '/models-3d/automotive-alternator.html',
    badge: '3D-разрез',
    level: 1,
    external: true,
  },
  {
    id: 'wiper-park-3d',
    title: '3D-разрез редуктора дворников',
    desc: '3-щёточный мотор, червячный редуктор, медный диск 53a/53e и тормоз GND',
    to: '/models-3d/automotive-wiper-park.html',
    badge: '3D-разрез',
    level: 1,
    external: true,
  },
  {
    id: 'ckp-cmp-3d',
    title: '3D-стенд: ДПКВ 60-2 + ДПРВ и ГРМ',
    desc: 'Диск 60-2, привод ГРМ 2:1, живой 2-канальный осциллограф, P0016 и зазор ДПКВ',
    to: '/models-3d/automotive-ckp-cmp-sync.html',
    badge: '3D-разрез',
    level: 2,
    external: true,
  },
  {
    id: 'lpg-layers-3d',
    title: '3D-стенд: Послойное ГБО-4 (LPG)',
    desc: '4 слоя условной LPG-модели, STFT/LTFT и сравнение готовых архивов без реальных действий с ГБО',
    to: '/models-3d/automotive-lpg-layers.html',
    badge: '3D-разрез',
    level: 3,
    external: true,
  },
];
