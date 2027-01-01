// Discrete virtual valve-train fixture. Gap/gauge values are model divisions,
// not OEM millimeters, torque, timing or actual pressure specifications.
import data from './data/diagnosticSandbox.json';
import {text,type TextUid} from './data/texts';
import {CYLINDERS} from './secondaryIgnition';
export const VALVE=data.valve;
export type ValveFault={cylinder:number|'all';gap:number}|null;
export type ValveWork={coverOpen:boolean;selected:number|null;gaps:Record<string,number>;gauge:number|null;inserted:boolean};
export type ValveAction={type:'cover'|'insert'|'withdraw'}|{type:'select';cylinder:number}|{type:'gauge';width:number}|{type:'adjust';direction:1|-1};
export const valveInitial=():ValveWork=>({coverOpen:false,selected:null,gaps:{},gauge:null,inserted:false});
export function valveGap(w:ValveWork,f:ValveFault,cylinder:number){
 return w.gaps[String(cylinder)]??(f&&(f.cylinder==='all'||f.cylinder===cylinder)?f.gap:VALVE.nominalGap);
}
export function cylinderMechanics(w:ValveWork,f:ValveFault,cylinder:number){
 const gap=valveGap(w,f,cylinder);
 // A valve that cannot seat loses compression; excessive gap reduces valve
 // lift/airflow in this deliberately exaggerated model. They are distinct.
 const compression=gap<VALVE.nominalGap?VALVE.compressionAtZero+gap*VALVE.compressionPerStep:100;
 const air=gap===VALVE.maxGap?VALVE.airAtExcessiveGap:100;
 return {compression,air,compressionOK:compression>=VALVE.compressionMinimum,airOK:air>=VALVE.airMinimum};
}
export function valveReduce(w:ValveWork,a:ValveAction,f:ValveFault,safe:boolean,held:boolean):{state:ValveWork;message:string}{
 const say=(id:TextUid,state=w)=>({state,message:text(id)});
 if(!safe)return say('text.sandbox.valve.safe');
 if(a.type==='cover'){
  if(w.inserted)return say('text.sandbox.valve.withdrawFirst');
  return say(w.coverOpen?'text.sandbox.valve.closed':'text.sandbox.valve.opened',{...w,coverOpen:!w.coverOpen,selected:null,gauge:null,inserted:false});
 }
 if(!w.coverOpen)return say('text.sandbox.valve.needCover');
 if(a.type==='withdraw')return say('text.sandbox.valve.withdrawn',{...w,inserted:false});
 if(w.inserted)return say('text.sandbox.valve.withdrawFirst');
 if(a.type==='select'&&CYLINDERS.includes(a.cylinder))return {...say('text.sandbox.valve.selected',{...w,selected:a.cylinder,gauge:null}),message:'Цилиндр '+a.cylinder+' · '+text('text.sandbox.valve.selected')};
 if(w.selected===null)return say('text.sandbox.valve.selectFirst');
 if(a.type==='gauge'){
  if(!held)return say('text.sandbox.valve.needGauge');
  return VALVE.gauges.includes(a.width)?say('text.sandbox.valve.gaugeSelected',{...w,gauge:a.width}):say('text.sandbox.valve.needGauge');
 }
 if(a.type==='insert'){
  if(!held||w.gauge===null)return say('text.sandbox.valve.needGauge');
  const gap=valveGap(w,f,w.selected);
  return w.gauge>gap?say('text.sandbox.valve.noFit'):say(w.gauge===gap?'text.sandbox.valve.snug':'text.sandbox.valve.loose',{...w,inserted:true});
 }
 if(a.type==='adjust'&&(a.direction===1||a.direction===-1)){
  const gap=Math.max(VALVE.minGap,Math.min(VALVE.maxGap,valveGap(w,f,w.selected)+a.direction));
  return say('text.sandbox.valve.adjusted',{...w,gaps:{...w.gaps,[w.selected]:gap}});
 }
 return say('text.sandbox.valve.selectFirst');
}
export function validValve(x:unknown):x is ValveWork{
 if(!x||typeof x!=='object')return false;
 const w=x as ValveWork;
 return typeof w.coverOpen==='boolean'&&typeof w.inserted==='boolean'&&(w.selected===null||CYLINDERS.includes(w.selected))&&(w.gauge===null||VALVE.gauges.includes(w.gauge))&&!!w.gaps&&typeof w.gaps==='object'&&Object.entries(w.gaps).every(([k,v])=>CYLINDERS.map(String).includes(k)&&Number.isInteger(v)&&v>=VALVE.minGap&&v<=VALVE.maxGap)&&(!w.inserted||w.coverOpen&&w.selected!==null&&w.gauge!==null)&&(w.coverOpen||w.selected===null&&w.gauge===null&&!w.inserted);
}
