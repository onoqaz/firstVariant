import {withMember,uniqueSubset} from './assemblyKit';
import {sleepFixture,SLEEP_BRANCHES,SLEEP_LABELS,type SleepBranch,type SleepFault} from './sleepModel';
// Fictional serviceable accessory and wake input, not OEM module pinouts.
export const SLEEP_PARTS={comfort:{label:'Реле дополнительного комфорта',replacement:'Исправное реле комфорта'},audio:{label:'Контакт пробуждения аудиомодуля',replacement:'Исправный контакт пробуждения'}} as const;
export type SleepPart=keyof typeof SLEEP_PARTS;
const parts=Object.keys(SLEEP_PARTS) as SleepPart[];
const faultPart:Record<SleepFault,SleepPart>={sleepLeak:'comfort',awakeModule:'audio'};
export type SleepWork={fusesOut:SleepBranch[];disconnected:SleepPart|null;serviced:SleepPart[]};
export type SleepWorkAction={type:'fuse';branch:SleepBranch}|{type:'disconnect';part:SleepPart}|{type:'replace'|'reconnect'};
export const sleepWorkInitial=(fault:SleepFault,repaired=false):SleepWork=>({fusesOut:[],disconnected:null,serviced:repaired?[faultPart[fault]]:[]});
export const sleepWorkResolved=(w:SleepWork,fault:SleepFault)=>!w.disconnected&&w.serviced.includes(faultPart[fault]);
export function sleepWorkReduce(w:SleepWork,a:SleepWorkAction,safe:boolean){
 const reply=(message:string,state=w)=>({state,message});
 if(!safe)return reply('Сними щупы и клещи, отключи питание перед работой.');
 if(a.type==='fuse'){
  if(w.disconnected||!SLEEP_BRANCHES.includes(a.branch))return reply('Сначала собери разъединённый модуль.');
  const removed=w.fusesOut.includes(a.branch);
  return reply(SLEEP_LABELS[a.branch]+(removed?' · предохранитель установлен.':' · предохранитель снят для раздельной проверки.'),{...w,fusesOut:removed?w.fusesOut.filter(x=>x!==a.branch):withMember(w.fusesOut,a.branch)});
 }
 if(a.type==='disconnect'){
  if(w.disconnected||!parts.includes(a.part))return reply('Сначала собери разъединённый узел.');
  return reply(SLEEP_PARTS[a.part].label+': разъединён.',{...w,disconnected:a.part});
 }
 if(!w.disconnected)return reply('Сначала разъедини выбранный контакт.');
 if(a.type==='replace')return reply('Совместимая деталь установлена. Восстанови соединение.',{...w,serviced:withMember(w.serviced,w.disconnected)});
 return reply('Узел собран. Восстанови питание и дождись сна сети.',{...w,disconnected:null});
}
export const validSleepWork=(w:SleepWork)=>!!w&&(w.disconnected===null||parts.includes(w.disconnected))&&uniqueSubset(w.fusesOut,SLEEP_BRANCHES)&&uniqueSubset(w.serviced,parts);
export function sleepFunctional(fault:SleepFault,repaired:boolean,minutes:number,connected:boolean,w?:SleepWork){
 if(!connected||w?.disconnected||w?.fusesOut.length)return false;
 const actual=sleepFixture(fault,repaired,minutes),normal=sleepFixture(fault,true,20);
 return actual.asleep&&actual.total===normal.total&&SLEEP_BRANCHES.every(b=>actual.currents[b]===normal.currents[b]);
}
