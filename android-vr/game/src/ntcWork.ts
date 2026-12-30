import {withMember,uniqueSubset} from './assemblyKit';
import {ntcFixture,TEMPS,type NtcFault} from './ntcModel';
// Fictional service adapter: cold/isolated replaceable sensor and return terminal.
// No coolant-draining procedure, OEM cavity map or universal values.
export const NTC_PARTS={sensor:{label:'Датчик ECT',replacement:'Датчик по паспорту'},return:{label:'Контакт сигнальной массы ECT',replacement:'Исправная клемма сигнальной массы'}} as const;
export type NtcPart=keyof typeof NTC_PARTS;
const parts=Object.keys(NTC_PARTS) as NtcPart[];
const faultPart:Record<NtcFault,NtcPart>={ntcBias:'sensor',ntcReturn:'return'};
export type NtcWork={removed:NtcPart|null;serviced:NtcPart[]};
export type NtcWorkAction={type:'remove';part:NtcPart}|{type:'replace'|'reinstall'};
export const ntcWorkInitial=(fault:NtcFault,repaired=false):NtcWork=>({removed:null,serviced:repaired?[faultPart[fault]]:[]});
export const ntcWorkResolved=(w:NtcWork,fault:NtcFault)=>!w.removed&&w.serviced.includes(faultPart[fault]);
export function ntcWorkReduce(w:NtcWork,a:NtcWorkAction,safe:boolean){
 const reply=(message:string,state=w)=>({state,message});
 if(!safe)return reply('Выключи цепь ECT, сними щупы, отключи питание и разъедини X3. Для снятия детали выбери холодную точку.');
 if(a.type==='remove'){
  if(w.removed||!parts.includes(a.part))return reply('Сначала установи снятую деталь.');
  return reply(NTC_PARTS[a.part].label+': снято.',{...w,removed:a.part});
 }
 if(!w.removed)return reply('Сначала выбери деталь на узле.');
 if(a.type==='replace')return reply('Совместимая деталь установлена. Соедини X3 и проверь показания ECT.',{...w,serviced:withMember(w.serviced,w.removed),removed:null});
 return reply('Прежняя деталь установлена. Соедини X3 и проверь показания ECT.',{...w,removed:null});
}
export const validNtcWork=(w:NtcWork)=>!!w&&(w.removed===null||parts.includes(w.removed))&&uniqueSubset(w.serviced,parts);
export function ntcFunctional(fault:NtcFault,repaired:boolean,active:boolean):boolean{
 return active&&TEMPS.every(t=>{const f=ntcFixture(fault,repaired,t);return f.scan===f.thermometer&&f.return===0;});
}
