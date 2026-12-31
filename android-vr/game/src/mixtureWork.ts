import {withMember,uniqueSubset} from './assemblyKit';
import {trimFixture,TRIM_MODES,type TrimFault} from './engineEvidenceModel';
import {mixtureSmoke,SMOKE_ZONES} from './advancedModel';
// Virtual serviceable intake seal and low-voltage supply contact. No real fuel-system opening.
export const MIXTURE_PARTS={intake:{label:'Уплотнение впускного стыка',replacement:'Новое уплотнение'},feed:{label:'Контакт питания нагрузки подачи',replacement:'Исправная клемма питания'}} as const;
export type MixturePart=keyof typeof MIXTURE_PARTS;
const parts=Object.keys(MIXTURE_PARTS) as MixturePart[];
const faultPart:Record<TrimFault,MixturePart>={intakeLeak:'intake',fuelSupply:'feed'};
export type MixtureWork={removed:MixturePart|null;serviced:MixturePart[]};
export type MixtureWorkAction={type:'remove';part:MixturePart}|{type:'replace'|'reinstall'};
export const mixtureWorkInitial=(fault:TrimFault,repaired=false):MixtureWork=>({removed:null,serviced:repaired?[faultPart[fault]]:[]});
export const mixtureWorkResolved=(w:MixtureWork,fault:TrimFault)=>!w.removed&&w.serviced.includes(faultPart[fault]);
export function mixtureWorkReduce(w:MixtureWork,a:MixtureWorkAction,safe:boolean){
 const reply=(message:string,state=w)=>({state,message});
 if(!safe)return reply('Останови двигатель, сними щупы и отключи питание модели.');
 if(a.type==='remove'){
  if(w.removed||!parts.includes(a.part))return reply('Сначала установи снятую деталь.');
  return reply(MIXTURE_PARTS[a.part].label+': снято.',{...w,removed:a.part});
 }
 if(!w.removed)return reply('Сначала выбери деталь на узле.');
 if(a.type==='replace')return reply('Совместимая деталь установлена. Проверь двигатель и независимые ветви.',{...w,serviced:withMember(w.serviced,w.removed),removed:null});
 return reply('Прежняя деталь установлена. Проверь работу двигателя.',{...w,removed:null});
}
export const validMixtureWork=(w:MixtureWork)=>!!w&&(w.removed===null||parts.includes(w.removed))&&uniqueSubset(w.serviced,parts);
export function mixtureFunctional(fault:TrimFault,repaired:boolean,active:boolean){
 return active&&repaired&&SMOKE_ZONES.every(z=>mixtureSmoke(fault,repaired,z)===0)&&TRIM_MODES.every(mode=>{const f=trimFixture(fault,repaired,mode);return f.closed&&f.actual===f.request&&f.supply===f.feed;});
}
