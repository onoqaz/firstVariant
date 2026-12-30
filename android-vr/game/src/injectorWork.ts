import data from './data/injectorService.json';
import type {GameState,Fault} from './model';
export const INJECTOR_SERVICE={...data,position:data.position as [number,number,number]};
export type InjectorWork={held:boolean;target:number|null;connected:boolean;pulsed:boolean;serviced:number[]};
export type InjectorAction={type:'take'|'return'|'attach'|'pulse'|'detach'|'replace'|'reconnect'}|{type:'disconnect';cylinder:number};
export const isInjectorCase=(f:Fault)=>f==='injectorOpen';
export const injectorInitial=():InjectorWork=>({held:false,target:null,connected:false,pulsed:false,serviced:[]});
export const injectorOpen=(w:InjectorWork)=>w.target!==null;
export const injectorResolved=(w:InjectorWork)=>w.serviced.includes(data.failedCylinder);
export const injectorResult=(s:Pick<GameState,'lights'|'isolated'|'injectorWork'>):'stopped'|'rough'|'running'=>!s.lights||s.isolated||!s.injectorWork||injectorOpen(s.injectorWork)?'stopped':injectorResolved(s.injectorWork)?'running':'rough';
export const injectorResultText={stopped:'Двигатель остановлен',rough:'Двигатель работает с пропусками',running:'Двигатель работает ровно'};
export const injectorPulse=(w:InjectorWork)=>!w.connected||!w.pulsed?'idle':w.target===data.failedCylinder&&!injectorResolved(w)?'open':'click';
export function injectorReduce(w:InjectorWork,a:InjectorAction,safe:boolean){
 const reply=(message:string,state=w)=>({message,state});
 if(a.type==='take')return reply('Тестер форсунок взят.',{...w,held:true});
 if(a.type==='return')return w.connected?reply('Сначала отсоедини тестер.'):reply('Тестер убран.',{...w,held:false});
 if(!safe)return reply('Останови двигатель и отключи питание цепи.');
 if(a.type==='disconnect'){if(w.target!==null||!data.cylinders.includes(a.cylinder))return reply('Сначала восстанови предыдущее соединение.');return reply('Разъём форсунки '+a.cylinder+' отсоединён.',{...w,target:a.cylinder,pulsed:false});}
 if(w.target===null)return reply('Сначала отсоедини разъём выбранной форсунки.');
 if(a.type==='attach')return !w.held?reply('Возьми тестер.'):reply('Тестер подключён к изолированной форсунке.',{...w,connected:true,pulsed:false});
 if(a.type==='pulse'){if(!w.connected)return reply('Подключи тестер к форсунке.');const state={...w,pulsed:true};return reply(injectorPulse(state)==='click'?'Щелчок: электрический отклик есть. Расход не проверен.':'Отклика нет: проверь электрическую часть.',state);}
 if(a.type==='detach')return reply('Тестер отсоединён.',{...w,connected:false,pulsed:false});
 if(w.connected)return reply('Сначала отсоедини тестер.');
 if(a.type==='replace')return reply('Совместимая форсунка установлена на виртуальном сухом стенде.',{...w,serviced:[...new Set([...w.serviced,w.target])]});
 if(a.type==='reconnect')return reply('Разъём восстановлен. Можно проверить другую форсунку или двигатель.',{...w,target:null,pulsed:false});
 return reply('Выбери действие у форсунки.');
}
export function validInjectorWork(w:unknown):w is InjectorWork{
 if(!w||typeof w!=='object')return false;const v=w as InjectorWork;
 return typeof v.held==='boolean'&&typeof v.connected==='boolean'&&typeof v.pulsed==='boolean'&&(v.target===null||data.cylinders.includes(v.target))&&(!v.connected||v.held&&v.target!==null)&&(!v.pulsed||v.connected)&&Array.isArray(v.serviced)&&v.serviced.length<=data.cylinders.length&&new Set(v.serviced).size===v.serviced.length&&v.serviced.every(n=>data.cylinders.includes(n));
}
