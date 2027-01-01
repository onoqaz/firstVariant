import type {GameState,Fault,Point} from './model';
import {withMember,uniqueSubset} from './assemblyKit';

// Dry virtual 4G93-GDI training fixture. Relative supply indices are not
// real pressure, fuel flow, connector pin numbers or vehicle procedures.
export const GDI={label:'Питание насоса подачи · GDI',dialog:'Две ступени подачи GDI',position:[-.65,1.55,1.26] as [number,number,number],gauge:[.10,1.48,.76] as [number,number,number],points:{gdiFeedBefore:[-.78,1.29,1.25],gdiFeedAfter:[-.49,1.29,1.25],gdiPumpGround:[-.24,1.29,1.25]} as Record<'gdiFeedBefore'|'gdiFeedAfter'|'gdiPumpGround',[number,number,number]>,source:'https://www.mitsubishi-motors.com/en/corporate/social/pdf/2001e_all.pdf#page=23',serviceSource:'https://tech.mirage-performance.com/Manuals/Lancer/Lancer_1996-99_AU_FSM/tim/1/1p115.pdf#page=37'} as const;
export const GDI_PARTS={contact:{label:'Контакт питания',replacement:'совместимый контакт'},pump:{label:'Насос подачи',replacement:'исправный насос подачи'}} as const;
export type GdiPart=keyof typeof GDI_PARTS;
const parts=Object.keys(GDI_PARTS) as GdiPart[];
export type GdiMode='off'|'idle'|'load';
export type GdiWork={mode:GdiMode;unplugged:boolean;removed:GdiPart|null;serviced:GdiPart[];gaugeVisible:boolean};
export type GdiAction={type:'connector'|'replace'|'reinstall'|'gauge'}|{type:'remove';part:GdiPart}|{type:'mode';mode:GdiMode};
export const isGdiCase=(fault:Fault|undefined)=>fault==='cediaGdiFeedContact';
export const isGdiPoint=(point:string)=>Object.hasOwn(GDI.points,point);
export const gdiPointExposed=(s:GameState,_point:string)=>s.mode==='V'&&!s.gdiWork?.removed;
export const gdiInitial=():GdiWork=>({mode:'off',unplugged:false,removed:null,serviced:[],gaugeVisible:false});
export const gdiContactOkay=(w:GdiWork)=>w.serviced.includes('contact')&&w.removed!=='contact';
export const gdiResolved=(w:GdiWork)=>!w.removed&&!w.unplugged&&gdiContactOkay(w);
export function gdiResult(w:GdiWork,isolated:boolean){
 const active=!isolated&&w.mode!=='off'&&!w.removed&&!w.unplugged,load=active&&w.mode==='load';
 // Electrical drop from the same series resistance and virtual current demand.
 const current=active?(load?6:1.5):0,drop=gdiContactOkay(w)?0:current*.8,feed=active?12-drop:0;
 const available=active?Math.min(100,Math.round(feed/12*(load?100:120))):0;
 const high=active?Math.min(100,Math.round(available*(available<95?.8:1))):0;
 return {active,load,current,feed,drop,low:available,high,traction:active?high:0};
}
export function gdiVoltage(s:Pick<GameState,'gdiWork'|'isolated'>,red:Point,black:Point):number|null{
 const w=s.gdiWork;if(!w)return null;const r=gdiResult(w,!!s.isolated);
 const values:Partial<Record<Point,number>>={batteryMinus:0,gdiFeedBefore:r.active?12:0,gdiFeedAfter:r.feed,gdiPumpGround:0};
 return values[red]===undefined||values[black]===undefined?null:values[red]!-values[black]!;
}
export function gdiReduce(w:GdiWork,a:GdiAction,safe:boolean,isolated:boolean){
 const reply=(message:string,state=w)=>({message,state});
 if(a.type==='gauge')return reply(w.gaugeVisible?'Индикаторы стенда убраны.':'Индикаторы двух ступеней видны на HUD.',{...w,gaugeVisible:!w.gaugeVisible});
 if(a.type==='mode'){
  if(isolated||w.removed||w.unplugged)return reply('Собери узел и подключи питание.');
  return reply(a.mode==='off'?'Двигатель остановлен.':'Рабочая точка модели изменена.',{...w,mode:a.mode});
 }
 if(!safe)return reply('Останови двигатель, сними щупы и отключи питание.');
 if(a.type==='connector')return w.removed?reply('Установи снятую деталь.'):reply(w.unplugged?'Разъём соединён.':'Цепь насоса подачи отделена.',{...w,unplugged:!w.unplugged});
 if(!w.unplugged)return reply('Сначала отдели разъём цепи насоса подачи.');
 if(a.type==='remove')return w.removed?reply('Установи снятую деталь.'):!parts.includes(a.part)?reply('Деталь не относится к этому узлу.'):reply('Деталь снята.',{...w,removed:a.part});
 if(!w.removed)return reply('Сначала сними деталь.');
 return reply(a.type==='replace'?'Совместимая деталь установлена.':'Прежняя деталь установлена.',{...w,removed:null,serviced:a.type==='replace'?withMember(w.serviced,w.removed):w.serviced});
}
export function validGdiWork(w:unknown):w is GdiWork{
 if(!w||typeof w!=='object')return false;const x=w as GdiWork;
 return ['off','idle','load'].includes(x.mode)&&typeof x.unplugged==='boolean'&&typeof x.gaugeVisible==='boolean'&&(x.removed===null||x.unplugged&&parts.includes(x.removed))&&uniqueSubset(x.serviced,parts);
}
export const gdiReady=(s:GameState)=>!!s.gdiWork&&gdiResolved(s.gdiWork)&&s.gdiWork.mode==='load'&&gdiResult(s.gdiWork,!!s.isolated).traction===100&&!s.red&&!s.black&&!s.clampWire;
