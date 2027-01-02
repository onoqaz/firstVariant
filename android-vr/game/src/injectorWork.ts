import data from './data/injectorService.json';
import type {GameState,Fault} from './model';
type InjectorProfile={kind:'port'|'central';position:[number,number,number];label:string;dialog:string;cylinders:number[];failedCylinder:number;source:string;sourceLabel:string;title:string;fixture:string};
export const INJECTOR_SERVICE={...data,position:data.position as [number,number,number]} as InjectorProfile;
export const MONO_INJECTOR_SERVICE={...data.central,position:data.central.position as [number,number,number]} as InjectorProfile;
const profiles:Partial<Record<Fault,InjectorProfile>>={injectorOpen:INJECTOR_SERVICE,monoInjectorOpen:MONO_INJECTOR_SERVICE};
export const injectorProfile=(fault:Fault|undefined)=>fault?profiles[fault]??INJECTOR_SERVICE:INJECTOR_SERVICE;
export const isCentralInjector=(fault:Fault|undefined)=>injectorProfile(fault).kind==='central';
export type InjectorWork={held:boolean;target:number|null;connected:boolean;pulsed:boolean;serviced:number[]};
export type InjectorAction={type:'take'|'return'|'attach'|'pulse'|'detach'|'replace'|'reconnect'}|{type:'disconnect';cylinder:number};
export const isInjectorCase=(f:Fault)=>!!profiles[f];
export const injectorInitial=():InjectorWork=>({held:false,target:null,connected:false,pulsed:false,serviced:[]});
export const injectorOpen=(w:InjectorWork)=>w.target!==null;
export const injectorCylinderResponds=(w:InjectorWork,cylinder:number,fault?:Fault,faulted=true,failedCylinder=injectorProfile(fault).failedCylinder)=>!faulted||cylinder!==failedCylinder||w.serviced.includes(failedCylinder);
export const injectorResolved=(w:InjectorWork,fault?:Fault,faulted=true,failedCylinder=injectorProfile(fault).failedCylinder)=>injectorCylinderResponds(w,failedCylinder,fault,faulted,failedCylinder);
export const injectorResult=(s:Pick<GameState,'lights'|'isolated'|'injectorWork'|'variant'>):'stopped'|'rough'|'cranking'|'running'=>!s.lights||s.isolated||!s.injectorWork||injectorOpen(s.injectorWork)?'stopped':injectorResolved(s.injectorWork,s.variant)?'running':isCentralInjector(s.variant)?'cranking':'rough';
export const injectorResultText={stopped:'Двигатель остановлен',rough:'Двигатель работает с пропусками',cranking:'Стартер крутит, двигатель не запускается',running:'Двигатель работает ровно'};
export const injectorPulse=(w:InjectorWork,fault?:Fault,faulted=true,failedCylinder=injectorProfile(fault).failedCylinder)=>!w.connected||!w.pulsed?'idle':!injectorCylinderResponds(w,w.target??0,fault,faulted,failedCylinder)?'open':'click';
export function injectorReduce(w:InjectorWork,a:InjectorAction,safe:boolean,fault?:Fault,faulted=true,failedCylinder=injectorProfile(fault).failedCylinder){
 const profile=injectorProfile(fault),reply=(message:string,state=w)=>({message,state});
 if(a.type==='take')return reply('Тестер форсунок взят.',{...w,held:true});
 if(a.type==='return')return w.connected?reply('Сначала отсоедини тестер.'):reply('Тестер убран.',{...w,held:false});
 if(!safe)return reply('Останови двигатель и отключи питание цепи.');
 if(a.type==='disconnect'){if(w.target!==null||!profile.cylinders.includes(a.cylinder))return reply('Сначала восстанови предыдущее соединение.');return reply('Штатный разъём отсоединён.',{...w,target:a.cylinder,pulsed:false});}
 if(w.target===null)return reply('Сначала отсоедини разъём выбранной форсунки.');
 if(a.type==='attach')return !w.held?reply('Возьми тестер.'):reply('Тестер подключён к изолированной форсунке.',{...w,connected:true,pulsed:false});
 if(a.type==='pulse'){if(!w.connected)return reply('Подключи тестер к форсунке.');const state={...w,pulsed:true};return reply(injectorPulse(state,fault,faulted,failedCylinder)==='click'?'Щелчок: электрический отклик есть. Расход не проверен.':'Отклика нет: проверь электрическую часть.',state);}
 if(a.type==='detach')return reply('Тестер отсоединён.',{...w,connected:false,pulsed:false});
 if(w.connected)return reply('Сначала отсоедини тестер.');
 if(a.type==='replace')return reply('Совместимая деталь установлена, разъём восстановлен.',{...w,target:null,pulsed:false,serviced:[...new Set([...w.serviced,w.target])]});
 if(a.type==='reconnect')return reply('Разъём восстановлен, установлена прежняя деталь.',{...w,target:null,pulsed:false});
 return reply('Выбери действие у форсунки.');
}
export function validInjectorWork(w:unknown,fault?:Fault):w is InjectorWork{
 if(!w||typeof w!=='object')return false;const v=w as InjectorWork,profile=injectorProfile(fault);
 return typeof v.held==='boolean'&&typeof v.connected==='boolean'&&typeof v.pulsed==='boolean'&&(v.target===null||profile.cylinders.includes(v.target))&&(!v.connected||v.held&&v.target!==null)&&(!v.pulsed||v.connected)&&Array.isArray(v.serviced)&&v.serviced.length<=profile.cylinders.length&&new Set(v.serviced).size===v.serviced.length&&v.serviced.every(n=>profile.cylinders.includes(n));
}
