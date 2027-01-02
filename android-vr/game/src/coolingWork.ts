// Accelerated, unitless thermal balance. No OEM temperatures or live-fluid service procedure.
import data from './data/diagnosticSandbox.json';
import {text,type TextUid} from './data/texts';
import {withMember,uniqueSubset} from './assemblyKit';
import {thermalStep,thermalValve} from './thermalBalance';
export const COOLING=data.cooling;
export type CoolingPart=keyof typeof COOLING.parts;
export const COOLING_PARTS=Object.keys(COOLING.parts) as CoolingPart[];
export type CoolingFault=CoolingPart|null;
export type ElectricCoolingSpec={fan:string;control:string;source:string;serviceSource:string;switchOn:number;switchOff:number;naturalRemoval:number;fanRemoval:number;naturalOutletFraction:number;fanOutletFraction:number;fanConductance:number;coilConductance?:number;drive:string;temperaturePoint:string};
export const coolingParts=(electric?:ElectricCoolingSpec|null)=>COOLING_PARTS.filter(p=>p==='thermostat'||p==='radiator'||!!electric&&(p===(electric.drive==='ecu-relay'?'fanRelay':'fanSwitch')||p===(electric.drive==='clutch'?'fanClutch':'fanMotor')));
export type ThermalPoint='head'|'inlet'|'outlet';
const points:ThermalPoint[]=['head','inlet','outlet'];
export type CoolingWork={heat:number;inlet:number;outlet:number;flow:number;stable:boolean;observed:ThermalPoint|null;selected:CoolingPart|null;removed:CoolingPart|null;replaced:CoolingPart[];bench:boolean;fanLatch?:boolean};
export type CoolingAction={type:'cycle'|'cool'|'remove'|'replace'|'reinstall'|'bench'}|{type:'observe';point:ThermalPoint}|{type:'select';part:CoolingPart};
export const coolingLabel=(p:CoolingPart,spec?:ElectricCoolingSpec|null)=>text(p==='fanSwitch'&&spec?.drive==='clutch'?'text.sandbox.cooling.headSwitch':COOLING.parts[p].labelTextUid as TextUid);
export const coolingInitial=():CoolingWork=>({heat:COOLING.ambient,inlet:COOLING.ambient,outlet:COOLING.ambient,flow:0,stable:false,observed:null,selected:null,removed:null,replaced:[],bench:false});
export const coolingOpen=(w:CoolingWork)=>w.removed!==null;
export const coolingHot=(w:CoolingWork)=>w.heat>=COOLING.limit;
const cold=(w:CoolingWork)=>w.heat===COOLING.ambient;
const damaged=(w:CoolingWork,f:CoolingFault,p:CoolingPart)=>f===p&&!w.replaced.includes(p);
export const coolingBenchMoves=(w:CoolingWork,f:CoolingFault)=>!damaged(w,f,'thermostat');
export const radiatorCapacity=(w:CoolingWork,f:CoolingFault)=>damaged(w,f,'radiator')?COOLING.radiatorRestrictedFlow:1;
export const radiatorBenchText=(capacity:number)=>text('text.sandbox.cooling.radiatorFlow')+Math.round(capacity*100)+text('text.sandbox.cooling.radiatorFlowSuffix');
const opening=(heat:number)=>thermalValve(heat,COOLING.openingStart,COOLING.openingFull);
// The sensor location and hysteresis come from the vehicle architecture.
const fanDemand=(w:CoolingWork,p:ElectricCoolingSpec)=>{const heat=p.temperaturePoint==='head'?w.heat:w.outlet;return heat>=p.switchOn||!!w.fanLatch&&heat>p.switchOff;};
export function coolingFanResult(w:CoolingWork,f:CoolingFault,p:ElectricCoolingSpec|null,powered:boolean,engineRunning=false){
 const requested=!!p&&fanDemand(w,p),relay=p?.drive==='ecu-relay',coilEnergized=relay&&requested&&powered&&!coolingOpen(w),closed=requested&&!damaged(w,f,relay?'fanRelay':'fanSwitch')&&!coolingOpen(w);
 // A mechanical clutch can receive coil current without transferring torque.
 const clutch=p?.drive==='clutch',energized=closed&&powered&&(clutch||!damaged(w,f,'fanMotor'));
 const running=energized&&(!clutch||engineRunning&&!damaged(w,f,'fanClutch'));
 return {requested,closed,energized,running,coilEnergized,shaft:!!clutch&&engineRunning};
}
export const coolingFanSwitchOhms=(w:CoolingWork,f:CoolingFault)=>w.removed==='fanSwitch'&&w.bench&&!damaged(w,f,'fanSwitch')?0:null;
export const coolingFanRelayOhms=(w:CoolingWork,f:CoolingFault)=>w.removed==='fanRelay'&&w.bench&&!damaged(w,f,'fanRelay')?0:null;
export const coolingReady=(w:CoolingWork)=>!coolingOpen(w)&&!coolingHot(w)&&w.stable&&w.flow>0;
export const coolingReading=(w:CoolingWork,p:ThermalPoint)=>p==='head'?w.heat:w[p];
export const coolingObservationText=(w:CoolingWork,p:ThermalPoint)=>text(('text.sandbox.cooling.'+p) as TextUid)+': '+coolingReading(w,p)+' дел.';
export function coolingReduce(w:CoolingWork,a:CoolingAction,f:CoolingFault,stopped:boolean,safe:boolean,running:boolean,electric:ElectricCoolingSpec|null=null,powered=running):{state:CoolingWork;message:string;stop?:boolean}{
 const say=(key:TextUid,state=w,stop=false)=>({state,message:text(key),stop});
 if(a.type==='observe'&&points.includes(a.point))return {...say('text.sandbox.cooling.observe',{...w,observed:a.point}),message:coolingObservationText(w,a.point)};
 if(a.type==='cycle'){
  if(!running||coolingOpen(w))return say('text.sandbox.cooling.cycleNeed');
  if(coolingHot(w))return say('text.sandbox.cooling.hot',w,true);
  const valve=damaged(w,f,'thermostat')?0:opening(w.heat);
  const flow=valve*radiatorCapacity(w,f);
  const fan=coolingFanResult(w,f,electric,powered,running);
  const balance=electric?{...COOLING,radiatorRemoval:fan.running?electric.fanRemoval:electric.naturalRemoval,radiatorOutletFraction:fan.running?electric.fanOutletFraction:electric.naturalOutletFraction}:COOLING;
  const next:CoolingWork={...w,...thermalStep(w.heat,flow,COOLING.heatInput,balance),observed:null,bench:false};
  if(electric)next.fanLatch=fanDemand(next,electric);
  return say(coolingHot(next)?'text.sandbox.cooling.hot':next.stable?'text.sandbox.cooling.stable':'text.sandbox.cooling.cycle',next,coolingHot(next));
 }
 if(a.type==='cool'){
  if(!stopped)return say('text.sandbox.cooling.coolNeed');
  const cool=(v:number)=>Math.max(COOLING.ambient,v-COOLING.coolStep);
  const next:CoolingWork={...w,heat:cool(w.heat),inlet:cool(w.inlet),outlet:cool(w.outlet),flow:0,stable:false,observed:null};
  if(electric)next.fanLatch=fanDemand(next,electric);
  return say(cold(next)?'text.sandbox.cooling.cold':'text.sandbox.cooling.cool',next);
 }
 if(a.type==='select'&&coolingParts(electric).includes(a.part)&&!coolingOpen(w))return {state:{...w,selected:a.part,bench:false},message:coolingLabel(a.part,electric)};
 if(!safe||!cold(w))return say('text.sandbox.cooling.safe');
 if(a.type==='remove'&&w.selected&&!coolingOpen(w))return say('text.sandbox.cooling.removed',{...w,removed:w.selected,bench:false,stable:false});
 if(a.type==='bench'){
  if(w.removed==='fanRelay'&&electric?.drive==='ecu-relay')return say(w.bench?'text.sandbox.cooling.fanRelayOff':'text.sandbox.cooling.fanRelayOn',{...w,bench:!w.bench});
  if(w.removed==='fanSwitch'&&electric)return say(w.bench?'text.sandbox.cooling.fanBenchCold':'text.sandbox.cooling.fanBenchHot',{...w,bench:!w.bench});
  if(w.removed==='radiator')return {state:{...w,bench:true},message:radiatorBenchText(radiatorCapacity(w,f))};
  return w.removed==='thermostat'?say(coolingBenchMoves(w,f)?'text.sandbox.cooling.benchMoves':'text.sandbox.cooling.benchStuck',{...w,bench:true}):say('text.sandbox.cooling.benchNeed');
 }
 if(w.removed&&(a.type==='replace'||a.type==='reinstall'))return say(a.type==='replace'?'text.sandbox.cooling.replaced':'text.sandbox.cooling.reinstalled',{...w,removed:null,replaced:a.type==='replace'?withMember(w.replaced,w.removed):w.replaced,bench:false,stable:false});
 return say('text.sandbox.cooling.choose');
}
export const validCooling=(raw:unknown,electric:ElectricCoolingSpec|null=null):raw is CoolingWork=>{
 if(!raw||typeof raw!=='object')return false;const w=raw as CoolingWork,parts=coolingParts(electric);
 return [w.heat,w.inlet,w.outlet].every(v=>Number.isFinite(v)&&v>=COOLING.ambient&&v<=COOLING.limit)&&Number.isFinite(w.flow)&&w.flow>=0&&w.flow<=1&&typeof w.stable==='boolean'&&typeof w.bench==='boolean'&&(w.observed===null||points.includes(w.observed))&&(w.selected===null||parts.includes(w.selected))&&(w.removed===null||parts.includes(w.removed)&&w.removed===w.selected&&cold(w))&&(!w.bench||w.removed!==null)&&uniqueSubset(w.replaced,parts)&&(w.fanLatch===undefined||!!electric&&typeof w.fanLatch==='boolean');
};
