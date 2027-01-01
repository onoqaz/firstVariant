import type {GameState,Fault,Point} from './model';
import {withMember,uniqueSubset} from './assemblyKit';

// Dry simulation of the MR479QA's separate stepper bypass. Pins are
// conceptual winding ends, not OEM connector cavities; indices are relative.
export const IDLE={label:'Регулятор холостого хода',dialog:'Дроссельный узел · РХХ и ДПДЗ',position:[-.37,1.68,.72] as [number,number,number],connector:[-.37,1.42,.57] as [number,number,number],points:{idleA1:[-.65,1.30,.87],idleA2:[-.39,1.30,.87],idleB1:[-.13,1.30,.87],idleB2:[.13,1.30,.87]} as Record<'idleA1'|'idleA2'|'idleB1'|'idleB2',[number,number,number]>,source:'https://www.carmanualsonline.info/geely-ck-2008-workshop-manual/10',serviceSource:'https://www.manualslib.com/manual/1217000/Geely-Mr479q.html?page=190',coilOhms:53} as const;
export const IDLE_PARTS={actuator:{label:'Регулятор ХХ',replacement:'совместимый регулятор ХХ'},tps:{label:'Датчик положения заслонки',replacement:'исправный ДПДЗ'}} as const;
export type IdlePart=keyof typeof IDLE_PARTS;
const parts=Object.keys(IDLE_PARTS) as IdlePart[];
export type IdleMode='off'|'idle'|'throttle';
export type IdleWork={mode:IdleMode;unplugged:boolean;removed:IdlePart|null;serviced:IdlePart[]};
export type IdleAction={type:'connector'|'replace'|'reinstall'}|{type:'remove';part:IdlePart}|{type:'mode';mode:IdleMode};
export const isIdleCase=(fault:Fault|undefined)=>fault==='geelyIdleStuck';
export const isIdlePoint=(point:string)=>Object.hasOwn(IDLE.points,point);
export const idlePointExposed=(s:GameState,point:string)=>isIdlePoint(point)&&!!s.idleWork?.unplugged&&!!s.isolated&&s.mode==='ohm'&&!s.idleWork.removed;
export const idleInitial=():IdleWork=>({mode:'off',unplugged:false,removed:null,serviced:[]});
export const idleResolved=(w:IdleWork)=>!w.removed&&!w.unplugged&&w.serviced.includes('actuator');
export function idleResult(w:IdleWork,isolated:boolean){
 const active=!isolated&&w.mode!=='off'&&!w.removed&&!w.unplugged,requested=active&&w.mode==='idle',open=idleResolved(w)&&requested;
 // A slightly open mechanical throttle supplies air independently of the bypass.
 const bypass=open?65:8,air=!active?0:w.mode==='throttle'?100:bypass;
 return {active,requested,air,running:active&&air>=50,phase:!active?'stopped':air>=50?'running':'stall'};
}
export function idleResistance(s:Pick<GameState,'idleWork'|'isolated'|'lights'>,red:Point|null,black:Point|null):number|'OL'|null{
 const w=s.idleWork;if(!w||!s.isolated||s.lights||!w.unplugged||w.removed||!red||!black||red===black||!isIdlePoint(red)||!isIdlePoint(black))return null;
 return red[4]===black[4]?IDLE.coilOhms:'OL';
}
export function idleReduce(w:IdleWork,a:IdleAction,safe:boolean,isolated:boolean){
 const reply=(message:string,state=w)=>({message,state});
 if(a.type==='mode'){
  if(isolated||w.removed||w.unplugged)return reply('Собери узел и подключи питание.');
  return reply(a.mode==='off'?'Двигатель остановлен.':a.mode==='idle'?'Педаль отпущена.':'Педаль слегка нажата.',{...w,mode:a.mode});
 }
 if(!safe)return reply('Останови двигатель, сними щупы и отключи питание.');
 if(a.type==='connector')return w.removed?reply('Установи снятую деталь.'):reply(w.unplugged?'Разъём соединён.':'Регулятор отделён от цепи.',{...w,unplugged:!w.unplugged});
 if(!w.unplugged)return reply('Сначала разъедини разъём регулятора.');
 if(a.type==='remove')return w.removed?reply('Установи снятую деталь.'):!parts.includes(a.part)?reply('Деталь не относится к этому узлу.'):reply('Деталь снята.',{...w,removed:a.part});
 if(!w.removed)return reply('Сначала сними деталь.');
 return reply(a.type==='replace'?'Совместимая деталь установлена.':'Прежняя деталь установлена.',{...w,removed:null,serviced:a.type==='replace'?withMember(w.serviced,w.removed):w.serviced});
}
export function validIdleWork(w:unknown):w is IdleWork{
 if(!w||typeof w!=='object')return false;const x=w as IdleWork;
 return ['off','idle','throttle'].includes(x.mode)&&typeof x.unplugged==='boolean'&&(x.removed===null||x.unplugged&&parts.includes(x.removed))&&uniqueSubset(x.serviced,parts);
}
export const idleReady=(s:GameState)=>!!s.idleWork&&idleResolved(s.idleWork)&&s.idleWork.mode==='idle'&&idleResult(s.idleWork,!!s.isolated).running&&!s.red&&!s.black&&!s.clampWire;
