import type {GameState,Fault,Point} from './model';
import {withMember,uniqueSubset} from './assemblyKit';

// Dry educational model of Toyota's early two-position VVT. The abstract
// load condition, torque index and virtual terminals are not OEM thresholds,
// angles, connector numbers or instructions for energizing an actual valve.
export const VVT={label:'Клапан управления фазами · VVT',dialog:'Двухпозиционный VVT впуска',position:[-.37,1.68,.72] as [number,number,number],connector:[-.37,1.42,.57] as [number,number,number],points:{vvtSupply:[-.62,1.32,.48],vvtControl:[-.11,1.32,.48],vvtCoil1:[-.55,1.30,.79],vvtCoil2:[-.20,1.30,.79]} as Record<'vvtSupply'|'vvtControl'|'vvtCoil1'|'vvtCoil2',[number,number,number]>,source:'https://global.toyota/en/detail/7893162',serviceSource:'https://www.sq-engineering.com/wp-content/uploads/2018/11/bt8-fi-fuel-injection.pdf#page=57',coilOhms:12} as const;
export const VVT_PARTS={valve:{label:'Клапан управления маслом',replacement:'согласованный клапан'},phaser:{label:'Муфта фазорегулятора',replacement:'исправная муфта'}} as const;
export type VvtPart=keyof typeof VVT_PARTS;
const parts=Object.keys(VVT_PARTS) as VvtPart[];
export type VvtMode='off'|'idle'|'load';
export type VvtWork={mode:VvtMode;unplugged:boolean;removed:VvtPart|null;serviced:VvtPart[]};
export type VvtAction={type:'connector'|'replace'|'reinstall'}|{type:'remove';part:VvtPart}|{type:'mode';mode:VvtMode};
export const isVvtCase=(fault:Fault|undefined)=>fault==='toyotaVvtCoilOpen';
export const isVvtPoint=(point:string)=>Object.hasOwn(VVT.points,point);
export const vvtPointExposed=(s:GameState,point:string)=>point==='vvtCoil1'||point==='vvtCoil2'?!!s.vvtWork?.unplugged&&!!s.isolated&&s.mode==='ohm'&&!s.vvtWork.removed:s.mode==='V'&&!s.vvtWork?.removed;
export const vvtInitial=():VvtWork=>({mode:'off',unplugged:false,removed:null,serviced:[]});
export const vvtCoilOkay=(w:VvtWork)=>w.serviced.includes('valve')&&w.removed!=='valve';
export const vvtResolved=(w:VvtWork)=>!w.removed&&!w.unplugged&&vvtCoilOkay(w);
export function vvtResult(w:VvtWork,isolated:boolean){
 const active=!isolated&&w.mode!=='off'&&!w.removed,requested=active&&w.mode==='load',coilCurrent=requested&&!w.unplugged&&vvtCoilOkay(w)?12/VVT.coilOhms:0,advanced=requested&&coilCurrent>0&&w.removed!=='phaser';
 return {active,requested,coilCurrent,phase:advanced?'advanced':'base',torque:!active?0:requested&&!advanced?72:100};
}
export function vvtResistance(s:Pick<GameState,'vvtWork'|'isolated'|'lights'>,red:Point|null,black:Point|null):number|'OL'|null{
 const w=s.vvtWork;if(!w||!s.isolated||s.lights||!w.unplugged||w.removed||!((red==='vvtCoil1'&&black==='vvtCoil2')||(red==='vvtCoil2'&&black==='vvtCoil1')))return null;
 return vvtCoilOkay(w)?VVT.coilOhms:'OL';
}
export function vvtVoltage(s:Pick<GameState,'vvtWork'|'isolated'>,red:Point,black:Point):number|null{
 const w=s.vvtWork;if(!w)return null;
 const a=vvtResult(w,!!s.isolated);
 const values:Partial<Record<Point,number>>={batteryMinus:0,vvtSupply:a.active?12:0,vvtControl:a.active&&!a.requested?12:0};
 // Coil terminals are exposed only when disconnected; live measurements
 // operate on virtual harness points instead. No real connector pinout.
 if(s.isolated){values.vvtSupply=0;values.vvtControl=0;values.vvtCoil1=0;values.vvtCoil2=0;}
 return values[red]===undefined||values[black]===undefined?null:values[red]!-values[black]!;
}
export function vvtReduce(w:VvtWork,a:VvtAction,safe:boolean,isolated:boolean){
 const reply=(message:string,state=w)=>({message,state});
 if(a.type==='mode'){
  if(isolated||w.removed||w.unplugged)return reply('Собери узел и подключи питание.');
  return reply(a.mode==='off'?'Двигатель остановлен.':'Рабочая точка модели изменена.',{...w,mode:a.mode});
 }
 if(!safe)return reply('Останови двигатель, сними щупы и отключи питание.');
 if(a.type==='connector')return w.removed?reply('Установи снятую деталь.'):reply(w.unplugged?'Разъём соединён.':'Клапан отделён от цепи.',{...w,unplugged:!w.unplugged});
 if(!w.unplugged)return reply('Сначала разъедини разъём клапана.');
 if(a.type==='remove')return w.removed?reply('Установи снятую деталь.'):!parts.includes(a.part)?reply('Деталь не относится к этому узлу.'):reply('Деталь снята.',{...w,removed:a.part});
 if(!w.removed)return reply('Сначала сними деталь.');
 return reply(a.type==='replace'?'Совместимая деталь установлена.':'Прежняя деталь установлена.',{...w,removed:null,serviced:a.type==='replace'?withMember(w.serviced,w.removed):w.serviced});
}
export function validVvtWork(w:unknown):w is VvtWork{
 if(!w||typeof w!=='object')return false;const x=w as VvtWork;
 return ['off','idle','load'].includes(x.mode)&&typeof x.unplugged==='boolean'&&(x.removed===null||x.unplugged&&parts.includes(x.removed))&&uniqueSubset(x.serviced,parts);
}
export const vvtReady=(s:GameState)=>!!s.vvtWork&&vvtResolved(s.vvtWork)&&s.vvtWork.mode==='load'&&vvtResult(s.vvtWork,!!s.isolated).phase==='advanced'&&!s.red&&!s.black&&!s.clampWire;
