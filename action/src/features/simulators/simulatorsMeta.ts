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
      { id: '06', label: 'М06' },
      { id: '25', label: 'М25' },
      { id: '03', label: 'М03' },
      { id: '02', label: 'М02' },
      { id: '33', label: 'М33' },
      { id: '34', label: 'М34' },
    ],
  },
  {
    id: 'motor',
    label: 'Электродвигатель',
    desc: '3-фазный мотор: P_вх, P_вала, момент и скольжение',
    moduleId: '08',
    moduleLabel: 'Модуль 08 — Электродвигатели в автомобиле',
    relatedModules: [
      { id: '32', label: 'М32' },
      { id: '08', label: 'М08' },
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
      { id: '07', label: 'М07' },
      { id: '20', label: 'М20' },
      { id: '10', label: 'М10' },
      { id: '34', label: 'М34' },
    ],
  },
];
