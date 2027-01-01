import type actionLogNames from './data/actionLogNames.json';
import type {TextUid} from './data/texts';

export type PanelTab=keyof typeof actionLogNames.tabs;
type Label=string|{textUid:TextUid};
export type PanelTitle={dialog:Label;caption?:Label;captionId?:string};

// One descriptor declares identity, visible context, and the common drawer
// contract. The caller supplies variant-specific titles only when opened.
const text=(textUid:TextUid):Label=>({textUid});
export const worldPanels={
 sandboxDrive:{dialog:text('text.world.object.sandboxVehicle.label')},
 orderBoard:{dialog:text('text.world.object.notice.label')},
 contact:{dialog:'Осмотр контакта',caption:'Контакт массы · под капотом'},
 ntc:{dialog:'Контроль ECT под капотом',caption:'ECT · контрольный адаптер под капотом'},
 sensorService:{dialog:'Контрольный адаптер A/B'},
 sleepService:{dialog:'Ток покоя'},
 mixtureService:{dialog:'Система питания'},
 signalService:{dialog:'Контроль сигналов'},
 mechanicalService:{dialog:'Механическая проверка'},
 timingService:{dialog:'Контроль синхронизации'},
 timingReferenceService:{dialog:'Угловая опора'},
 harness:{dialog:'Жгут под капотом',caption:'Жгут правой фары · инструменты и крупный план'},
 body:{dialog:'Работа у двери',caption:'Дверь · привод и разъём X2'},
 charge:{dialog:'Система зарядки',caption:'Генератор и АКБ · система зарядки'},
 portableLamp:{dialog:text('text.village.lamp.dialog'),caption:text('text.village.lamp.caption')},
 villageExchange:{dialog:text('text.world.object.villageExchange.label')},
 cafeAdapter:{dialog:text('text.world.object.cafeAdapter.label')},
 donors:{dialog:text('text.world.donorJournal.label')},
 compatBench:{dialog:text('text.world.object.compatBench.label')},
 tuningDesk:{dialog:text('text.world.object.tuningDesk.label')},
 benchDesk:{dialog:text('text.world.object.bench.label')},
 advancedLab:{dialog:text('text.world.object.advancedLab.label')},
 purchaseVisit:{dialog:'Независимый осмотр'},
 relayService:{dialog:'Реле'},
 fuseService:{dialog:'Предохранитель'},
 ignitionService:{dialog:'Зажигание'},
 injectorService:{dialog:'Форсунки'},
 keService:{dialog:'Механический впрыск'},
 mappedService:{dialog:'Охлаждение'},
 relayUpgradeService:{dialog:'Реле',captionId:'relayUpgrade-caption'},
 gdiService:{dialog:'Система питания'},
 readyService:{dialog:'Сигналы перед READY · архив'},
 driveService:{dialog:'Привод'},
 fanService:{dialog:'Вентилятор'},
 idleService:{dialog:'Холостой ход'},
 vvtService:{dialog:'Фазорегулятор'}
} satisfies Partial<Record<PanelTab,PanelTitle>>;
export type WorldDetail=keyof typeof worldPanels;
export const isWorldDetail=(tab:PanelTab):tab is WorldDetail=>Object.prototype.hasOwnProperty.call(worldPanels,tab);
export function panelTitle(tab:PanelTab, resolve:(uid:TextUid)=>string, overrides:Partial<Record<WorldDetail,()=>Partial<PanelTitle>>>={}){
 const base:PanelTitle|undefined=isWorldDetail(tab)?{...worldPanels[tab],...overrides[tab]?.()}:tab==='scheme'?{dialog:'Схема текущего заказа'}:undefined;
 if(!base)return undefined;
 const label=(x:Label)=>typeof x==='string'?x:resolve(x.textUid);
 return {dialog:label(base.dialog),caption:label(base.caption??base.dialog),captionId:base.captionId??tab+'-caption'};
}
export const panelGroups=[
 {tab:'order',label:'Заказ',icon:'▤',children:['order','scheme']},
 {tab:'journal',label:'Журнал',icon:'▣',children:['journal']},
 {tab:'bench',label:'Стенд',icon:'⌁',children:['bench']},
 {tab:'inventory',label:'Сумка',icon:'▧',children:['inventory','donors']},
 {tab:'progress',label:'КПК',icon:'▥',children:['progress','terminals','course','side','purchase','orientation']}
] as const;
const groupTitles:Partial<Record<PanelTab,string>>={progress:'КПК',terminals:'Справочник клемм',course:'Курс',side:'Дополнительные занятия',purchase:'Журнал осмотров',orientation:'Карта'};
export const panelParent=(tab:PanelTab)=>['terminals','course','side','purchase'].includes(tab)?'progress':null;
export const panelHeading=(tab:PanelTab)=>groupTitles[tab]??panelGroups.find(g=>g.tab===tab)?.label;
