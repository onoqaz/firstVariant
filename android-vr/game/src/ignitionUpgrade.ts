import data from './data/ignitionUpgrade.json';
import {IGNITION_SERVICE} from './ignitionWork';
import {assemblyKit,withMember,uniqueSubset} from './assemblyKit';
import type {GameState,Fault} from './model';
export const IGNITION_UPGRADE={...data,position:IGNITION_SERVICE.position};
export type UpgradeIgnitionGroup=keyof typeof data.parts;
export type IgnitionUpgradeWork={open:boolean;stockDisconnected:boolean;removed:UpgradeIgnitionGroup[];inspected:boolean;parts:Partial<Record<UpgradeIgnitionGroup,string>>;installed:UpgradeIgnitionGroup[];connected:UpgradeIgnitionGroup[]};
export type IgnitionUpgradeAction={type:'begin'|'disconnect'|'inspect'|'assemble'}|{type:'remove'|'install'|'connect';group:UpgradeIgnitionGroup}|{type:'part';group:UpgradeIgnitionGroup;id:string};
const kit=assemblyKit(data),{groups,part}=kit;
const stock:UpgradeIgnitionGroup[]=['distributor','coil'];
export const isIgnitionUpgradeCase=(f:Fault)=>f==='ignitionUpgrade';
export const ignitionUpgradeInitial=():IgnitionUpgradeWork=>({open:false,stockDisconnected:false,removed:[],inspected:false,parts:{},installed:[],connected:[]});
export const ignitionUpgradeCost=kit.cost;
export const ignitionUpgradeFunctional=(w:IgnitionUpgradeWork)=>!w.open&&stock.every(g=>w.removed.includes(g))&&groups.every(g=>w.installed.includes(g)&&w.connected.includes(g))&&kit.compatible(w);
export const ignitionUpgradeReady=(w:IgnitionUpgradeWork)=>ignitionUpgradeFunctional(w)&&kit.withinBudget(w);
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
  const selected=kit.select(w,a.group,a.id);if(!selected)return reply('Такой детали нет.');
  return reply('Деталь выбрана. Установи её в соответствующее гнездо.',{...w,parts:selected.parts,installed:w.installed.filter(g=>g!==a.group),connected:w.connected.filter(g=>g!==a.group)});
 }
 if(a.type==='install'){
  if(!groups.includes(a.group)||!stock.every(g=>w.removed.includes(g)))return reply('Сними штатный распределитель и катушку.');
  const p=part(w,a.group);if(!p)return reply('Сначала выбери деталь из комплекта.');
  if(!p.mount)return reply(a.group==='distributor'?'Длинный вал не подходит к посадке двигателя 2101. Не устанавливай силой.':'Сопряжение или защита не подтверждены. Монтаж не допускается.');
  return reply('Деталь установлена в своё гнездо.',{...w,installed:withMember(w.installed,a.group)});
 }
 if(a.type==='connect'){
  if(!w.installed.includes(a.group))return reply('Сначала установи деталь.');
  return reply('Направляющий разъём макета соединён.',{...w,connected:withMember(w.connected,a.group)});
 }
 if(a.type==='assemble'){
  if(!stock.every(g=>w.removed.includes(g))||!groups.every(g=>w.installed.includes(g)&&w.connected.includes(g)))return reply('Установи все компоненты и восстанови разъёмы.');
  return reply('Комплект собран. Подключи питание и проверь запуск.',{...w,open:false,stockDisconnected:false});
 }
 return reply('Выбери действие у узла.');
}
export function validIgnitionUpgrade(w:unknown):w is IgnitionUpgradeWork{
 if(!w||typeof w!=='object')return false;const v=w as IgnitionUpgradeWork;
 return [v.open,v.stockDisconnected,v.inspected].every(x=>typeof x==='boolean')&&(!v.stockDisconnected||v.open)&&uniqueSubset(v.removed,stock)&&uniqueSubset(v.installed,groups)&&uniqueSubset(v.connected,v.installed)&&kit.valid(v.parts)&&v.installed.every(g=>part(v,g)?.mount);
}
