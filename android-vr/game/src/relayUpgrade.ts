import data from './data/relayUpgrade.json';
import type {GameState,Fault} from './model';
import {compatCost} from './compatCareer';
export const RELAY_UPGRADE={...data,position:data.position as [number,number,number]};
type PartGroup=keyof typeof data.parts;
export type RelayUpgradeWork={open:boolean;groundOpen:boolean;groundCleaned:boolean;parts:Partial<Record<PartGroup,string>>;links:string[];first:string|null;installed:boolean;offChecked:boolean};
export type RelayUpgradeAction={type:'begin'|'ground'|'clean'|'clear'|'assemble'}|{type:'part';group:PartGroup;id:string}|{type:'link';node:string};
export const isRelayUpgradeCase=(f:Fault)=>f==='relayUpgrade';
export const relayUpgradeInitial=():RelayUpgradeWork=>({open:false,groundOpen:false,groundCleaned:false,parts:{},links:[],first:null,installed:false,offChecked:false});
const part=(w:RelayUpgradeWork,g:PartGroup)=>data.parts[g].find(p=>p.id===w.parts[g]);
export const relayUpgradeCost=(w:RelayUpgradeWork)=>compatCost({part:(Object.keys(data.parts) as PartGroup[]).reduce((sum,g)=>sum+(part(w,g)?.price||0),0),adapter:0,labor:data.labor,testing:data.testing,delivery:0});
export const relayUpgradeReady=(w:RelayUpgradeWork)=>w.installed&&!w.open&&w.groundCleaned&&(Object.keys(data.parts) as PartGroup[]).every(g=>part(w,g)?.compatible)&&w.links.length===data.links.length&&relayUpgradeCost(w)<=data.budget;
export function relayUpgradeVoltage(s:Pick<GameState,'lights'|'isolated'|'relayUpgradeWork'>){
 const f=data.fixture,w=s.relayUpgradeWork,source=s.isolated?0:f.sourceV;
 const fed=!!w&&!w.open&&s.lights&&!s.isolated&&(!w.installed||part(w,'relay')?.compatible&&part(w,'socket')?.compatible&&part(w,'fuse')?.compatible&&w.links.length===data.links.length);
 const feed=w?.installed?(part(w,'harness')?.compatible?f.relayFeedR:f.wornFeedR):f.stockFeedR,ground=w?.groundCleaned?f.groundCleanR:f.groundFaultR;
 const amps=fed?source/(f.loadR+feed+ground):0;
 return {source,plus:fed?source-amps*feed:0,minus:amps*ground,lamp:amps*f.loadR,amps};
}
export function relayUpgradeReduce(w:RelayUpgradeWork,a:RelayUpgradeAction,safe:boolean){
 const reply=(message:string,state=w)=>({message,state});
 if(!safe)return reply('Выключи фары, сними щупы и отключи питание перед работой.');
 if(a.type==='begin')return w.open?reply('Узел уже открыт.'):reply('Штатная ветвь изолирована. Осмотри массу и подбери комплект.',{...w,open:true,offChecked:false});
 if(!w.open)return reply('Сначала открой узел доработки.');
 if(a.type==='ground')return reply(w.groundOpen?'Контакт массы закреплён.':w.groundCleaned?'Контакт массы разъединён: поверхности чистые.':'Контакт массы разъединён: видны окислы.',{...w,groundOpen:!w.groundOpen});
 if(a.type==='clean')return !w.groundOpen?reply('Сначала разъедини контакт массы.'):reply('Контактные поверхности очищены.',{...w,groundCleaned:true});
 if(a.type==='part'){
  const selected=data.parts[a.group]?.find(p=>p.id===a.id);if(!selected)return reply('Такой детали нет.');
  if(a.group==='fuse'&&!selected.compatible)return reply('Защита не подтверждена. Такой вариант нельзя подключать.');
  return reply('Деталь установлена в гнездо комплекта.',{...w,parts:{...w.parts,[a.group]:a.id}});
 }
 if(a.type==='link'){
  if(!data.nodes.some(n=>n.id===a.node))return reply('Выбери контакт на макете.');
  if(!w.first)return reply('Первый конец выбран. Найди второй.',{...w,first:a.node});
  if(w.first===a.node)return reply('Выбери второй конец.');
  const match=data.links.find(x=>x.a===w.first&&x.b===a.node||x.b===w.first&&x.a===a.node);
  if(!match)return reply('Защита макета: несовместимые точки. Выбери другую пару.',{...w,first:null});
  return reply('Соединение установлено.',{...w,links:[...new Set([...w.links,match.id])],first:null});
 }
 if(a.type==='clear')return reply('Выбор сброшен.',{...w,first:null});
 if(a.type==='assemble'){
  if(w.groundOpen||w.first||w.links.length!==data.links.length||!(Object.keys(data.parts) as PartGroup[]).every(g=>part(w,g)))return reply('Закрепи массу, установи все компоненты и соедини контакты.');
  return reply('Комплект собран. Восстанови питание, проверь штатную команду и свет.',{...w,open:false,installed:true,offChecked:false});
 }
 return reply('Выбери физическое действие.');
}
export function validRelayUpgrade(w:unknown):w is RelayUpgradeWork{
 if(!w||typeof w!=='object')return false;const v=w as RelayUpgradeWork;
 return [v.open,v.groundOpen,v.groundCleaned,v.installed,v.offChecked].every(x=>typeof x==='boolean')&&(!v.groundOpen||v.open)&&(!v.first||v.open&&data.nodes.some(n=>n.id===v.first))&&!!v.parts&&typeof v.parts==='object'&&Object.entries(v.parts).every(([g,id])=>data.parts[g as PartGroup]?.some(p=>p.id===id))&&Array.isArray(v.links)&&v.links.length<=data.links.length&&v.links.every(x=>data.links.some(n=>n.id===x))&&new Set(v.links).size===v.links.length;
}
