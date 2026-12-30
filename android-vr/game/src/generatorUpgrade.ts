import data from './data/generatorUpgrade.json';
import {CHARGE_SERVICE} from './data/vehicleProfiles';
import {assemblyKit,withMember,uniqueSubset} from './assemblyKit';
import type {GameState,Fault} from './model';
export const GENERATOR_UPGRADE={...data,position:CHARGE_SERVICE.position};
export type GeneratorGroup=keyof typeof data.parts;
export type GeneratorUpgradeWork={open:boolean;disconnected:boolean;beltReleased:boolean;stockRemoved:boolean;parts:Partial<Record<GeneratorGroup,string>>;installed:GeneratorGroup[];connected:GeneratorGroup[]};
export type GeneratorUpgradeAction={type:'begin'|'disconnect'|'belt'|'remove'|'assemble'}|{type:'part';group:GeneratorGroup;id:string}|{type:'install'|'connect';group:GeneratorGroup};
const kit=assemblyKit(data),{groups,part}=kit,ports:GeneratorGroup[]=['harness','excitation'];
export const isGeneratorUpgradeCase=(f:Fault)=>f==='generatorUpgrade';
export const generatorUpgradeInitial=():GeneratorUpgradeWork=>({open:false,disconnected:false,beltReleased:false,stockRemoved:false,parts:{},installed:[],connected:[]});
export const generatorUpgradeCost=kit.cost;
export const generatorUpgradeOverage=(w:GeneratorUpgradeWork)=>Math.max(0,kit.cost(w)-data.budget);
const assembled=(w:GeneratorUpgradeWork)=>!w.open&&w.stockRemoved&&!w.beltReleased&&groups.every(g=>w.installed.includes(g))&&ports.every(g=>w.connected.includes(g));
export const generatorUpgradeReady=(w:GeneratorUpgradeWork)=>assembled(w)&&kit.compatible(w)&&kit.withinBudget(w);
export function generatorUpgradeResult(s:Pick<GameState,'lights'|'isolated'|'chargeMode'|'generatorUpgradeWork'>){
 const f=data.fixture,w=s.generatorUpgradeWork,mode=s.chargeMode||'off',running=s.lights&&!s.isolated&&mode!=='off'&&!w?.open;
 const modified=!!w&&assembled(w),newUnit=modified&&w?.parts.generator==='G222',correct=!!w&&modified&&!!part(w,'harness')?.compatible&&!!part(w,'excitation')?.compatible&&(newUnit?w.parts.regulator==='R222':w.parts.regulator==='R221');
 const rated=newUnit?f.upgradeRated:f.stockRated,capacity=!running?0:mode==='idle'?(newUnit?f.idleUpgradeCap:f.idleStockCap):rated;
 const demand=!running?0:mode==='load'?f.addedLoad:f.idleLoad,output=running&&(!modified||correct)?Math.min(capacity,demand+f.targetCharge):0,net=output-demand;
 const battery=s.isolated?0:!running?f.batteryRest:net>=0?(mode==='load'?f.chargeVoltageLoad:f.chargeVoltageIdle):f.batteryRest+net*f.dischargeSlope;
 const generator=s.isolated?0:battery+(output>0?f.drop:0),lamp=running&&output===0;
 return {running,rated,demand,output,net,battery,generator,lamp,status:!running?'off':net<0?'deficit':'charging'};
}
export function generatorUpgradeReduce(w:GeneratorUpgradeWork,a:GeneratorUpgradeAction,safe:boolean){
 const reply=(message:string,state=w)=>({message,state});
 if(!safe)return reply('Останови двигатель, сними приборы и отключи питание перед работой.');
 if(a.type==='begin')return w.open?reply('Узел уже открыт.'):reply('Привод изолирован. Разъедини соединения.',{...w,open:true,disconnected:false});
 if(!w.open)return reply('Сначала открой рабочий узел.');
 if(a.type==='disconnect')return reply('Электрические соединения изолированного макета разъединены.',{...w,disconnected:true,connected:[]});
 if(!w.disconnected)return reply('Сначала разъедини соединения.');
 if(a.type==='belt'){
  if(w.beltReleased&&(!w.installed.includes('generator')||!w.installed.includes('mount')||!w.installed.includes('pulley')))return reply('Сначала установи генератор, крепление и согласованный шкив.');
  return reply(w.beltReleased?'Привод восстановлен в макете.':'Привод освобождён.',{...w,beltReleased:!w.beltReleased});
 }
 if(a.type==='remove'){
  if(!w.beltReleased)return reply('Сначала освободи привод.');
  return reply('Штатный генератор снят.',{...w,stockRemoved:true});
 }
 if(a.type==='part'){
  const selected=kit.select(w,a.group,a.id);if(!selected)return reply('Такой детали нет.');
  if(!w.beltReleased&&w.installed.includes(a.group)&&['generator','mount','pulley'].includes(a.group))return reply('Сначала освободи привод.');
  const next={...w,parts:selected.parts,installed:w.installed.filter(g=>g!==a.group),connected:w.connected.filter(g=>g!==a.group)},over=generatorUpgradeOverage(next);
  return reply(over?'Деталь выбрана. Перерасход сметы: +'+over+' ₽. Можно выбрать более дешёвый совместимый компонент.':'Деталь выбрана. Установи её в соответствующее гнездо.',next);
 }
 if(a.type==='install'){
  if(!w.stockRemoved)return reply('Сними штатный генератор.');
  const p=part(w,a.group);if(!p)return reply('Сначала выбери деталь.');
  if(!p.mount)return reply('Посадка, профиль или защита не подтверждены. Не устанавливай силой.');
  return reply('Компонент установлен в гнездо макета.',{...w,installed:withMember(w.installed,a.group)});
 }
 if(a.type==='connect'){
  if(!ports.includes(a.group)||!w.installed.includes(a.group))return reply('Сначала установи соответствующий комплект.');
  return reply('Условное соединение восстановлено.',{...w,connected:withMember(w.connected,a.group)});
 }
 if(a.type==='assemble'){
  if(w.beltReleased||!w.stockRemoved||!groups.every(g=>w.installed.includes(g))||!ports.every(g=>w.connected.includes(g)))return reply('Установи все компоненты, восстанови привод и соединения.');
  return reply('Комплект собран. Подключи питание и сравни ток под нагрузкой.',{...w,open:false,disconnected:false});
 }
 return reply('Выбери физическое действие.');
}
export function validGeneratorUpgrade(w:unknown):w is GeneratorUpgradeWork{
 if(!w||typeof w!=='object')return false;const v=w as GeneratorUpgradeWork;
 return [v.open,v.disconnected,v.beltReleased,v.stockRemoved].every(x=>typeof x==='boolean')&&(!v.disconnected||v.open)&&(!v.beltReleased||v.open)&&uniqueSubset(v.installed,groups)&&uniqueSubset(v.connected,ports)&&v.connected.every(g=>v.installed.includes(g))&&kit.valid(v.parts)&&v.installed.every(g=>part(v,g)?.mount);
}
