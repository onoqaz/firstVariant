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
