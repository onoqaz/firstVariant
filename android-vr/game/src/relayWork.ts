import data from './data/relayService.json';
import {physicalRelayWorkflow} from './orderWorkflow';
import type {GameState} from './model';
export const RELAY_TARGETS=['K1','S1'] as const;
export type RelayTarget=typeof RELAY_TARGETS[number];
const STAGES=['detached','inspected','fitted','ready'] as const;
export type RelayWork={target:RelayTarget;stage:typeof STAGES[number];serviced?:RelayTarget[]};
export type RelayAction={type:'detach'|'inspect'|'connect';target:RelayTarget}|{type:'fit';target:RelayTarget;part:'compatible'|'other'};
export const RELAY_SERVICE=data;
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
 if(!w||typeof w!=='object')return false;const v=w as RelayWork;return RELAY_TARGETS.includes(v.target)&&STAGES.includes(v.stage)&&(v.serviced===undefined||Array.isArray(v.serviced)&&v.serviced.every(id=>RELAY_TARGETS.includes(id))&&new Set(v.serviced).size===v.serviced.length&&(v.stage!=='ready'||v.serviced.includes(v.target)));
}
export function relayReduce(w:RelayWork|undefined,a:RelayAction):{state:RelayWork|undefined;message:string}{
 const reply=(message:string,state=w)=>({state,message});
 if(!RELAY_TARGETS.includes(a.target))return reply('Выбери доступный узел.');
 if(relayOpen(w)&&w!.target!==a.target)return reply('Сначала собери начатый узел.');
 const serviced=relayServiced(w),target=data.targets[a.target],next=(stage:RelayWork['stage'],message:string)=>reply(message,{target:a.target,stage,serviced:stage==='ready'?[...new Set([...serviced,a.target])]:serviced});
 if((!w||w.stage==='ready')&&a.type==='detach')return next('detached',a.target+' отсоединён. Осмотри его и ответную часть.');
 if(w?.stage==='detached'&&a.type==='inspect')return next('inspected',target.observation);
 if(w?.stage==='inspected'&&a.type==='fit')return a.part==='compatible'?next('fitted','Деталь подходит по паспорту. Закончи сборку.'):reply('Деталь несовместима по паспорту. Выбери подходящую.');
 if(w?.stage==='fitted'&&a.type==='connect')return next('ready','Узел собран. Восстанови питание и включи фары.');
 return reply('Сначала выполни предыдущий физический шаг.');
}
