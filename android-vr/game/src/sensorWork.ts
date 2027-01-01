import {withMember,uniqueSubset} from './assemblyKit';
import {sensorFixture,SENSOR_MODES,type SensorFault} from './sensorModel';
// Serviceable contacts in a fictional two-channel 5 V adapter, not OEM pinouts.
export const SENSOR_CONTACTS={signalA:{label:'Сигнальный контакт A',replacement:'Новая сигнальная клемма'},reference:{label:'Контакт общей опоры 5 В',replacement:'Новая клемма опоры'}} as const;
export type SensorContact=keyof typeof SENSOR_CONTACTS;
const parts=Object.keys(SENSOR_CONTACTS) as SensorContact[];
const faultPart:Record<SensorFault,SensorContact>={sensorSignal:'signalA',sharedReference:'reference'};
export type SensorWork={disconnected:SensorContact|null;serviced:SensorContact[]};
export type SensorWorkAction={type:'disconnect';part:SensorContact}|{type:'replace'|'reconnect'};
export const sensorWorkInitial=(fault:SensorFault,repaired=false):SensorWork=>({disconnected:null,serviced:repaired?[faultPart[fault]]:[]});
export const sensorWorkResolved=(w:SensorWork,fault:SensorFault)=>!w.disconnected&&w.serviced.includes(faultPart[fault]);
export function sensorWorkReduce(w:SensorWork,a:SensorWorkAction,safe:boolean){
 const reply=(message:string,state=w)=>({state,message});
 if(!safe)return reply('Останови датчики, сними щупы и отключи питание.');
 if(a.type==='disconnect'){
  if(w.disconnected||!parts.includes(a.part))return reply('Сначала соедини разъединённый контакт.');
  return reply(SENSOR_CONTACTS[a.part].label+': разъединён.',{...w,disconnected:a.part});
 }
 if(!w.disconnected)return reply('Сначала разъедини выбранный контакт.');
 if(a.type==='replace')return reply('Совместимая клемма установлена, соединение собрано.',{...w,serviced:withMember(w.serviced,w.disconnected),disconnected:null});
 return reply('Соединение собрано. Включи питание и проверь сигналы A/B.',{...w,disconnected:null});
}
export const validSensorWork=(w:SensorWork)=>!!w&&(w.disconnected===null||parts.includes(w.disconnected))&&uniqueSubset(w.serviced,parts);
export function sensorFunctional(fault:SensorFault,repaired:boolean,active:boolean){
 return active&&SENSOR_MODES.every(mode=>{const f=sensorFixture(fault,repaired,mode),expected=sensorFixture(fault,true,mode);return f.reference.every((v,i)=>v===expected.reference[i])&&f.signalA.every((v,i)=>v===expected.signalA[i])&&f.signalB.every((v,i)=>v===expected.signalB[i]);});
}
