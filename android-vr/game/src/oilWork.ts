// Normalized, accelerated virtual engine model; no OEM volume, pressure or service procedure.
import data from './data/diagnosticSandbox.json';
import {text,type TextUid} from './data/texts';
import {withMember,uniqueSubset} from './assemblyKit';
export const OIL=data.oil;
export type OilZone=keyof typeof OIL.zones;
export const OIL_ZONES=Object.keys(OIL.zones) as OilZone[];
export const oilInternal=(zone:OilZone)=>OIL.zones[zone].kind==='internal';
export const oilLabel=(zone:OilZone)=>text(OIL.zones[zone].labelTextUid as TextUid);
export type OilFault={zone:OilZone;loss:number}|null;
export type OilWork={level:number;dipOut:boolean;capOpen:boolean;observed:OilZone|null;removed:OilZone|null;replaced:OilZone[];wet:OilZone[];lastLoss:number|null;exhaustOil?:boolean;exhaustObserved?:boolean};
export type OilAction={type:'dip'|'cap'|'topUp'|'cycle'|'inspectExhaust'|'remove'|'replace'|'reinstall'}|{type:'inspect';zone:OilZone};
export const oilInitial=(level:number):OilWork=>({level,dipOut:false,capOpen:false,observed:null,removed:null,replaced:[],wet:[],lastLoss:null,exhaustOil:false,exhaustObserved:false});
export const oilOpen=(w:OilWork)=>w.dipOut||w.capOpen||w.removed!==null;
export const oilLevelSafe=(w:OilWork)=>w.level>=OIL.minimum&&w.level<=OIL.maximum;
export const oilReady=(w:OilWork)=>oilLevelSafe(w)&&!oilOpen(w)&&w.lastLoss===0;
export const oilPartDamaged=(w:OilWork,f:OilFault,zone:OilZone)=>!!f&&f.zone===zone&&!w.replaced.includes(zone);
export function oilReduce(w:OilWork,a:OilAction,f:OilFault,stopped:boolean,safe:boolean,running:boolean):{state:OilWork;message:string;stop?:boolean}{
 const say=(id:TextUid,state=w,stop=false)=>({state,message:text(id),stop});
 if(a.type==='cycle'){
  if(!running||oilOpen(w))return say('text.sandbox.oil.cycleNeed');
  if(!oilLevelSafe(w))return say('text.sandbox.oil.low');
  const loss=f&&oilPartDamaged(w,f,f.zone)?Math.min(w.level,f.loss):0;
  const internal=!!(loss&&f&&oilInternal(f.zone));
  const next={...w,level:w.level-loss,lastLoss:loss,wet:loss&&f&&!internal?[f.zone]:[],observed:null,exhaustOil:internal,exhaustObserved:false};
  return say(oilLevelSafe(next)?'text.sandbox.oil.cycleDone':'text.sandbox.oil.cycleStopped',next,!oilLevelSafe(next));
 }
 if(a.type==='inspectExhaust'){
  if(!running||w.lastLoss===null)return say('text.sandbox.oil.exhaustNeed');
  return say(w.exhaustOil?'text.sandbox.oil.exhaustOil':'text.sandbox.oil.exhaustClean',{...w,exhaustOil:!!w.exhaustOil,exhaustObserved:true});
 }
 if(!stopped)return say('text.sandbox.oil.stop');
 if(a.type==='dip')return w.removed?say('text.sandbox.oil.closed'):say(w.dipOut?'text.sandbox.oil.dipIn':'text.sandbox.oil.dipOut',{...w,dipOut:!w.dipOut});
 if(a.type==='cap')return w.removed?say('text.sandbox.oil.closed'):say(w.capOpen?'text.sandbox.oil.capClosed':'text.sandbox.oil.capOpen',{...w,capOpen:!w.capOpen});
 if(a.type==='topUp'){
  if(!w.capOpen)return say('text.sandbox.oil.capRequired');
  if(w.level+OIL.topUpStep>OIL.maximum)return say('text.sandbox.oil.full');
  return say('text.sandbox.oil.added',{...w,level:w.level+OIL.topUpStep,lastLoss:null,observed:null,exhaustObserved:false});
 }
 if(a.type==='inspect'&&OIL_ZONES.includes(a.zone)&&!w.removed){
  if(oilInternal(a.zone))return safe?say('text.sandbox.oil.headInspect',{...w,observed:a.zone}):say('text.sandbox.oil.safe');
  return say(w.wet.includes(a.zone)?'text.sandbox.oil.traceWet':w.lastLoss===null?'text.sandbox.oil.traceUnknown':'text.sandbox.oil.traceDry',{...w,observed:a.zone});
 }
 if(!safe)return say('text.sandbox.oil.safe');
 if(a.type==='remove'&&w.observed&&!oilOpen(w))return say('text.sandbox.oil.removed',{...w,removed:w.observed});
 if(w.removed&&(a.type==='replace'||a.type==='reinstall')){
  return say(a.type==='replace'?'text.sandbox.oil.replaced':'text.sandbox.oil.reinstalled',{...w,removed:null,replaced:a.type==='replace'?withMember(w.replaced,w.removed):w.replaced,wet:w.wet.filter(z=>z!==w.removed),lastLoss:null,observed:null,exhaustObserved:false});
 }
 return say(oilOpen(w)?'text.sandbox.oil.closed':'text.sandbox.oil.choose');
}
export const validOil=(w:unknown):w is OilWork=>{
 if(!w||typeof w!=='object')return false;
 const x=w as OilWork;
 return Number.isFinite(x.level)&&x.level>=0&&x.level<=OIL.maximum&&typeof x.dipOut==='boolean'&&typeof x.capOpen==='boolean'&&(x.observed===null||OIL_ZONES.includes(x.observed))&&(x.removed===null||OIL_ZONES.includes(x.removed)&&!x.dipOut&&!x.capOpen&&x.removed===x.observed)&&uniqueSubset(x.replaced,OIL_ZONES)&&uniqueSubset(x.wet,OIL_ZONES.filter(z=>!oilInternal(z)))&&(x.exhaustOil===undefined||typeof x.exhaustOil==='boolean')&&(x.exhaustObserved===undefined||typeof x.exhaustObserved==='boolean'&&(!x.exhaustObserved||typeof x.exhaustOil==='boolean'&&x.lastLoss!==null))&&(x.lastLoss===null||Number.isFinite(x.lastLoss)&&x.lastLoss>=0&&x.lastLoss<=OIL.maximum);
};
