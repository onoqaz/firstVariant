import type {GameState,Fault} from './model';
import {scopeSamples,scopeSamplesPath} from './scopeDisplay';
export type CkpPoint='sensor'|'ecu'|'reference';
export type CkpPart='sensor'|'harness'|'distributor';
export type CkpWork={held:boolean;A:CkpPoint|null;B:CkpPoint|null;lead:'A'|'B';removed:CkpPart|null;serviced:CkpPart[]};
export type CkpAction={type:'take'|'return'|'clear'|'replace'|'reinstall'}|{type:'select';lead:'A'|'B'}|{type:'connect';point:CkpPoint}|{type:'remove';part:CkpPart};
type CkpProfile={label:string;dialog:string;position:[number,number,number];source:string;points:readonly CkpPoint[];parts:readonly CkpPart[];failedPart:CkpPart;pointLabels:Record<CkpPoint,string>;partLabels:Record<CkpPart,string>;replacement:Record<CkpPart,string>};
export const CKP:CkpProfile={label:'ДПКВ · датчик и жгут',dialog:'Датчик положения коленвала',position:[.31,1.42,1.40],source:'https://www.niva-faq.msk.ru/tehnika/obsch/infoVAZ/sys_vpr.pdf#page=15',points:['sensor','ecu'],parts:['sensor','harness'],failedPart:'harness',pointLabels:{sensor:'Разъём ДПКВ',ecu:'Вход ЭБУ',reference:'Опора'},partLabels:{sensor:'Датчик ДПКВ',harness:'Сигнальный жгут',distributor:'Распределитель'},replacement:{sensor:'датчик',harness:'жгут',distributor:'распределитель'}};
export const NISSAN_CKP:CkpProfile={label:'Синхронизация и CKP (OBD)',dialog:'Сигналы вращения Nissan',position:[-.38,1.40,1.34],source:'https://charm.li/Nissan-Datsun/1997/Sentra%20XE%20L4-1597cc%201.6L%20DOHC%20MFI%20%28GA16DE%29/Repair%20and%20Diagnosis/Powertrain%20Management/Ignition%20System/Crankshaft%20Position%20Sensor/Description%20and%20Operation/',points:['reference','sensor','ecu'],parts:['sensor','harness','distributor'],failedPart:'sensor',pointLabels:{sensor:'CKP (OBD) · датчик',ecu:'CKP (OBD) · вход ЭБУ',reference:'REF · распределитель'},partLabels:{sensor:'CKP (OBD)',harness:'Жгут CKP',distributor:'Распределитель'},replacement:{sensor:'датчик CKP (OBD)',harness:'жгут',distributor:'распределитель'}};
// Reuse the two-channel acquisition and assembly protocol for another
// pulse-path fixture. Legacy ckpWork is the serialized compatibility key.
export const EGS_SCOPE:CkpProfile={label:'АКПП · разъём и сигналы EGS',dialog:'АКПП 722.6 · контроль сигналов',position:[.97,1.22,-.48],source:'https://mercedes-bulgaria.com/Download/repairs/Diagnostic/Chassis%20and%20Drivetrain/Electronic%20Automatic%20Transmission%20Control-ETC/Models%20129%2C%20140%2C%20163%2C%20170%2C%20202%2C%20208%2C%20210%2C%20722.6.pdf#page=45',points:['sensor','ecu','reference'],parts:['sensor','harness'],failedPart:'harness',pointLabels:{sensor:'N2 · у платы',ecu:'N2 · вход EGS',reference:'N3 · вход EGS'},partLabels:{sensor:'Плата АКПП',harness:'Контакт разъёма',distributor:'Распределитель'},replacement:{sensor:'комплект платы',harness:'контакт',distributor:'распределитель'}};
export const isEgsSignalCase=(fault:Fault|undefined)=>fault==='egsN2ConnectorOpen';
export const isNissanCkp=(fault:Fault|undefined)=>fault==='nissanObdCkpOpen';
export const isCkpCase=(fault:Fault|undefined)=>fault==='ckpHarnessOpen'||isNissanCkp(fault)||isEgsSignalCase(fault);
export const ckpProfile=(fault:Fault|undefined)=>isEgsSignalCase(fault)?EGS_SCOPE:isNissanCkp(fault)?NISSAN_CKP:CKP;
export const ckpInitial=():CkpWork=>({held:false,A:null,B:null,lead:'A',removed:null,serviced:[]});
export const ckpResolved=(w:CkpWork,fault?:Fault)=>!w.removed&&w.serviced.includes(ckpProfile(fault).failedPart);
// Synthetic normalized traces, not OEM amplitude, speed, tooth count (Nissan OBD), or pinout.
export function ckpSample(w:CkpWork,point:CkpPoint,t:number,active:boolean,fault?:Fault){
 if(!active||w.removed)return 0;
 if(isEgsSignalCase(fault)){
  // Independent normalized Hall traces from a designated dry archive.
  // No real RPM ratio, amplitude, pinout or vehicle motion is implied.
  if(point==='ecu'&&!ckpResolved(w,fault))return 0;
  const period=point==='reference'?30:24;return ((t%period)+period)%period<period*.45?.82:0;
 }
 if(isNissanCkp(fault)){
  // The optical reference is the primary timing path. The separate inductive
  // diagnostic sensor observes speed fluctuations at the transmission.
  if(point==='reference')return ((t%60)+60)%60<10?.82:0;
  if(!ckpResolved(w,fault))return 0;
  return Math.sin(t/20*2*Math.PI)*.82;
 }
 if(point==='reference'||point==='ecu'&&!ckpResolved(w,fault))return 0;
 const phase=((t%240)+240)%240/4,slot=Math.floor(phase);
 return slot>=58?0:Math.sin((phase-slot)*2*Math.PI)*.82;
}
export function ckpTrace(w:CkpWork,point:CkpPoint,full:boolean,active:boolean,fault?:Fault){
 return scopeSamplesPath(scopeSamples(t=>1+ckpSample(w,point,t,active,fault),full?24:4),1/3);
}
export function ckpSignalPresent(w:CkpWork,point:CkpPoint,active:boolean,fault?:Fault){
 // Public channel activity is measured over a common synthetic window.
 let lo=Infinity,hi=-Infinity;for(let t=0;t<240;t++){const v=ckpSample(w,point,t,active,fault);lo=Math.min(lo,v);hi=Math.max(hi,v);}
 return hi-lo>.4;
}
// Primary synchronization is derived from the waveforms, never from a diagnostic fault name.
export function ckpSync(w:CkpWork,active:boolean,fault?:Fault){
 if(!active)return false;
 if(isEgsSignalCase(fault))return ckpSignalPresent(w,'reference',true,fault);
 if(isNissanCkp(fault)){
  let pulses=0;for(let p=0;p<4;p++)if(ckpSample(w,'reference',p*60+2,true,fault)>.4&&ckpSample(w,'reference',p*60+20,true,fault)===0)pulses++;
  return pulses===4;
 }
 let teeth=0;for(let slot=0;slot<60;slot++)if(ckpSample(w,'ecu',slot*4+1,true,fault)>.4&&ckpSample(w,'ecu',slot*4+3,true,fault)<-.4)teeth++;
 return teeth===58&&ckpSample(w,'ecu',233,true,fault)===0&&ckpSample(w,'ecu',237,true,fault)===0;
}
export function ckpStatus(s:Pick<GameState,'ckpWork'|'lights'|'isolated'|'variant'>):'stopped'|'cranking'|'running'{
 if(!s.ckpWork||s.isolated||!s.lights||s.ckpWork.removed)return 'stopped';
 return ckpSync(s.ckpWork,true,s.variant)?'running':'cranking';
}
export function ckpMonitor(s:Pick<GameState,'ckpWork'|'lights'|'isolated'|'variant'>):'off'|'fault'|'ok'{
 if(!s.ckpWork||!(isNissanCkp(s.variant)||isEgsSignalCase(s.variant))||ckpStatus(s)!=='running')return 'off';
 if(isEgsSignalCase(s.variant)){const w=s.ckpWork;return ckpSignalPresent(w,'sensor',true,s.variant)&&ckpSignalPresent(w,'ecu',true,s.variant)&&ckpSignalPresent(w,'reference',true,s.variant)&&Array.from({length:240},(_,t)=>ckpSample(w,'sensor',t,true,s.variant)===ckpSample(w,'ecu',t,true,s.variant)).every(Boolean)?'ok':'fault';}
 return ckpSignalPresent(s.ckpWork,'ecu',true,s.variant)?'ok':'fault';
}
export const ckpStatusText={stopped:'Двигатель остановлен',cranking:'Стартер крутит, двигатель не запустился',running:'Двигатель работает'};
export const ckpMonitorText={off:'Монитор не активен',fault:'Check Engine · горит',ok:'Check Engine · погашен'};
export const ckpHasMonitor=(fault:Fault|undefined)=>isNissanCkp(fault)||isEgsSignalCase(fault);
export const ckpPublicStatus=(s:Pick<GameState,'ckpWork'|'lights'|'isolated'|'variant'>)=>isEgsSignalCase(s.variant)?(ckpStatus(s)==='stopped'?'Архив остановлен':'Архив активен'):ckpStatusText[ckpStatus(s)];
export const ckpPublicMonitor=(s:Pick<GameState,'ckpWork'|'lights'|'isolated'|'variant'>)=>isEgsSignalCase(s.variant)?({off:'EGS · ожидание',fault:'EGS · переключение ограничено',ok:'EGS · переключение разрешено'} as const)[ckpMonitor(s)]:ckpMonitorText[ckpMonitor(s)];
export const ckpReady=(s:GameState)=>!!s.ckpWork&&ckpStatus(s)==='running'&&!s.ckpWork.A&&!s.ckpWork.B&&ckpResolved(s.ckpWork,s.variant)&&(!ckpHasMonitor(s.variant)||ckpMonitor(s)==='ok');
export function ckpReduce(w:CkpWork,a:CkpAction,active:boolean,isolated:boolean,fault?:Fault){
 const reply=(message:string,state=w)=>({message,state}),profile=ckpProfile(fault);
 if(a.type==='take')return reply('Осциллограф взят.',{...w,held:true});
 if(a.type==='return')return reply('Осциллограф убран, адаптеры сняты.',{...w,held:false,A:null,B:null});
 if(a.type==='clear')return reply('Адаптеры сняты.',{...w,A:null,B:null});
 if(a.type==='select')return w.held?reply('Выбран канал '+a.lead,{...w,lead:a.lead}):reply('Возьми осциллограф в сумке.');
 if(a.type==='connect'){
  if(!w.held||w.removed||isolated||!profile.points.includes(a.point))return reply('Возьми осциллограф, собери узел и восстанови питание.');
  const other=w.lead==='A'?'B':'A';if(w[other]===a.point)return reply('Выбери другую точку.');
  return reply('Измерительный канал подключён.',{...w,[w.lead]:a.point,lead:other as 'A'|'B'});
 }
 if(active||!isolated||w.A||w.B)return reply(isEgsSignalCase(fault)?'Останови архив, сними адаптеры и отключи питание.':'Останови мотор, сними адаптеры и отключи питание.');
 if(a.type==='remove')return w.removed?reply('Сначала установи снятую деталь.'):!profile.parts.includes(a.part)?reply('Деталь не относится к этому узлу.'):reply('Деталь снята.',{...w,removed:a.part});
 if(!w.removed)return reply('Сначала выбери деталь.');
 return reply(a.type==='replace'?'Совместимая деталь установлена.':'Прежняя деталь установлена.',{...w,removed:null,serviced:a.type==='replace'?[...new Set([...w.serviced,w.removed])]:w.serviced});
}
export function validCkpWork(w:unknown,fault?:Fault):w is CkpWork{
 if(!w||typeof w!=='object')return false;const x=w as CkpWork,profile=ckpProfile(fault);
 return typeof x.held==='boolean'&&[x.A,x.B].every(p=>p===null||profile.points.includes(p))&&(!x.A||x.A!==x.B)&&(x.held||!x.A&&!x.B)&&['A','B'].includes(x.lead)&&(x.removed===null||profile.parts.includes(x.removed))&&Array.isArray(x.serviced)&&x.serviced.every(p=>profile.parts.includes(p))&&new Set(x.serviced).size===x.serviced.length;
}
