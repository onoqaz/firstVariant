export type SimTab = 'circuit' | 'motor' | 'relay';

export interface RelatedModuleLink {
  id: string;
  label: string;
}

export interface SimulatorTabMeta {
  id: SimTab;
  label: string;
  desc: string;
  moduleId: string;
  moduleLabel: string;
  relatedModules: RelatedModuleLink[];
}

export const SIMULATOR_TABS: SimulatorTabMeta[] = [
  {
    id: 'circuit',
    label: 'Автомобильная цепь',
    desc: 'АКБ, предохранитель, провод, падение ΔU и КЗ',
    moduleId: '01',
    moduleLabel: 'Модуль 01 — Основы электричества',
    relatedModules: [
      { id: '01', label: 'М01' },
      { id: '05', label: 'М05' },
      { id: '09', label: 'М09' },
      { id: '15', label: 'М15' },
      { id: '21', label: 'М21' },
      { id: '35', label: 'М35' },
      { id: '36', label: 'М36' },
    ],
  },
  {
    id: 'motor',
    label: 'Электродвигатель',
    desc: '3-фазный мотор: P_вх, P_вала, момент и скольжение',
    moduleId: '34',
    moduleLabel: 'Модуль 34 — Электродвигатели в автомобиле',
    relatedModules: [
      { id: '10', label: 'М10' },
      { id: '34', label: 'М34' },
    ],
  },
  {
    id: 'relay',
    label: 'Реле',
    desc: 'Обмотка 85–86, порог срабатывания и контакт 30–87',
    moduleId: '01',
    moduleLabel: 'Модуль 01 — Реле и предохранители',
    relatedModules: [
      { id: '01', label: 'М01' },
      { id: '06', label: 'М06' },
      { id: '12', label: 'М12' },
      { id: '18', label: 'М18' },
      { id: '36', label: 'М36' },
    ],
  },
];
