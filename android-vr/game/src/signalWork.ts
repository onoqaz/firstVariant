import {withMember,uniqueSubset} from './assemblyKit';
import {signalSummary,type SignalFault} from './advancedModel';
// Fictional low-voltage signal connector. Mechanical service remains a separate professional report.
export const SIGNAL_CONTACTS={signal:{label:'Сигнальный контакт',replacement:'Исправная сигнальная клемма'},ground:{label:'Контакт сигнальной массы',replacement:'Исправная клемма массы'}} as const;
export type SignalContact=keyof typeof SIGNAL_CONTACTS;
const contacts=Object.keys(SIGNAL_CONTACTS) as SignalContact[];
export type SignalWork={removed:SignalContact|null;serviced:SignalContact[];mechanicalReport:'none'|'completed'|'no-defect'};
export type SignalWorkAction={type:'remove';part:SignalContact}|{type:'replace'|'reinstall'|'dispatch'};
export const signalWorkInitial=(fault:SignalFault,repaired=false):SignalWork=>({removed:null,serviced:repaired&&fault==='signalDropout'?['signal']:[],mechanicalReport:repaired&&fault==='cylinderWeak'?'completed':'none'});
export const signalWorkResolved=(w:SignalWork,fault:SignalFault)=>!w.removed&&(fault==='signalDropout'?w.serviced.includes('signal'):w.mechanicalReport==='completed');
export function signalWorkReduce(w:SignalWork,a:SignalWorkAction,fault:SignalFault,safe:boolean){
 const reply=(message:string,state=w)=>({state,message});
 if(!safe)return reply('Останови двигатель, сними щупы и отключи питание.');
 if(a.type==='dispatch'){
  if(w.removed)return reply('Собери сигнальный узел перед передачей механику.');
  const needsService=signalSummary(fault,false,'mechanical')<signalSummary(fault,true,'mechanical');
  return needsService?reply('Механик завершил профильные работы. Доступен повторный независимый архив.',{...w,mechanicalReport:'completed'}):reply('Механический пост не обнаружил отклонений. Сигнальный контакт не изменён.',{...w,mechanicalReport:'no-defect'});
 }
 if(a.type==='remove'){
  if(w.removed||!contacts.includes(a.part))return reply('Сначала установи снятую деталь.');
  return reply(SIGNAL_CONTACTS[a.part].label+': снят.',{...w,removed:a.part});
 }
 if(!w.removed)return reply('Сначала выбери контакт в колодке.');
 if(a.type==='replace')return reply('Совместимая клемма установлена. Проверь сигнал и вклад цилиндров.',{...w,serviced:withMember(w.serviced,w.removed),removed:null});
 return reply('Прежняя клемма установлена.',{...w,removed:null});
}
export const validSignalWork=(w:SignalWork)=>!!w&&(w.removed===null||contacts.includes(w.removed))&&uniqueSubset(w.serviced,contacts)&&['none','completed','no-defect'].includes(w.mechanicalReport);
export function signalFunctional(fault:SignalFault,repaired:boolean,active:boolean){
 return active&&repaired&&(['scope','motor','mechanical'] as const).every(kind=>signalSummary(fault,repaired,kind)===signalSummary(fault,true,kind));
}
