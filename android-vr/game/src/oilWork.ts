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
type DualSwitchSpec=typeof data.architectures["mono-jetronic"]["oilPressureSpec"];
type SingleSwitchSpec=typeof data.architectures["vaz-2111-mpi"]["oilPressureSpec"];
type SwitchSpec=DualSwitchSpec|SingleSwitchSpec;
type GaugeSpec=typeof data.architectures["ke-jetronic"]["oilPressureSpec"];
type PressureSwitch=keyof DualSwitchSpec["switches"]|keyof SingleSwitchSpec["switches"];
type SwitchContactSpec={normallyClosed:boolean;threshold:number;labelTextUid:string;faultState?:string};
export type PressurePart=PressureSwitch|'B5';
export type PressureSpec=SwitchSpec|GaugeSpec;
export const isSinglePressureSwitch=(spec:PressureSpec):spec is SingleSwitchSpec=>'warningMode' in spec&&spec.warningMode==='single-nc';
export const isPressureGauge=(spec:PressureSpec):spec is GaugeSpec=>'sender' in spec;
export const pressureParts=(spec:PressureSpec):readonly PressurePart[]=>isPressureGauge(spec)?[spec.sender.id as PressurePart]:Object.keys(spec.switches) as PressureSwitch[];
export type PressureWork={selected:PressurePart|null;removed:PressurePart|null;replaced:PressurePart[];bench:boolean;observed:boolean};
export type OilWork={pressure?:PressureWork;level:number;dipOut:boolean;capOpen:boolean;observed:OilZone|null;removed:OilZone|null;replaced:OilZone[];wet:OilZone[];lastLoss:number|null;exhaustOil?:boolean;exhaustObserved?:boolean};
export type OilAction={type:'pressureSelect';part:PressurePart}|{type:'pressureRemove'|'pressureBench'|'pressureReplace'|'pressureRefit'|'pressureObserve'}|{type:'dip'|'cap'|'topUp'|'cycle'|'inspectExhaust'|'remove'|'replace'|'reinstall'}|{type:'inspect';zone:OilZone};
export const oilInitial=(level:number):OilWork=>({level,dipOut:false,capOpen:false,observed:null,removed:null,replaced:[],wet:[],lastLoss:null,exhaustOil:false,exhaustObserved:false});
export const oilOpen=(w:OilWork)=>w.dipOut||w.capOpen||w.removed!==null||!!w.pressure?.removed;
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
 if(w.pressure?.removed)return say('text.sandbox.oil.closed');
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

// Dry training fixture; normalized pressure index, never an OEM bar/rpm value.
export const pressureWork=(w:OilWork):PressureWork=>w.pressure??{selected:null,removed:null,replaced:[],bench:false,observed:false};
export const pressureLabel=(spec:PressureSpec,part:PressurePart)=>text((isPressureGauge(spec)?spec.sender.labelTextUid:(spec.switches as Record<string,SwitchContactSpec>)[part].labelTextUid) as TextUid);
const pressureClosed=(spec:SwitchSpec,w:PressureWork,fault:PressurePart|null,part:PressureSwitch,pressure:number)=>{
 const sw=(spec.switches as Record<string,SwitchContactSpec>)[part];if(!sw)return false;const above=pressure>=sw.threshold;
 return part===fault&&!w.replaced.includes(part)?sw.faultState==='closed':sw.normallyClosed?!above:above;
};
// Piecewise linear virtual sender and inverse cluster response from the same
// source table. Actual model pressure (not OEM operating limits) is independent.
function calibrationValue(spec:GaugeSpec,value:number,from:'bar'|'ohms',to:'bar'|'ohms'){
 const rows=spec.sender.calibration,first=rows[0],last=rows[rows.length-1];
 if(value<=first[from])return first[to];if(value>=last[from])return last[to];
 for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];if(value<=b[from])return a[to]+(b[to]-a[to])*(value-a[from])/(b[from]-a[from]);}
 return last[to];
}
const gaugeMax=(spec:GaugeSpec)=>spec.sender.calibration.at(-1)!.bar;
const senderResistance=(spec:GaugeSpec,p:PressureWork,fault:PressurePart|null,bar:number)=>fault===spec.sender.id&&!p.replaced.includes('B5')?null:calibrationValue(spec,bar,'bar','ohms');
export function pressureResult(w:OilWork,spec:PressureSpec|null,fault:PressurePart|null,running:boolean,regime:'idle'|'raised',powered:boolean){
 if(!spec)return null;
 const work=pressureWork(w),pressure=running&&!oilOpen(w)&&oilLevelSafe(w)?(regime==='raised'?spec.raisedPressure:spec.idlePressure):0;
 if(isPressureGauge(spec)){
  const referenceBar=pressure/100*gaugeMax(spec),ohms=work.removed?null:senderResistance(spec,work,fault,referenceBar);
  const indicatedBar=!powered?0:ohms===null?gaugeMax(spec):calibrationValue(spec,ohms,'ohms','bar');
  return {kind:'gauge' as const,pressure,warning:false,buzzer:false,referenceBar,indicatedBar};
 }
 if(isSinglePressureSwitch(spec)){
  const part=spec.singleSwitch as PressureSwitch,contactClosed=work.removed!==part&&pressureClosed(spec,work,fault,part,pressure);
  return {kind:'switches' as const,pressure,warning:powered&&contactClosed,buzzer:false,contactClosed};
 }
 const low=work.removed!=='F22'&&pressureClosed(spec,work,fault,'F22',pressure),high=work.removed!=='F1'&&pressureClosed(spec,work,fault,'F1',pressure);
 const warning=powered&&(regime==='raised'?!high:low);
 return {kind:'switches' as const,pressure,warning,buzzer:running&&regime==='raised'&&warning};
}
export const pressureReady=(w:OilWork,spec:PressureSpec|null,fault:PressurePart|null)=>!!spec&&oilLevelSafe(w)&&!oilOpen(w)&&(!isSinglePressureSwitch(spec)||pressureResult(w,spec,fault,false,'idle',true)?.warning===true)&&(['idle','raised'] as const).every(regime=>{
 const result=pressureResult(w,spec,fault,true,regime,true);return !!result&&(result.kind==='gauge'?Math.abs(result.indicatedBar-result.referenceBar)<.01:!result.warning);
});
export const pressureBenchOhms=(w:OilWork,spec:PressureSpec,fault:PressurePart|null):number|null=>{
 const p=pressureWork(w);if(!p.removed)return null;
 if(isPressureGauge(spec))return senderResistance(spec,p,fault,p.bench?gaugeMax(spec):0);
 return p.removed!=='B5'&&pressureClosed(spec,p,fault,p.removed,p.bench?spec.raisedPressure:0)?0:null;
};
export function pressureReduce(w:OilWork,a:OilAction,spec:PressureSpec,stopped:boolean,safe:boolean,benchSafe:boolean):{state:OilWork;message:string}|null{
 const p=pressureWork(w),say=(message:string,next=p)=>({state:{...w,pressure:next},message});
 if(a.type==='pressureObserve')return say('Показание контрольного манометра.',{...p,observed:true});
 if(a.type==='pressureSelect'&&pressureParts(spec).includes(a.part)&&!p.removed)return say(pressureLabel(spec,a.part),{...p,selected:a.part});
 if(a.type==='pressureBench'&&p.removed&&benchSafe)return say(p.bench?'Сухой макет без давления.':'Сухой макет под условным давлением.',{...p,bench:!p.bench});
 if(!a.type.startsWith('pressure'))return null;
 if(!stopped||!safe)return say('Останови модель, отключи питание, сними приборы.');
 if(a.type==='pressureRemove'&&p.selected&&!oilOpen(w))return say('Датчик снят. Можно проверить на сухом макете.',{...p,removed:p.selected,bench:false,observed:false});
 if((a.type==='pressureReplace'||a.type==='pressureRefit')&&p.removed)return say('Датчик установлен.',{...p,removed:null,bench:false,replaced:a.type==='pressureReplace'?withMember(p.replaced,p.removed):p.replaced});
 return say('Выбери датчик и собери соседние узлы.');
}
export const validPressure=(w:OilWork,spec:PressureSpec|null)=>{
 if(w.pressure===undefined)return true;
 const p=w.pressure;if(!spec||!p||typeof p!=='object')return false;
 const parts=pressureParts(spec);
 return (p.selected===null||parts.includes(p.selected))&&(p.removed===null||parts.includes(p.removed)&&p.removed===p.selected&&!w.dipOut&&!w.capOpen&&!w.removed)&&uniqueSubset(p.replaced,parts)&&typeof p.bench==='boolean'&&(!p.bench||!!p.removed)&&typeof p.observed==='boolean';
};
