import data from './data/ignitionUpgrade.json';
import {IGNITION_SERVICE} from './ignitionWork';
import {compatCost} from './compatCareer';
import type {GameState,Fault} from './model';
export const IGNITION_UPGRADE={...data,position:IGNITION_SERVICE.position};
export type UpgradeIgnitionGroup=keyof typeof data.parts;
export type IgnitionUpgradeWork={open:boolean;stockDisconnected:boolean;removed:UpgradeIgnitionGroup[];inspected:boolean;parts:Partial<Record<UpgradeIgnitionGroup,string>>;installed:UpgradeIgnitionGroup[];connected:UpgradeIgnitionGroup[]};
export type IgnitionUpgradeAction={type:'begin'|'disconnect'|'inspect'|'assemble'}|{type:'remove'|'install'|'connect';group:UpgradeIgnitionGroup}|{type:'part';group:UpgradeIgnitionGroup;id:string};
const groups=Object.keys(data.parts) as UpgradeIgnitionGroup[];
const stock:UpgradeIgnitionGroup[]=['distributor','coil'];
export const isIgnitionUpgradeCase=(f:Fault)=>f==='ignitionUpgrade';
export const ignitionUpgradeInitial=():IgnitionUpgradeWork=>({open:false,stockDisconnected:false,removed:[],inspected:false,parts:{},installed:[],connected:[]});
const part=(w:IgnitionUpgradeWork,g:UpgradeIgnitionGroup)=>data.parts[g].find(p=>p.id===w.parts[g]);
export const ignitionUpgradeCost=(w:IgnitionUpgradeWork)=>compatCost({part:groups.reduce((sum,g)=>sum+(part(w,g)?.price||0),0),adapter:0,labor:data.labor,testing:data.testing,delivery:0});
export const ignitionUpgradeFunctional=(w:IgnitionUpgradeWork)=>!w.open&&stock.every(g=>w.removed.includes(g))&&groups.every(g=>w.installed.includes(g)&&w.connected.includes(g)&&part(w,g)?.compatible);
export const ignitionUpgradeReady=(w:IgnitionUpgradeWork)=>ignitionUpgradeFunctional(w)&&ignitionUpgradeCost(w)<=data.budget;
export const ignitionUpgradeResult=(s:Pick<GameState,'lights'|'isolated'|'ignitionUpgradeWork'>):'stopped'|'cranking'|'running'=>!s.lights||s.isolated||!s.ignitionUpgradeWork||s.ignitionUpgradeWork.open?'stopped':ignitionUpgradeFunctional(s.ignitionUpgradeWork)?'running':'cranking';
export function ignitionUpgradeReduce(w:IgnitionUpgradeWork,a:IgnitionUpgradeAction,safe:boolean){
 const reply=(message:string,state=w)=>({message,state});
 if(!safe)return reply('Останови двигатель и отключи питание перед работой.');
 if(a.type==='begin')return w.open?reply('Узел уже открыт.'):reply('Рабочий узел изолирован. Разъедини штатные соединения.',{...w,open:true,stockDisconnected:false});
 if(!w.open)return reply('Сначала открой узел.');
 if(a.type==='disconnect')return reply('Штатные соединения разделены на изолированном макете.',{...w,stockDisconnected:true,connected:[]});
 if(!w.stockDisconnected)return reply('Сначала разъедини штатные соединения.');
 if(a.type==='remove'){
  if(!stock.includes(a.group)||w.removed.includes(a.group))return reply('Эта штатная деталь уже снята или отсутствует.');
  return reply('Штатная деталь снята.',{...w,removed:[...w.removed,a.group]});
 }
 if(a.type==='inspect')return !w.removed.includes('distributor')?reply('Сначала сними штатный распределитель.'):reply('Контакты снятого прерывателя повреждены. Неисправный узел нужно заменить, а не скрыть доработкой.',{...w,inspected:true});
 if(a.type==='part'){
  if(!data.parts[a.group]?.some(p=>p.id===a.id))return reply('Такой детали нет.');
  return reply('Деталь выбрана. Установи её в соответствующее гнездо.',{...w,parts:{...w.parts,[a.group]:a.id},installed:w.installed.filter(g=>g!==a.group),connected:w.connected.filter(g=>g!==a.group)});
 }
 if(a.type==='install'){
  if(!groups.includes(a.group)||!stock.every(g=>w.removed.includes(g)))return reply('Сними штатный распределитель и катушку.');
  const p=part(w,a.group);if(!p)return reply('Сначала выбери деталь из комплекта.');
  if(!p.mount)return reply(a.group==='distributor'?'Длинный вал не подходит к посадке двигателя 2101. Не устанавливай силой.':'Сопряжение или защита не подтверждены. Монтаж не допускается.');
  return reply('Деталь установлена в своё гнездо.',{...w,installed:[...new Set([...w.installed,a.group])]});
 }
 if(a.type==='connect'){
  if(!w.installed.includes(a.group))return reply('Сначала установи деталь.');
  return reply('Направляющий разъём макета соединён.',{...w,connected:[...new Set([...w.connected,a.group])]});
 }
 if(a.type==='assemble'){
  if(!stock.every(g=>w.removed.includes(g))||!groups.every(g=>w.installed.includes(g)&&w.connected.includes(g)))return reply('Установи все компоненты и восстанови разъёмы.');
  return reply('Комплект собран. Подключи питание и проверь запуск.',{...w,open:false,stockDisconnected:false});
 }
 return reply('Выбери действие у узла.');
}
export function validIgnitionUpgrade(w:unknown):w is IgnitionUpgradeWork{
 if(!w||typeof w!=='object')return false;const v=w as IgnitionUpgradeWork;
 const unique=(a:unknown,allowed:UpgradeIgnitionGroup[])=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(x=>allowed.includes(x));
 return [v.open,v.stockDisconnected,v.inspected].every(x=>typeof x==='boolean')&&(!v.stockDisconnected||v.open)&&unique(v.removed,stock)&&unique(v.installed,groups)&&unique(v.connected,v.installed)&&!!v.parts&&typeof v.parts==='object'&&Object.entries(v.parts).every(([g,id])=>data.parts[g as UpgradeIgnitionGroup]?.some(p=>p.id===id))&&v.installed.every(g=>part(v,g)?.mount);
}
