import type {GameState,Fault,Point} from './model';
import {withMember,uniqueSubset} from './assemblyKit';

// Dry training stand: independent requested low/high routes, not OEM pinout.
export const FAN={label:'Блок реле вентилятора',dialog:'Реле J69 / J70',position:[-.64,1.60,.55] as [number,number,number],points:{fanLowIn:[-.79,1.32,.53],fanLowOut:[-.52,1.32,.53],fanHighOut:[-.25,1.32,.53],fanGround:[.02,1.32,.53]} as Record<'fanLowIn'|'fanLowOut'|'fanHighOut'|'fanGround',[number,number,number]>,serviceSource:'https://www.chery-club.ru/doc/amulet/amulet-diagram.pdf#page=7'} as const;
export const FAN_PARTS={low:{label:'Реле J70',replacement:'совместимое J70'},high:{label:'Реле J69',replacement:'совместимое J69'}} as const;
export type FanPart=keyof typeof FAN_PARTS;
const parts=Object.keys(FAN_PARTS) as FanPart[];
export type FanMode='off'|'low'|'high';
export type FanWork={mode:FanMode;unplugged:boolean;removed:FanPart|null;serviced:FanPart[]};
export type FanAction={type:'connector'|'replace'|'reinstall'}|{type:'remove';part:FanPart}|{type:'mode';mode:FanMode};
export const isFanCase=(f:Fault|undefined)=>f==='cheryFanLowContact';
export const isFanPoint=(p:string)=>Object.hasOwn(FAN.points,p);
export const fanPointExposed=(s:GameState,p:string)=>isFanPoint(p)&&!!s.fanWork&&!s.fanWork.removed&&!s.fanWork.unplugged&&!s.isolated&&s.mode==='V';
export const fanInitial=():FanWork=>({mode:'off',unplugged:false,removed:null,serviced:[]});
export const fanResolved=(w:FanWork)=>!w.removed&&!w.unplugged&&w.serviced.includes('low');
export function fanResult(w:FanWork,isolated:boolean){
 const active=!isolated&&!w.removed&&!w.unplugged&&w.mode!=='off';
 // Relative virtual airflow; voltage is a fictional 12 V loaded circuit.
 const low=active&&w.mode==='low',high=active&&w.mode==='high';
 const lowOut=low?(fanResolved(w)?12.4:3.1):0,highOut=high?12.4:0;
 const airflow=high?100:lowOut>=10?55:0;
 return {active,lowOut,highOut,airflow,phase:airflow===100?'high':airflow?'low':active?'stalled':'off'};
}
export function fanVoltage(s:Pick<GameState,'fanWork'|'isolated'>,red:Point,black:Point):number|null{
 const w=s.fanWork;if(!w||w.removed||w.unplugged||s.isolated)return null;
 const r=fanResult(w,false);
 const p:Partial<Record<Point,number>>={fanLowIn:12.4,fanLowOut:r.lowOut,fanHighOut:r.highOut,fanGround:0};
 return p[red]===undefined||p[black]===undefined?null:Math.round((p[red]-p[black])*100)/100;
}
export function fanReduce(w:FanWork,a:FanAction,safe:boolean,isolated:boolean){
 const reply=(message:string,state=w)=>({message,state});
 if(a.type==='mode'){
  if(isolated||w.removed||w.unplugged)return reply('Собери узел и подключи питание.');
  return reply(a.mode==='off'?'Запрос вентилятора выключен.':a.mode==='low'?'Запрос первой скорости.':'Запрос второй скорости.',{...w,mode:a.mode});
 }
 if(!safe)return reply('Останови вентилятор, сними щупы и отключи питание.');
 if(a.type==='connector')return w.removed?reply('Установи снятую деталь.'):reply(w.unplugged?'Блок подключён.':'Блок отделён от цепи.',{...w,unplugged:!w.unplugged});
 if(!w.unplugged)return reply('Сначала отдели блок от цепи.');
 if(a.type==='remove')return w.removed?reply('Установи снятую деталь.'):!parts.includes(a.part)?reply('Деталь не относится к узлу.'):reply('Реле снято.',{...w,removed:a.part});
 if(!w.removed)return reply('Сначала сними реле.');
 return reply(a.type==='replace'?'Совместимое реле установлено.':'Старое реле установлено.',{...w,removed:null,serviced:a.type==='replace'?withMember(w.serviced,w.removed):w.serviced});
}
export function validFanWork(w:unknown):w is FanWork{
 if(!w||typeof w!=='object')return false;const x=w as FanWork;
 return ['off','low','high'].includes(x.mode)&&typeof x.unplugged==='boolean'&&(x.removed===null||x.unplugged&&parts.includes(x.removed))&&uniqueSubset(x.serviced,parts);
}
export const fanReady=(s:GameState)=>!!s.fanWork&&fanResolved(s.fanWork)&&!s.isolated&&!s.red&&!s.black&&!s.clampWire&&fanResult({...s.fanWork,mode:'low'},false).airflow===55&&fanResult({...s.fanWork,mode:'high'},false).airflow===100;
