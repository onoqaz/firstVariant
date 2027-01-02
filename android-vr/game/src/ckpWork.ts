import type {GameState,Fault} from './model';
import {scopeSamples,scopeSamplesPath} from './scopeDisplay';
export type CkpPoint='sensor'|'ecu'|'reference';
export type CkpPart='sensor'|'harness'|'distributor';
export type CkpWork={held:boolean;A:CkpPoint|null;B:CkpPoint|null;lead:'A'|'B';removed:CkpPart|null;serviced:CkpPart[]};
export type CkpAction={type:'take'|'return'|'clear'|'replace'|'reinstall'}|{type:'select';lead:'A'|'B'}|{type:'connect';point:CkpPoint}|{type:'remove';part:CkpPart};
type ArchivePulse={period:number;width:number;offset:number};
type PulseArchive={channels:Record<CkpPoint,ArchivePulse>;monitor:Record<'off'|'fault'|'ok',string>};
export type CkpProfile={live?:boolean;waveform?:'inductive';archive?:PulseArchive;label:string;dialog:string;position:[number,number,number];source:string;points:readonly CkpPoint[];parts:readonly CkpPart[];failedPart:CkpPart;pointLabels:Record<CkpPoint,string>;partLabels:Record<CkpPart,string>;replacement:Record<CkpPart,string>};
export const CKP:CkpProfile={label:'ДПКВ · датчик и жгут',dialog:'Датчик положения коленвала',position:[.31,1.42,1.40],source:'https://www.niva-faq.msk.ru/tehnika/obsch/infoVAZ/sys_vpr.pdf#page=15',points:['sensor','ecu'],parts:['sensor','harness'],failedPart:'harness',pointLabels:{sensor:'Разъём ДПКВ',ecu:'Вход ЭБУ',reference:'Опора'},partLabels:{sensor:'Датчик ДПКВ',harness:'Сигнальный жгут',distributor:'Распределитель'},replacement:{sensor:'датчик',harness:'жгут',distributor:'распределитель'}};
export const NISSAN_CKP:CkpProfile={label:'Синхронизация и CKP (OBD)',dialog:'Сигналы вращения Nissan',position:[-.38,1.40,1.34],source:'https://charm.li/Nissan-Datsun/1997/Sentra%20XE%20L4-1597cc%201.6L%20DOHC%20MFI%20%28GA16DE%29/Repair%20and%20Diagnosis/Powertrain%20Management/Ignition%20System/Crankshaft%20Position%20Sensor/Description%20and%20Operation/',points:['reference','sensor','ecu'],parts:['sensor','harness','distributor'],failedPart:'sensor',pointLabels:{sensor:'CKP (OBD) · датчик',ecu:'CKP (OBD) · вход ЭБУ',reference:'REF · распределитель'},partLabels:{sensor:'CKP (OBD)',harness:'Жгут CKP',distributor:'Распределитель'},replacement:{sensor:'датчик CKP (OBD)',harness:'жгут',distributor:'распределитель'}};
// Reuse the two-channel acquisition and assembly protocol for another
// pulse-path fixture. Legacy ckpWork is the serialized compatibility key.
export const EGS_SCOPE:CkpProfile={archive:{channels:{sensor:{period:24,width:10.8,offset:0},ecu:{period:24,width:10.8,offset:0},reference:{period:30,width:13.5,offset:0}},monitor:{off:'EGS · ожидание',fault:'EGS · переключение ограничено',ok:'EGS · переключение разрешено'}},label:'АКПП · разъём и сигналы EGS',dialog:'АКПП 722.6 · контроль сигналов',position:[1.04,1.23,.58],source:'https://mercedes-bulgaria.com/Download/repairs/Diagnostic/Chassis%20and%20Drivetrain/Electronic%20Automatic%20Transmission%20Control-ETC/Models%20129%2C%20140%2C%20163%2C%20170%2C%20202%2C%20208%2C%20210%2C%20722.6.pdf#page=45',points:['sensor','ecu','reference'],parts:['sensor','harness'],failedPart:'harness',pointLabels:{sensor:'N2 · у платы',ecu:'N2 · вход EGS',reference:'N3 · вход EGS'},partLabels:{sensor:'Плата АКПП',harness:'Контакт разъёма',distributor:'Распределитель'},replacement:{sensor:'комплект платы',harness:'контакт',distributor:'распределитель'}};
export const IDSI_SCOPE:CkpProfile={archive:{channels:{reference:{period:60,width:8,offset:4},sensor:{period:60,width:8,offset:17},ecu:{period:60,width:8,offset:17}},monitor:{off:'i-DSI · ожидание',fault:'i-DSI · второй отклик отсутствует',ok:'i-DSI · оба события присутствуют'}},label:'i-DSI · учебный адаптер',dialog:'Зажигание i-DSI · два события',position:[-.38,1.40,1.34],source:'https://global.honda/en/newsroom/worldnews/2001/4010518.html',points:['reference','sensor','ecu'],parts:['sensor','harness'],failedPart:'harness',pointLabels:{reference:'1 · событие',sensor:'2 · команда',ecu:'2 · отклик'},partLabels:{sensor:'Первый канал',harness:'Контакт 2',distributor:'Архивная опора'},replacement:{sensor:'первый учебный модуль',harness:'учебный контакт',distributor:'адаптер'}};
export const SMART_CHARGE_SCOPE:CkpProfile={archive:{channels:{sensor:{period:24,width:9,offset:0},ecu:{period:24,width:9,offset:0},reference:{period:24,width:14,offset:3}},monitor:{off:'Smart Charge · архив остановлен',fault:'B+ 13,5 В (модель) · лампа АКБ горит',ok:'B+ 14,2 В (модель) · лампа АКБ погашена'}},label:'Smart Charge · учебный адаптер',dialog:'Smart Charge · сигналы зарядки',position:[-.38,1.40,1.34],source:'https://workshop-manuals.com/ford/focus_2004.75_07.2004/mechanical_repairs/4_electrical/414_battery_and_charging_system/414-00_charging_system_general_information/description_and_operation/charging_system/',points:['sensor','ecu','reference'],parts:['sensor','harness'],failedPart:'harness',pointLabels:{sensor:'GENCOM · выход PCM',ecu:'GENCOM · вход регулятора',reference:'GENMON · обратная связь'},partLabels:{sensor:'Регулятор (макет)',harness:'Контакт жгута',distributor:'Учебный адаптер'},replacement:{sensor:'регулятор (макет)',harness:'контакт жгута',distributor:'адаптер'}};
// Virtual RPM branch: independent ignition-side output and injection ECU input.
export const MONO_RPM:CkpProfile={archive:{channels:{sensor:{period:36,width:13,offset:0},ecu:{period:36,width:13,offset:0},reference:{period:36,width:13,offset:0}},monitor:{off:'Архив остановлен',fault:'Нет сигнала на входе ЭБУ',ok:'Сигнал передаётся'}},label:'TSZ-H · канал оборотов',dialog:'Сигнал оборотов Mono-Jetronic',position:[0,0,0],source:'https://www.vag-technique.fr/ext_files/ssp/vw/SSP_094_Mono-Jetronic_DE.pdf#page=17',points:['sensor','ecu'],parts:['harness'],failedPart:'harness',pointLabels:{sensor:'Выход TSZ',ecu:'Вход ЭБУ',reference:'Опора'},partLabels:{sensor:'Источник сигнала',harness:'Сигнальный жгут',distributor:'Распределитель'},replacement:{sensor:'источник сигнала',harness:'жгут',distributor:'распределитель'}};
// Same acquisition path, different physical source/consumer. No OEM connector numbers.
export const KE_TD:CkpProfile={...MONO_RPM,dialog:'TD · реле бензонасоса',label:'TD · канал оборотов',source:'https://marekv.ee/MB/CIS/files/Bosch-KE-Jetronic-OCR.pdf#page=27',pointLabels:{sensor:'Выход TD',ecu:'Вход реле',reference:'Опора'},archive:{...MONO_RPM.archive!,monitor:{off:'Архив остановлен',fault:'Нет сигнала на входе реле',ok:'Сигнал передаётся'}}};
// BFQ uses G28. Normalized AC trace, no claim about an OEM rotor tooth count.
export const BFQ_G28:CkpProfile={...CKP,waveform:'inductive',label:'G28 · датчик и жгут',dialog:'G28 · частота вращения',source:'https://workshop-manuals.com/skoda/octavia-mk1/drive_unit/1.6_l/75_kw_engine_fuel_injection_and_ignition_system/mixture_preparation_system_electronic_inj.gas/fuel_injection_system/removing_and_installing_parts_of_the_injection_system/',pointLabels:{sensor:'Разъём G28',ecu:'Вход Simos',reference:'Опора'},partLabels:{sensor:'Датчик G28',harness:'Сигнальный жгут',distributor:'Распределитель'}};
// The dry acquisition adapter reports normalized command events, not terminal voltage.
export const MPI_COMMAND:CkpProfile={...MONO_RPM,label:'Команда форсунки',dialog:'Цепь форсунки',source:'https://workshop-manuals.com/skoda/octavia-mk1/drive_unit/1.6_l/75_kw_engine_fuel_injection_and_ignition_system/self_diagnosis_v.a.g_inspection_service/self-diagnosis_iii/fault_codes_17040_..._18088/',pointLabels:{sensor:'Выход ЭБУ',ecu:'У разъёма',reference:'Опора'},partLabels:{sensor:'Источник',harness:'Контакт жгута',distributor:'Адаптер'},replacement:{sensor:'источник',harness:'контакт жгута',distributor:'адаптер'}};
// A synthetic field-load monitor: same illustrative PWM at source and input.
export const dfMonitorProfile=(loaded:boolean):CkpProfile=>{
 const signal={period:24,width:loaded?15.6:7.2,offset:0};
 return {...MONO_RPM,live:true,label:'DFM · сигнал нагрузки',dialog:'Сигнал нагрузки генератора',source:'https://workshop-manuals.com/skoda/octavia-mk1/drive_unit/1.6_l/75_kw_engine_fuel_injection_and_ignition_system/self_diagnosis_v.a.g_inspection_service/self-diagnosis_iii/fault_codes_17040_..._18088/',pointLabels:{sensor:'Выход DFM',ecu:'Вход Simos',reference:'Опора'},partLabels:{sensor:'Регулятор',harness:'Контакт жгута DF',distributor:'Адаптер'},replacement:{sensor:'регулятор',harness:'контакт жгута',distributor:'адаптер'},archive:{channels:{sensor:signal,ecu:signal,reference:signal},monitor:{off:'Двигатель остановлен',fault:'17911 · сигнал DF недостоверен',ok:'Текущее нарушение DF не обнаружено'}}};
};
const ckpWheelSample=(t:number)=>{const phase=((t%240)+240)%240/4,slot=Math.floor(phase);return slot>=58?0:Math.sin((phase-slot)*2*Math.PI)*.82;};
export function pulsePathSample(profile:CkpProfile,w:CkpWork,point:CkpPoint,t:number,source:boolean,faulted:boolean){
 if(!source||w.removed)return 0;
 if(point==='ecu'&&faulted&&!w.serviced.includes(profile.failedPart))return 0;
 if(profile===CKP)return point==='reference'?0:ckpWheelSample(t);
 if(profile.waveform==='inductive')return point==='reference'?0:Math.sin(t/8*2*Math.PI)*.82;
 if(!profile.archive)return 0;
 const p=profile.archive.channels[point];
 return (((t-p.offset)%p.period)+p.period)%p.period<p.width?.82:0;
}
export const pulsePathPresent=(profile:CkpProfile,w:CkpWork,point:CkpPoint,source:boolean,faulted:boolean)=>profile.waveform==='inductive'?pulsePathSample(profile,w,point,2,source,faulted)>.4:profile===CKP?Array.from({length:60},(_,slot)=>pulsePathSample(profile,w,point,slot*4+1,source,faulted)>.4).filter(Boolean).length===58:!!profile.archive&&pulsePathSample(profile,w,point,profile.archive.channels[point].offset,source,faulted)>0;
export const pulsePathTrace=(profile:CkpProfile,w:CkpWork,point:CkpPoint,full:boolean,source:boolean,faulted:boolean)=>scopeSamplesPath(scopeSamples(t=>1+pulsePathSample(profile,w,point,t,source,faulted),full?24:4),1/3);
const PULSE_PROFILES:Partial<Record<Fault,CkpProfile>>={hondaIdsiSecondSignalOpen:IDSI_SCOPE,egsN2ConnectorOpen:EGS_SCOPE,fordSmartChargeCommandOpen:SMART_CHARGE_SCOPE};
export const isSmartChargeCase=(fault:Fault|undefined)=>fault==='fordSmartChargeCommandOpen';
export const isIdsiSignalCase=(fault:Fault|undefined)=>fault==='hondaIdsiSecondSignalOpen';
export const isEgsSignalCase=(fault:Fault|undefined)=>fault==='egsN2ConnectorOpen';
export const isNissanCkp=(fault:Fault|undefined)=>fault==='nissanObdCkpOpen';
export const isCkpCase=(fault:Fault|undefined)=>fault==='ckpHarnessOpen'||isNissanCkp(fault)||!!(fault&&PULSE_PROFILES[fault]);
export const ckpProfile=(fault:Fault|undefined)=>(fault&&PULSE_PROFILES[fault])||(isNissanCkp(fault)?NISSAN_CKP:CKP);
export const isArchivePulseCase=(fault:Fault|undefined)=>!!ckpProfile(fault).archive;
export const ckpInitial=():CkpWork=>({held:false,A:null,B:null,lead:'A',removed:null,serviced:[]});
export const ckpResolved=(w:CkpWork,fault?:Fault)=>!w.removed&&w.serviced.includes(ckpProfile(fault).failedPart);
// Synthetic normalized traces, not OEM amplitude, speed, tooth count (Nissan OBD), or pinout.
export function ckpSample(w:CkpWork,point:CkpPoint,t:number,active:boolean,fault?:Fault){
 if(!active||w.removed)return 0;
 const archive=ckpProfile(fault).archive;
 if(archive){
  // Shared synthetic pulse path; each profile supplies independent patterns.
  // No OEM timing, amplitude, pins or physical vehicle motion.
  return pulsePathSample(ckpProfile(fault),w,point,t,active,true);
 }
 if(isNissanCkp(fault)){
  // The optical reference is the primary timing path. The separate inductive
  // diagnostic sensor observes speed fluctuations at the transmission.
  if(point==='reference')return ((t%60)+60)%60<10?.82:0;
  if(!ckpResolved(w,fault))return 0;
  return Math.sin(t/20*2*Math.PI)*.82;
 }
 if(point==='reference'||point==='ecu'&&!ckpResolved(w,fault))return 0;
 return ckpWheelSample(t);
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
 if(isArchivePulseCase(fault))return ckpSignalPresent(w,'reference',true,fault);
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
 if(!s.ckpWork||!(isNissanCkp(s.variant)||isArchivePulseCase(s.variant))||ckpStatus(s)!=='running')return 'off';
 if(isArchivePulseCase(s.variant)){const w=s.ckpWork;return ckpSignalPresent(w,'sensor',true,s.variant)&&ckpSignalPresent(w,'ecu',true,s.variant)&&ckpSignalPresent(w,'reference',true,s.variant)&&Array.from({length:240},(_,t)=>ckpSample(w,'sensor',t,true,s.variant)===ckpSample(w,'ecu',t,true,s.variant)).every(Boolean)?'ok':'fault';}
 return ckpSignalPresent(s.ckpWork,'ecu',true,s.variant)?'ok':'fault';
}
export const ckpStatusText={stopped:'Двигатель остановлен',cranking:'Стартер крутит, двигатель не запустился',running:'Двигатель работает'};
export const ckpMonitorText={off:'Монитор не активен',fault:'Check Engine · горит',ok:'Check Engine · погашен'};
export const ckpHasMonitor=(fault:Fault|undefined)=>isNissanCkp(fault)||isArchivePulseCase(fault);
export const ckpPublicStatus=(s:Pick<GameState,'ckpWork'|'lights'|'isolated'|'variant'>)=>isArchivePulseCase(s.variant)?(ckpStatus(s)==='stopped'?'Архив остановлен':'Архив активен'):ckpStatusText[ckpStatus(s)];
export const ckpPublicMonitor=(s:Pick<GameState,'ckpWork'|'lights'|'isolated'|'variant'>)=>ckpProfile(s.variant).archive?.monitor[ckpMonitor(s)]??ckpMonitorText[ckpMonitor(s)];
export const ckpReady=(s:GameState)=>!!s.ckpWork&&ckpStatus(s)==='running'&&!s.ckpWork.A&&!s.ckpWork.B&&ckpResolved(s.ckpWork,s.variant)&&(!ckpHasMonitor(s.variant)||ckpMonitor(s)==='ok');
export function ckpReduce(w:CkpWork,a:CkpAction,active:boolean,isolated:boolean,fault?:Fault){
 return pulseWorkReduce(w,a,active,isolated,ckpProfile(fault));
}
export function pulseWorkReduce(w:CkpWork,a:CkpAction,active:boolean,isolated:boolean,profile:CkpProfile){
 const reply=(message:string,state=w)=>({message,state});
 if(a.type==='take')return reply('Осциллограф взят.',{...w,held:true});
 if(a.type==='return')return reply('Осциллограф убран, адаптеры сняты.',{...w,held:false,A:null,B:null});
 if(a.type==='clear')return reply('Адаптеры сняты.',{...w,A:null,B:null});
 if(a.type==='select')return w.held?reply('Выбран канал '+a.lead,{...w,lead:a.lead}):reply('Возьми осциллограф в сумке.');
 if(a.type==='connect'){
  if(!w.held||w.removed||isolated||!profile.points.includes(a.point))return reply('Возьми осциллограф, собери узел и восстанови питание.');
  const other=w.lead==='A'?'B':'A';if(w[other]===a.point)return reply('Выбери другую точку.');
  return reply('Измерительный канал подключён.',{...w,[w.lead]:a.point,lead:other as 'A'|'B'});
 }
 if(active||!isolated||w.A||w.B)return reply((profile.live||profile===MONO_RPM||profile===KE_TD||profile===MPI_COMMAND)?'Останови двигатель, сними адаптеры и отключи питание.':profile.archive?'Останови архив, сними адаптеры и отключи питание.':'Останови мотор, сними адаптеры и отключи питание.');
 if(a.type==='remove')return w.removed?reply('Сначала установи снятую деталь.'):!profile.parts.includes(a.part)?reply('Деталь не относится к этому узлу.'):reply('Деталь снята.',{...w,removed:a.part});
 if(!w.removed)return reply('Сначала выбери деталь.');
 return reply(a.type==='replace'?'Совместимая деталь установлена.':'Прежняя деталь установлена.',{...w,removed:null,serviced:a.type==='replace'?[...new Set([...w.serviced,w.removed])]:w.serviced});
}
export function validCkpWork(w:unknown,fault?:Fault):w is CkpWork{
 return validPulseWork(w,ckpProfile(fault));
}
export function validPulseWork(w:unknown,profile:CkpProfile):w is CkpWork{
 if(!w||typeof w!=='object')return false;const x=w as CkpWork;
 return typeof x.held==='boolean'&&[x.A,x.B].every(p=>p===null||profile.points.includes(p))&&(!x.A||x.A!==x.B)&&(x.held||!x.A&&!x.B)&&['A','B'].includes(x.lead)&&(x.removed===null||profile.parts.includes(x.removed))&&Array.isArray(x.serviced)&&x.serviced.every(p=>profile.parts.includes(p))&&new Set(x.serviced).size===x.serviced.length;
}
