import connectorScene from './data/dryConnectorScene.json';
import type {GameState,Fault,Point} from './model';
import {withMember,uniqueSubset} from './assemblyKit';

// Common dry VVT simulation: vehicle descriptors select physical cause and
// independent channels; no OEM angles, pressures, electrical limits or live procedures.
export const VVT={label:'Клапан управления фазами · VVT',dialog:'Двухпозиционный VVT впуска',position:connectorScene.service as [number,number,number],connector:connectorScene.connector as [number,number,number],points:{vvtSupply:[-.62,1.32,.48],vvtControl:[-.11,1.32,.48],vvtCoil1:[-.55,1.30,.79],vvtCoil2:[-.20,1.30,.79]} as Record<'vvtSupply'|'vvtControl'|'vvtCoil1'|'vvtCoil2',[number,number,number]>,source:'https://global.toyota/en/detail/7893162',serviceSource:'https://www.sq-engineering.com/wp-content/uploads/2018/11/bt8-fi-fuel-injection.pdf#page=57',coilOhms:12} as const;
export const VVT_PARTS={valve:{label:'Клапан управления маслом',replacement:'согласованный клапан'},phaser:{label:'Муфта фазорегулятора',replacement:'исправная муфта'}} as const;
export type VvtPart=keyof typeof VVT_PARTS;
const parts=Object.keys(VVT_PARTS) as VvtPart[];
export type VvtMode='off'|'idle'|'load';
export type VvtWork={mode:VvtMode;unplugged:boolean;removed:VvtPart|null;serviced:VvtPart[]};
export type VvtAction={type:'connector'|'replace'|'reinstall'}|{type:'remove';part:VvtPart}|{type:'mode';mode:VvtMode};
const VVT_PROFILES={
 toyotaVvtCoilOpen:{name:'Двухпозиционное VVT',dialog:VVT.dialog,source:VVT.serviceSource,sourceLabel:'Справка Toyota · FI-56',faultPart:'valve',coilOhms:VVT.coilOhms,channels:[{id:'intake',label:'Впуск',target:100,service:true}]},
 subaruAvcsPhaserStuck:{name:'AVCS · впуск и выпуск',dialog:'AVCS · сухая модель',source:'https://www.subaru.co.jp/en/news/archives/press/2010/10_09_23e.html',sourceLabel:'Subaru · архитектура AVCS',faultPart:'phaser',coilOhms:10,channels:[{id:'intake',label:'Впуск',target:45,service:false},{id:'exhaust',label:'Выпуск',target:70,service:true}]}
} satisfies Partial<Record<Fault,{name:string;dialog:string;source:string;sourceLabel:string;faultPart:VvtPart;coilOhms:number;channels:{id:string;label:string;target:number;service:boolean}[]}>>;
export const isVvtCase=(fault:Fault|undefined)=>!!fault&&Object.hasOwn(VVT_PROFILES,fault);
export const vvtProfile=(fault:Fault|undefined)=>VVT_PROFILES[fault as keyof typeof VVT_PROFILES]??VVT_PROFILES.toyotaVvtCoilOpen;
export const isDualVvtCase=(fault:Fault|undefined)=>vvtProfile(fault).channels.length>1;
export const vvtPartLabel=(fault:Fault,part:VvtPart)=>isDualVvtCase(fault)?(part==='valve'?'Клапан выпуска (модель)':'Муфта выпуска (модель)'):VVT_PARTS[part].label;

export const isVvtPoint=(point:string)=>Object.hasOwn(VVT.points,point);
export const vvtPointExposed=(s:GameState,point:string)=>point==='vvtCoil1'||point==='vvtCoil2'?!!s.vvtWork?.unplugged&&!!s.isolated&&s.mode==='ohm'&&!s.vvtWork.removed:s.mode==='V'&&!s.vvtWork?.removed;
export const vvtInitial=():VvtWork=>({mode:'off',unplugged:false,removed:null,serviced:[]});
const partOkay=(w:VvtWork,fault:Fault|undefined,part:VvtPart)=>w.removed!==part&&(vvtProfile(fault).faultPart!==part||w.serviced.includes(part));
export const vvtCoilOkay=(w:VvtWork,fault:Fault|undefined='toyotaVvtCoilOpen')=>partOkay(w,fault,'valve');
export const vvtResolved=(w:VvtWork,fault:Fault|undefined='toyotaVvtCoilOpen')=>!w.removed&&!w.unplugged&&parts.every(part=>partOkay(w,fault,part));
export function vvtResult(w:VvtWork,isolated:boolean,fault:Fault|undefined='toyotaVvtCoilOpen'){
 const p=vvtProfile(fault),active=!isolated&&w.mode!=='off'&&!w.removed,requested=active&&w.mode==='load',coilCurrent=requested&&!w.unplugged&&vvtCoilOkay(w,fault)?12/p.coilOhms:0;
 const channels=p.channels.map(channel=>{const target=requested?channel.target:0,flow=target>0&&(!channel.service||coilCurrent>0),actual=flow&&(!channel.service||partOkay(w,fault,'phaser'))?target:0;return {...channel,target,actual,flow};});
 const advanced=requested&&channels.every(c=>c.actual===c.target);
 return {active,requested,coilCurrent,channels,phase:advanced?'advanced':'base',torque:!active?0:requested&&!advanced?72:100};
}
export function vvtResistance(s:Pick<GameState,'vvtWork'|'isolated'|'lights'|'variant'>,red:Point|null,black:Point|null):number|'OL'|null{
 const w=s.vvtWork;if(!w||!s.isolated||s.lights||!w.unplugged||w.removed||!((red==='vvtCoil1'&&black==='vvtCoil2')||(red==='vvtCoil2'&&black==='vvtCoil1')))return null;
 return vvtCoilOkay(w,s.variant)?vvtProfile(s.variant).coilOhms:'OL';
}
export function vvtVoltage(s:Pick<GameState,'vvtWork'|'isolated'|'variant'>,red:Point,black:Point):number|null{
 const w=s.vvtWork;if(!w)return null;
 const a=vvtResult(w,!!s.isolated,s.variant);
 const values:Partial<Record<Point,number>>={batteryMinus:0,vvtSupply:a.active?12:0,vvtControl:a.active&&!a.requested?12:0};
 // Coil terminals are exposed only when disconnected; live measurements
 // operate on virtual harness points instead. No real connector pinout.
 if(s.isolated){values.vvtSupply=0;values.vvtControl=0;values.vvtCoil1=0;values.vvtCoil2=0;}
 return values[red]===undefined||values[black]===undefined?null:values[red]!-values[black]!;
}
export function vvtReduce(w:VvtWork,a:VvtAction,safe:boolean,isolated:boolean,fault:Fault|undefined='toyotaVvtCoilOpen'){
 const reply=(message:string,state=w)=>({message,state});
 if(a.type==='mode'){
  if(isolated||w.removed||w.unplugged)return reply('Собери узел и подключи питание.');
  return reply(a.mode==='off'?(isDualVvtCase(fault)?'Архив остановлен.':'Двигатель остановлен.'):'Рабочая точка модели изменена.',{...w,mode:a.mode});
 }
 if(!safe)return reply(isDualVvtCase(fault)?'Останови архив, сними щупы и отключи питание.':'Останови двигатель, сними щупы и отключи питание.');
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
export const vvtReady=(s:GameState)=>!!s.vvtWork&&vvtResolved(s.vvtWork,s.variant)&&s.vvtWork.mode==='load'&&vvtResult(s.vvtWork,!!s.isolated,s.variant).phase==='advanced'&&!s.red&&!s.black&&!s.clampWire;
