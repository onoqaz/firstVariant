import data from './data/relayService.json';
import {physicalRelayWorkflow} from './orderWorkflow';
import type {GameState,Point} from './model';
export const RELAY_TARGETS=['K1','S1'] as const;
export type RelayTarget=typeof RELAY_TARGETS[number];
const STAGES=['detached','inspected','fitted','ready'] as const;
export type RelayWork={target:RelayTarget;stage:typeof STAGES[number];serviced?:RelayTarget[];benchOn?:boolean};
export type RelayAction={type:'detach'|'inspect'|'connect'|'reinstall'|'bench';target:RelayTarget}|{type:'fit';target:RelayTarget;part:'compatible'|'other'};
export const RELAY_SERVICE=data;
export const RELAY_COMPONENT_POINTS=data.componentPoints;
export type RelayComponentPoint=keyof typeof RELAY_COMPONENT_POINTS;
export const isRelayComponentPoint=(p:unknown):p is RelayComponentPoint=>typeof p==='string'&&Object.hasOwn(RELAY_COMPONENT_POINTS,p);
export const componentPointTarget=(p:RelayComponentPoint):RelayTarget=>p==='relayS1Wire'||p==='relayS1Contact'?'S1':'K1';
export const relayPosition=(values:readonly number[]):[number,number,number]=>[values[0],values[1],values[2]];
export const relayServiceAvailable=(s:GameState)=>physicalRelayWorkflow(s)&&['diagnose','repair','retest'].includes(s.phase);
// Visible service prerequisites, not hidden fault information. The same
// conditions drive the local affordance and the order's return shortcut.
export function relayServiceBlockers(s:GameState):string[]{
 const blockers:string[]=[];
 if(s.lights)blockers.push('Фары включены — выключи их.');
 if(!s.isolated)blockers.push('Питание цепи подключено — отключи его.');
 if(s.red||s.black||s.clampWire)blockers.push('Щупы или клещи подключены — сними их.');
 if(s.jumper)blockers.push('Перемычка не убрана — верни её в сумку.');
 return blockers;
}
export const relayOpen=(w?:RelayWork)=>!!w&&w.stage!=='ready';
// Legacy assembled saves have one completed target. New work retains
// every previously assembled compatible part on the same vehicle.
export const relayServiced=(w?:RelayWork):RelayTarget[]=>w?.serviced??(w?.stage==='ready'?[w.target]:[]);
export const relayResolved=(w:RelayWork|undefined,fault:string)=>w?.stage==='ready'&&relayServiced(w).some(id=>data.targets[id].fault===fault);
export function validRelayWork(w:unknown):w is RelayWork{
 if(!w||typeof w!=='object')return false;const v=w as RelayWork;return RELAY_TARGETS.includes(v.target)&&STAGES.includes(v.stage)&&(v.serviced===undefined||Array.isArray(v.serviced)&&v.serviced.every(id=>RELAY_TARGETS.includes(id))&&new Set(v.serviced).size===v.serviced.length)&&(v.benchOn===undefined||typeof v.benchOn==='boolean'&&(!v.benchOn||v.target==='K1'&&['detached','inspected'].includes(v.stage)));
}
export function relayReduce(w:RelayWork|undefined,a:RelayAction):{state:RelayWork|undefined;message:string}{
 const reply=(message:string,state=w)=>({state,message});
 if(!RELAY_TARGETS.includes(a.target))return reply('Выбери доступный узел.');
 if(relayOpen(w)&&w!.target!==a.target)return reply('Сначала собери начатый узел.');
 const serviced=relayServiced(w),target=data.targets[a.target],next=(stage:RelayWork['stage'],message:string,replace=false)=>reply(message,{target:a.target,stage,serviced:replace?[...new Set([...serviced,a.target])]:serviced});
 if((!w||w.stage==='ready')&&a.type==='detach')return next('detached',a.target+' отсоединён. Можно проверить снятую деталь прибором или собрать узел.');
 if(w?.stage==='detached'&&a.type==='inspect')return next('inspected',target.observation);
 if(w&&['detached','inspected'].includes(w.stage)&&a.type==='bench'&&a.target==='K1')return reply(w.benchOn?'Команда стенда снята.':'Команда стенда подана на изолированном макете.',{...w,benchOn:!w.benchOn});
 if(w&&['detached','inspected'].includes(w.stage)&&a.type==='fit')return a.part==='compatible'?next('ready','Совместимая деталь установлена. Узел собран.',true):reply('Деталь несовместима по паспорту. Выбери подходящую.');
 if(w&&['detached','inspected'].includes(w.stage)&&a.type==='reinstall')return next('ready','Прежняя деталь установлена обратно. Узел собран.');
 if(w?.stage==='fitted'&&a.type==='connect')return next('ready','Узел собран. Восстанови питание и включи фары.',true);
 return reply('Сначала выполни предыдущий физический шаг.');
}

/** Separate disconnected component fixture; never treats socket points as component contacts. */
export function relayComponentExposed(s:Pick<GameState,'isolated'|'lights'|'relayWork'>,p:unknown):p is RelayComponentPoint{
 return isRelayComponentPoint(p)&&!!s.isolated&&!s.lights&&!!s.relayWork&&['detached','inspected'].includes(s.relayWork.stage)&&componentPointTarget(p)===s.relayWork.target;
}
export function relayComponentResistance(s:Pick<GameState,'variant'|'isolated'|'lights'|'relayWork'>,red:Point,black:Point):number|'OL'|null{
 if(red===black||!relayComponentExposed(s,red)||!relayComponentExposed(s,black))return null;
 const w=s.relayWork!,pair=(points:readonly string[])=>points.includes(red)&&points.includes(black),healthy=relayServiced(w).includes(w.target)||data.targets[w.target].fault!==s.variant;
 if(w.target==='S1')return pair(data.componentTests.S1.contact)?healthy?data.componentTests.S1.closedOhm:'OL':null;
 const test=data.componentTests.K1;
 if(pair(test.coil))return w.benchOn?null:test.coilOhm;
 if(pair(test.contact))return w.benchOn&&healthy?test.closedOhm:'OL';
 return null;
}
