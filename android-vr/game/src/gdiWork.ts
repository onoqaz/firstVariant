import type {GameState,Fault,Point} from './model';
import {withMember,uniqueSubset} from './assemblyKit';

// Dry virtual 4G93-GDI training fixture. Relative supply indices are not
// real pressure, fuel flow, connector pin numbers or vehicle procedures.
export const GDI={label:'Питание насоса подачи · GDI',dialog:'Две ступени подачи GDI',position:[-.65,1.55,1.26] as [number,number,number],gauge:[.10,1.48,.76] as [number,number,number],points:{gdiFeedBefore:[-.78,1.29,1.25],gdiFeedAfter:[-.49,1.29,1.25],gdiPumpGround:[-.24,1.29,1.25]} as Record<'gdiFeedBefore'|'gdiFeedAfter'|'gdiPumpGround',[number,number,number]>,source:'https://www.mitsubishi-motors.com/en/corporate/social/pdf/2001e_all.pdf#page=23',serviceSource:'https://tech.mirage-performance.com/Manuals/Lancer/Lancer_1996-99_AU_FSM/tim/1/1p115.pdf#page=37'} as const;
export const DPF={label:'Датчик G450 · сухой адаптер',dialog:'DPF · датчик перепада',position:[1.04,1.23,.58] as [number,number,number],gauge:[.10,1.48,.76] as [number,number,number],points:{dpfSupply:[-.78,1.29,1.25],dpfSignal:[-.49,1.29,1.25],dpfGround:[-.24,1.29,1.25]} as Record<'dpfSupply'|'dpfSignal'|'dpfGround',[number,number,number]>,source:'https://alflash.com.ua/avtovideo/library_wv/pdf/403_cr_tdi_2_0.pdf#page=54'} as const;
export const isDpfCase=(fault:Fault|undefined)=>fault==='cbabDpfOffset';
export const GDI_PARTS={contact:{label:'Контакт питания',replacement:'совместимый контакт'},pump:{label:'Насос подачи',replacement:'исправный насос подачи'},sensor:{label:'Датчик G450',replacement:'исправный датчик'},hose:{label:'Комплект трубок G450',replacement:'совместимые трубки'}} as const;
export type GdiPart=keyof typeof GDI_PARTS;
const parts=(w:GdiWork):GdiPart[]=>w.profile==='dpf'?['sensor','hose']:['contact','pump'];
export type GdiMode='off'|'idle'|'load';
export type GdiWork={profile?:'dpf';mode:GdiMode;unplugged:boolean;removed:GdiPart|null;serviced:GdiPart[];gaugeVisible:boolean};
export type GdiAction={type:'connector'|'replace'|'reinstall'|'gauge'}|{type:'remove';part:GdiPart}|{type:'mode';mode:GdiMode};
export const isGdiCase=(fault:Fault|undefined)=>fault==='cediaGdiFeedContact'||isDpfCase(fault);
export const isGdiPoint=(point:string)=>Object.hasOwn(GDI.points,point)||Object.hasOwn(DPF.points,point);
export const gdiPointExposed=(s:GameState,_point:string)=>s.mode==='V'&&!s.gdiWork?.removed;
export const gdiInitial=(fault:Fault):GdiWork=>({...(isDpfCase(fault)?{profile:'dpf' as const}:{}),mode:'off',unplugged:false,removed:null,serviced:[],gaugeVisible:false});
export const gdiContactOkay=(w:GdiWork)=>w.serviced.includes(w.profile==='dpf'?'sensor':'contact')&&w.removed!==(w.profile==='dpf'?'sensor':'contact');
export const gdiResolved=(w:GdiWork)=>!w.removed&&!w.unplugged&&gdiContactOkay(w);
export function gdiResult(w:GdiWork,isolated:boolean){
 const active=!isolated&&w.mode!=='off'&&!w.removed&&!w.unplugged,load=active&&w.mode==='load';
 if(w.profile==='dpf'){
  // A normal dry filter; G450 has a fixed synthetic zero offset. Independent
  // pressure is not derived from the faulty signal, nor an OEM limit.
  const powered=!isolated&&!w.removed&&!w.unplugged;
  const actual=active?(load?25:8):0,reported=powered?actual+(gdiContactOkay(w)?0:40):0;
  const signal=powered?.5+reported*.04:0;
  return {active,load,current:0,feed:signal,drop:0,low:actual,high:reported,traction:active?(load&&Math.abs(actual-reported)>10?55:100):0};
 }
 // Electrical drop from the same series resistance and virtual current demand.
 const current=active?(load?6:1.5):0,drop=gdiContactOkay(w)?0:current*.8,feed=active?12-drop:0;
 const available=active?Math.min(100,Math.round(feed/12*(load?100:120))):0;
 const high=active?Math.min(100,Math.round(available*(available<95?.8:1))):0;
 return {active,load,current,feed,drop,low:available,high,traction:active?high:0};
}
export function gdiVoltage(s:Pick<GameState,'gdiWork'|'isolated'>,red:Point,black:Point):number|null{
 const w=s.gdiWork;if(!w)return null;const r=gdiResult(w,!!s.isolated);
 const values:Partial<Record<Point,number>>=w.profile==='dpf'?{batteryMinus:0,dpfSupply:!s.isolated&&!w.removed&&!w.unplugged?5:0,dpfSignal:r.feed,dpfGround:0}:{batteryMinus:0,gdiFeedBefore:r.active?12:0,gdiFeedAfter:r.feed,gdiPumpGround:0};
 return values[red]===undefined||values[black]===undefined?null:values[red]!-values[black]!;
}
export function gdiReduce(w:GdiWork,a:GdiAction,safe:boolean,isolated:boolean){
 const reply=(message:string,state=w)=>({message,state});
 if(a.type==='gauge')return reply(w.gaugeVisible?'Индикаторы стенда убраны.':w.profile==='dpf'?'Независимый дифманометр и показание G450 видны на HUD.':'Индикаторы двух ступеней видны на HUD.',{...w,gaugeVisible:!w.gaugeVisible});
 if(a.type==='mode'){
  if(isolated||w.removed||w.unplugged)return reply('Собери узел и подключи питание.');
  return reply(a.mode==='off'?'Двигатель остановлен.':'Рабочая точка модели изменена.',{...w,mode:a.mode});
 }
 if(!safe)return reply('Останови двигатель, сними щупы и отключи питание.');
 if(a.type==='connector')return w.removed?reply('Установи снятую деталь.'):reply(w.unplugged?'Разъём соединён.':w.profile==='dpf'?'Разъём G450 отделён.':'Цепь насоса подачи отделена.',{...w,unplugged:!w.unplugged});
 if(!w.unplugged)return reply(w.profile==='dpf'?'Сначала отдели разъём G450.':'Сначала отдели разъём цепи насоса подачи.');
 if(a.type==='remove')return w.removed?reply('Установи снятую деталь.'):!parts(w).includes(a.part)?reply('Деталь не относится к этому узлу.'):reply('Деталь снята.',{...w,removed:a.part});
 if(!w.removed)return reply('Сначала сними деталь.');
 return reply(a.type==='replace'?'Совместимая деталь установлена.':'Прежняя деталь установлена.',{...w,removed:null,serviced:a.type==='replace'?withMember(w.serviced,w.removed):w.serviced});
}
export function validGdiWork(w:unknown,fault?:Fault):w is GdiWork{
 if(!w||typeof w!=='object')return false;const x=w as GdiWork;
 return (fault===undefined?(x.profile===undefined||x.profile==='dpf'):isDpfCase(fault)?x.profile==='dpf':x.profile===undefined)&&['off','idle','load'].includes(x.mode)&&typeof x.unplugged==='boolean'&&typeof x.gaugeVisible==='boolean'&&(x.removed===null||x.unplugged&&parts(x).includes(x.removed))&&uniqueSubset(x.serviced,parts(x));
}
export const gdiReady=(s:GameState)=>!!s.gdiWork&&gdiResolved(s.gdiWork)&&s.gdiWork.mode==='load'&&gdiResult(s.gdiWork,!!s.isolated).traction===100&&!s.red&&!s.black&&!s.clampWire;
