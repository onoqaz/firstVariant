import {mechanicalArchive} from './mechanicalEvidence';
import {acquireScope} from './scopeDisplay';
import {compareSignalFrame} from './signalCapture';
// Deterministic fictional bench fixtures. No real ECU files, control channels, or calibration values.
export type LabId='scope'|'motor'|'smoke'|'scanner'|'tuning';
export const LAB_IDS:LabId[]=['scope','motor','smoke','scanner','tuning'];
export const LAB_NAMES:Record<LabId,string>={scope:'Осциллограф',motor:'Мотортестер',smoke:'Дымогенератор',scanner:'Сканер',tuning:'Чип-тюнинг'};
export type ScopeCase=0|1|2;
export type ScopeChannel='A'|'B';
export function scopeLevel(c:ScopeCase,timeMs:number,ch:ScopeChannel):number{
 const shift=ch==='B'?(c===2?3:1):0;
 const t=timeMs-shift;
 const pulse=((t%10)+10)%10<4;
 const period=Math.floor(t/10);
 if(c===1&&ch==='A'&&((period%3)+3)%3===1)return 0;
 return pulse?5:0;
}
export const scopeExpected:Record<ScopeCase,string>={0:'normal',1:'dropout',2:'shift'};
export function scopeEvidence(c:ScopeCase,timeDiv:number,voltDiv:number,channel:'A'|'AB',observed:boolean,answer:string):boolean{
 return observed&&timeDiv>=2&&timeDiv<=5&&voltDiv>=1&&voltDiv<=2&&(c!==2||channel==='AB')&&answer===scopeExpected[c];
}
export const motorSamples=(c:0|1)=>c===0?[100,98,101,99]:[99,98,61,100];
export type SmokeZone='впускной стык'|'вакуумная ветвь'|'корпус фильтра';
export const SMOKE_ZONES:SmokeZone[]=['впускной стык','вакуумная ветвь','корпус фильтра'];
export const smokeLeak=(c:0|1):SmokeZone=>c===0?'впускной стык':'вакуумная ветвь';
export function smokeEvidence(c:0|1,seen:SmokeZone[],powered:boolean,guess:SmokeZone):boolean{
 return !powered&&seen.length===SMOKE_ZONES.length&&seen.includes(smokeLeak(c))&&guess===smokeLeak(c);
}
export type ScanRegime='idle'|'raised';
export function scannerFixture(mode:ScanRegime){
 return mode==='idle'?{rpm:800,correction:18,target:1,measured:.93}:{rpm:2400,correction:5,target:1,measured:.99};
}
export type MapIndex=readonly [number,number,number];
export type TuneRegime=0|1|2;
export const STOCK_MAP:MapIndex=[100,100,100];
export const TUNE_MODES=['Низкая нагрузка','Средняя нагрузка','Высокая нагрузка'] as const;
export interface TuneResult {response:number;thermalReserve:number;stability:number;economy:number;safe:boolean}
export function tuneBench(map:MapIndex,mode:TuneRegime,healthy:boolean):TuneResult{
 const n=map[mode];const d=n-100;
 const valid=Number.isFinite(n)&&n>=85&&n<=115&&healthy;
 const response=n;
 const thermalReserve=Math.max(0,100-Math.max(0,d)*4-mode*5-(healthy?0:45));
 const stability=Math.max(0,100-Math.max(0,d)*3-mode*4-(healthy?0:45));
 const economy=Math.max(0,100-Math.round(Math.abs(d)*1.2+mode*2));
 return {response,thermalReserve,stability,economy,safe:valid&&thermalReserve>=60&&stability>=65};
}
export function tuneCanSave(baseline:boolean,healthy:boolean,map:MapIndex,results:Partial<Record<TuneRegime,TuneResult>>):boolean{
 return baseline&&healthy&&([0,1,2] as const).every(i=>results[i]?.safe&&tuneBench(map,i,healthy).safe&&results[i]?.response===map[i]);
}

// Two fictional engine/mixture order variants. Indices are synthetic, not real pressure or fuel values.
export type MixtureFault='intakeLeak'|'fuelSupply';
export type MixtureRegime='idle'|'load';
export type MixtureRecord={kind:'scan'|'smoke'|'fuel';target:string;value:number;afterRepair:boolean};
export function mixtureScan(fault:MixtureFault,repaired:boolean,regime:MixtureRegime):number{
 if(repaired)return regime==='idle'?2:3;
 return fault==='intakeLeak'?(regime==='idle'?18:5):(regime==='idle'?5:18);
}
export function mixtureSmoke(fault:MixtureFault,repaired:boolean,zone:SmokeZone):number{
 return !repaired&&fault==='intakeLeak'&&zone==='впускной стык'?1:0;
}
export function mixtureFuel(fault:MixtureFault,repaired:boolean):number{return !repaired&&fault==='fuelSupply'?64:100;}
export function mixtureProof(records:MixtureRecord[],fault:MixtureFault):boolean{
 const before=records.filter(r=>!r.afterRepair);
 const scans=before.some(r=>r.kind==='scan'&&r.target==='idle'&&r.value===mixtureScan(fault,false,'idle'))&&before.some(r=>r.kind==='scan'&&r.target==='load'&&r.value===mixtureScan(fault,false,'load'));
 const allSmoke=SMOKE_ZONES.every(z=>before.some(r=>r.kind==='smoke'&&r.target===z&&r.value===mixtureSmoke(fault,false,z)));
 return scans&&allSmoke&&before.some(r=>r.kind==='fuel'&&r.value===mixtureFuel(fault,false));
}
export function mixtureRetest(records:MixtureRecord[]):boolean{
 const after=records.filter(r=>r.afterRepair);
 return after.some(r=>r.kind==='scan'&&r.target==='idle'&&r.value<=3)&&after.some(r=>r.kind==='scan'&&r.target==='load'&&r.value<=3)&&after.some(r=>r.kind==='fuel'&&r.value===100)&&SMOKE_ZONES.every(z=>after.some(r=>r.kind==='smoke'&&r.target===z&&r.value===0));
}

// Diagnostic order fixtures: source A / received B, relative engine contribution, independent comparison.
// These are fictional training signals and normalised indices, not an automotive specification.
export type SignalFault='signalDropout'|'cylinderWeak';
export type SignalRecord={kind:'scope'|'motor'|'mechanical';value:number;afterRepair:boolean;capture?:import('./signalCapture').SignalCaptureRecord;mechanical?:import('./mechanicalEvidence').MechanicalRecord};
export function signalTrace(fault:SignalFault,repaired:boolean,t:number,ch:ScopeChannel):number{
 if(ch==='A')return scopeLevel(0,t,'A');
 return !repaired&&fault==='signalDropout'?scopeLevel(1,t,'A'):scopeLevel(0,t,'A');
}
export function signalMotor(fault:SignalFault,repaired:boolean):number[]{return !repaired&&fault==='cylinderWeak'?[99,98,61,100]:[100,98,101,99];}
export function signalMechanical(fault:SignalFault,repaired:boolean):number{return Math.min(...mechanicalArchive(fault,repaired,'matched').map(trace=>Math.max(...trace.samples)));}
export function signalSummary(fault:SignalFault,repaired:boolean,kind:SignalRecord['kind']):number{
 if(kind==='scope'){
  // Expected diagnostic evidence comes from the same simulated waveform
  // and comparison, not an independent fault-name shortcut.
  const wiring={A:'scopeSource',B:'scopeReceived',ref:'scopeGround',selected:'A'} as const;
  const frame=acquireScope(wiring,{timeDiv:2,voltDiv:1,channels:true,trigger:false},true,'scopeGround',(node,t)=>node==='scopeGround'?0:signalTrace(fault,repaired,t,node==='scopeSource'?'A':'B'));
  const measured=compareSignalFrame(frame,wiring,true);
  if(measured.value===null)throw Error('Invalid reference capture for signal fixture');
  return measured.value;
 }
 return kind==='motor'?Math.min(...signalMotor(fault,repaired)):signalMechanical(fault,repaired);
}
export function signalProof(records:SignalRecord[],fault:SignalFault):boolean{return (['scope','motor','mechanical'] as const).every(kind=>records.some(r=>!r.afterRepair&&r.kind===kind&&r.value===signalSummary(fault,false,kind)));}
export function signalRetest(records:SignalRecord[]):boolean{return (['scope','motor','mechanical'] as const).every(kind=>records.some(r=>r.afterRepair&&r.kind===kind&&r.value===signalSummary('signalDropout',true,kind)));}
