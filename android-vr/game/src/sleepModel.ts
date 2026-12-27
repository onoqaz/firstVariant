// Fictional sleep/current model based on M02 lab 10, M05 parasitic draw and M25.
// Fuse resistances/currents are teaching fixtures, not manufacturer conversion tables.
export type SleepFault='sleepLeak'|'awakeModule';
export type SleepBranch='body'|'audio'|'comfort';
export const SLEEP_BRANCHES:SleepBranch[]=['body','audio','comfort'];
export const SLEEP_LABELS:Record<SleepBranch,string>={body:'F-B · кузов',audio:'F-A · аудио',comfort:'F-C · комфорт'};
export const FUSE_R:Record<SleepBranch,number>={body:.010,audio:.015,comfort:.008};
export interface SleepRecord{kind:'clamp'|'status'|'fuse';branch?:SleepBranch;value:number;minutes:number;afterRepair:boolean}
export function sleepFixture(fault:SleepFault,repaired:boolean,minutes:number){
 let currents:Record<SleepBranch,number>={body:150,audio:160,comfort:110};let asleep=false;
 if(minutes>=20){
  asleep=repaired||fault==='sleepLeak';
  currents={body:10,audio:5,comfort:10};
  if(!repaired&&fault==='sleepLeak')currents.comfort+=125;
  if(!repaired&&fault==='awakeModule')currents.audio+=235;
 }
 return {asleep,currents,total:Object.values(currents).reduce((a,b)=>a+b,0)};
}
export function sleepValue(fault:SleepFault,repaired:boolean,minutes:number,kind:SleepRecord['kind'],branch?:SleepBranch):number{
 const f=sleepFixture(fault,repaired,minutes);
 if(kind==='clamp')return f.total;
 if(kind==='status')return f.asleep?1:0;
 return branch?Math.round(f.currents[branch]*FUSE_R[branch]*1000)/1000:0;
}
export function sleepProof(records:SleepRecord[],fault:SleepFault):boolean{
 const before=records.filter(x=>!x.afterRepair),waited=before.filter(x=>x.minutes>=20);
 return before.some(x=>x.kind==='clamp'&&x.minutes<20&&x.value===420)&&waited.some(x=>x.kind==='clamp'&&x.value===sleepValue(fault,false,20,'clamp'))&&waited.some(x=>x.kind==='status'&&x.value===sleepValue(fault,false,20,'status'))&&SLEEP_BRANCHES.every(branch=>waited.some(x=>x.kind==='fuse'&&x.branch===branch&&x.value===sleepValue(fault,false,20,'fuse',branch)));
}
export function sleepRetest(records:SleepRecord[]):boolean{
 const after=records.filter(x=>x.afterRepair&&x.minutes>=20);
 return after.some(x=>x.kind==='clamp'&&x.value===25)&&after.some(x=>x.kind==='status'&&x.value===1)&&SLEEP_BRANCHES.every(branch=>after.some(x=>x.kind==='fuse'&&x.branch===branch&&x.value===sleepValue('sleepLeak',true,20,'fuse',branch)));
}
