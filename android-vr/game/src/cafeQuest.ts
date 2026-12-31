// Optional fictional 5 V adapter model. No real mains or cable modification.
import {labPair,labRead,labCanonical,labValueText,type LabMeterState} from './labMeter';
import catalog from './data/scenes/cafeAdapter.json';
import {text,type TextUid} from './data/texts';
export const cafeAdapter=catalog;
export type CafePhase='offered'|'diagnose'|'repair'|'retest'|'done';
export type CafePosition='A'|'B';
export type CafePart='old'|'replacement';
export interface CafeRecord{kind:'source'|'rest'|'move'|'inspect';value:number|null;afterRepair:boolean}
export interface CafeState{phase:CafePhase;repaired:boolean;records:CafeRecord[];message:string;observations?:string[];position?:CafePosition;connected?:boolean;tested?:CafePosition[]}
export type CafeAction='discover'|'accept'|'source'|'inspect'|'rest'|'move'|'conclude'|'repair'|'finish'|'disconnect'|'connect'|{type:'replace';part:CafePart}|{type:'position';position:CafePosition}|{type:'meter';meter:LabMeterState};
const read=(key:TextUid)=>text(key);
export const cafeInitial=():CafeState=>({phase:'offered',repaired:false,records:[],message:read('text.npc.lena.line.request')});
export const cafeConnected=(s:CafeState)=>s.connected!==false;
export const cafeFixture=(s:CafeState)=>({points:{source:cafeConnected(s)?catalog.voltage:0,load:!cafeConnected(s)?0:s.position==='B'&&!s.repaired?catalog.intermittentVoltage:catalog.voltage,gnd:0}});
export const cafeOutput=(s:CafeState)=>!cafeConnected(s)?'off':cafeFixture(s).points.load===catalog.voltage?'on':'weak';
export const cafeTested=(s:CafeState):CafePosition[]=>s.tested??(['A','B'] as const).filter(p=>s.repaired&&s.records.some(r=>r.afterRepair&&r.kind===(p==='A'?'rest':'move')&&r.value===catalog.voltage));
export const cafeReady=(s:CafeState)=>s.repaired&&cafeConnected(s)&&cafeTested(s).includes('A')&&cafeTested(s).includes('B')&&cafeOutput(s)==='on';
export const CAFE_REWARD={xp:80,cash:500};
export function cafeReduce(s:CafeState,a:CafeAction):CafeState{
 const note=(key:TextUid)=>({...s,message:read(key)});
 if(s.phase==='done')return note('text.cafe.adapter.closed');
 if(a==='discover'||a==='accept')return s.phase==='offered'?{...s,phase:'diagnose',message:read('text.cafe.adapter.accepted')}:s;
 if(s.phase==='offered')return note('text.cafe.adapter.offered');
 if(a==='disconnect')return {...s,connected:false,tested:[],message:read('text.cafe.adapter.disconnected')};
 if(a==='connect')return {...s,connected:true,message:read('text.cafe.adapter.connected')};
 if(a==='finish')return cafeReady(s)?{...s,phase:'done',message:read('text.cafe.adapter.reward')}:note('text.cafe.adapter.notReady');
 if(typeof a==='object'){
  if(a.type==='replace'){
   if(cafeConnected(s))return note('text.cafe.adapter.safe');
   return {...s,phase:'retest',repaired:a.part==='replacement',tested:[],message:read('text.cafe.adapter.seated')};
  }
  if(a.type==='position'){
   const next={...s,position:a.position};
   const tested=s.repaired&&cafeConnected(s)&&cafeOutput(next)==='on'?[...new Set([...cafeTested(s),a.position])]:cafeTested(s);
   return {...next,tested,message:read(cafeReady({...next,tested})?'text.cafe.adapter.ready':cafeConnected(s)?'text.cafe.adapter.connected':'text.cafe.adapter.disconnected')};
  }
  const r=labRead(a.meter,cafeFixture(s));if(!r||r.unit!=='В')return note('text.cafe.adapter.probes');
  const label=(point:string|null)=>point==='source'?read('text.cafe.adapter.point.source'):point==='load'?read('text.cafe.adapter.point.load'):read('text.cafe.adapter.point.gnd');
  const observation=(s.repaired?'после':'до')+' · '+(s.position||'A')+' · '+label(a.meter.red)+' → '+label(a.meter.black)+' · '+labValueText(r);
  const observations=[...new Set([...(s.observations||[]),observation])].slice(-80);
  const kind=labPair(a.meter,'source','gnd')?'source':labPair(a.meter,'load','gnd')?(s.position==='B'?'move':'rest'):null;
  if(!kind||!cafeConnected(s))return {...s,observations,message:read('text.cafe.adapter.recorded')};
  const value=labCanonical(a.meter,kind==='source'?'source':'load',r.value);
  const record:CafeRecord={kind,value,afterRepair:s.repaired};
  return {...s,observations,records:[...s.records.filter(x=>x.kind!==kind||x.afterRepair!==s.repaired),record].slice(-80),message:read('text.cafe.adapter.recorded')};
 }
 if(a==='inspect')return s;
 return note('text.cafe.adapter.notReady');
}
export function validCafe(value:unknown):value is CafeState{
 if(!value||typeof value!=='object')return false;const s=value as CafeState;
 return ['offered','diagnose','repair','retest','done'].includes(s.phase)&&(s.position===undefined||s.position==='A'||s.position==='B')&&(s.connected===undefined||typeof s.connected==='boolean')&&(s.tested===undefined||Array.isArray(s.tested)&&s.tested.length<=2&&new Set(s.tested).size===s.tested.length&&s.tested.every(p=>p==='A'||p==='B'))&&(s.observations===undefined||Array.isArray(s.observations)&&s.observations.length<=80&&s.observations.every(x=>typeof x==='string'&&x.length<=200))&&typeof s.repaired==='boolean'&&typeof s.message==='string'&&Array.isArray(s.records)&&s.records.length<=80&&s.records.every(r=>r&&['source','rest','move','inspect'].includes(r.kind)&&(r.value===null||Number.isFinite(r.value))&&typeof r.afterRepair==='boolean');
}
