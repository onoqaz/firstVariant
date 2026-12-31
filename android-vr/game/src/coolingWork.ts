// Accelerated, unitless thermal balance. No OEM temperatures or live-fluid service procedure.
import data from './data/diagnosticSandbox.json';
import {text,type TextUid} from './data/texts';
import {withMember,uniqueSubset} from './assemblyKit';
export const COOLING=data.cooling;
export type CoolingPart=keyof typeof COOLING.parts;
export const COOLING_PARTS=Object.keys(COOLING.parts) as CoolingPart[];
export type CoolingFault=CoolingPart|null;
export type ThermalPoint='head'|'inlet'|'outlet';
const points:ThermalPoint[]=['head','inlet','outlet'];
export type CoolingWork={heat:number;inlet:number;outlet:number;flow:number;stable:boolean;observed:ThermalPoint|null;selected:CoolingPart|null;removed:CoolingPart|null;replaced:CoolingPart[];bench:boolean};
export type CoolingAction={type:'cycle'|'cool'|'remove'|'replace'|'reinstall'|'bench'}|{type:'observe';point:ThermalPoint}|{type:'select';part:CoolingPart};
export const coolingLabel=(p:CoolingPart)=>text(COOLING.parts[p].labelTextUid as TextUid);
export const coolingInitial=():CoolingWork=>({heat:COOLING.ambient,inlet:COOLING.ambient,outlet:COOLING.ambient,flow:0,stable:false,observed:null,selected:null,removed:null,replaced:[],bench:false});
export const coolingOpen=(w:CoolingWork)=>w.removed!==null;
export const coolingHot=(w:CoolingWork)=>w.heat>=COOLING.limit;
const cold=(w:CoolingWork)=>w.heat===COOLING.ambient;
const damaged=(w:CoolingWork,f:CoolingFault,p:CoolingPart)=>f===p&&!w.replaced.includes(p);
export const coolingBenchMoves=(w:CoolingWork,f:CoolingFault)=>!damaged(w,f,'thermostat');
export const radiatorCapacity=(w:CoolingWork,f:CoolingFault)=>damaged(w,f,'radiator')?COOLING.radiatorRestrictedFlow:1;
export const radiatorBenchText=(capacity:number)=>text('text.sandbox.cooling.radiatorFlow')+Math.round(capacity*100)+text('text.sandbox.cooling.radiatorFlowSuffix');
const opening=(heat:number)=>Math.max(0,Math.min(1,(heat-COOLING.openingStart)/(COOLING.openingFull-COOLING.openingStart)));
export const coolingReady=(w:CoolingWork)=>!coolingOpen(w)&&!coolingHot(w)&&w.stable&&w.flow>0;
export const coolingReading=(w:CoolingWork,p:ThermalPoint)=>p==='head'?w.heat:w[p];
export const coolingObservationText=(w:CoolingWork,p:ThermalPoint)=>text(('text.sandbox.cooling.'+p) as TextUid)+': '+coolingReading(w,p)+' дел.';
export function coolingReduce(w:CoolingWork,a:CoolingAction,f:CoolingFault,stopped:boolean,safe:boolean,running:boolean):{state:CoolingWork;message:string;stop?:boolean}{
 const say=(key:TextUid,state=w,stop=false)=>({state,message:text(key),stop});
 if(a.type==='observe'&&points.includes(a.point))return {...say('text.sandbox.cooling.observe',{...w,observed:a.point}),message:coolingObservationText(w,a.point)};
 if(a.type==='cycle'){
  if(!running||coolingOpen(w))return say('text.sandbox.cooling.cycleNeed');
  if(coolingHot(w))return say('text.sandbox.cooling.hot',w,true);
  const valve=damaged(w,f,'thermostat')?0:opening(w.heat);
  const flow=valve*radiatorCapacity(w,f);
  const heat=Math.min(COOLING.limit,w.heat+COOLING.heatInput-Math.round(COOLING.radiatorRemoval*flow));
  const inlet=Math.round(COOLING.ambient+(heat-COOLING.ambient)*flow),outlet=Math.round(COOLING.ambient+(inlet-COOLING.ambient)*COOLING.radiatorOutletFraction);
  const next={...w,heat,inlet,outlet,flow,stable:heat===w.heat&&flow>0,observed:null,bench:false};
  return say(coolingHot(next)?'text.sandbox.cooling.hot':next.stable?'text.sandbox.cooling.stable':'text.sandbox.cooling.cycle',next,coolingHot(next));
 }
 if(a.type==='cool'){
  if(!stopped)return say('text.sandbox.cooling.coolNeed');
  const cool=(v:number)=>Math.max(COOLING.ambient,v-COOLING.coolStep);
  const next={...w,heat:cool(w.heat),inlet:cool(w.inlet),outlet:cool(w.outlet),flow:0,stable:false,observed:null};
  return say(cold(next)?'text.sandbox.cooling.cold':'text.sandbox.cooling.cool',next);
 }
 if(a.type==='select'&&COOLING_PARTS.includes(a.part)&&!coolingOpen(w))return {state:{...w,selected:a.part,bench:false},message:coolingLabel(a.part)};
 if(!safe||!cold(w))return say('text.sandbox.cooling.safe');
 if(a.type==='remove'&&w.selected&&!coolingOpen(w))return say('text.sandbox.cooling.removed',{...w,removed:w.selected,bench:false,stable:false});
 if(a.type==='bench'){
  if(w.removed==='radiator')return {state:{...w,bench:true},message:radiatorBenchText(radiatorCapacity(w,f))};
  return w.removed==='thermostat'?say(coolingBenchMoves(w,f)?'text.sandbox.cooling.benchMoves':'text.sandbox.cooling.benchStuck',{...w,bench:true}):say('text.sandbox.cooling.benchNeed');
 }
 if(w.removed&&(a.type==='replace'||a.type==='reinstall'))return say(a.type==='replace'?'text.sandbox.cooling.replaced':'text.sandbox.cooling.reinstalled',{...w,removed:null,replaced:a.type==='replace'?withMember(w.replaced,w.removed):w.replaced,bench:false,stable:false});
 return say('text.sandbox.cooling.choose');
}
export const validCooling=(raw:unknown):raw is CoolingWork=>{
 if(!raw||typeof raw!=='object')return false;const w=raw as CoolingWork;
 return [w.heat,w.inlet,w.outlet].every(v=>Number.isFinite(v)&&v>=COOLING.ambient&&v<=COOLING.limit)&&Number.isFinite(w.flow)&&w.flow>=0&&w.flow<=1&&typeof w.stable==='boolean'&&typeof w.bench==='boolean'&&(w.observed===null||points.includes(w.observed))&&(w.selected===null||COOLING_PARTS.includes(w.selected))&&(w.removed===null||COOLING_PARTS.includes(w.removed)&&w.removed===w.selected&&cold(w))&&(!w.bench||w.removed!==null)&&uniqueSubset(w.replaced,COOLING_PARTS);
};
