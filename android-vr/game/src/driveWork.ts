import type {GameState,Fault,Point} from './model';
import {withMember,uniqueSubset} from './assemblyKit';

// Stationary, dry didactic fixture, not a real connector or a service procedure.
// The actual transfer and front axle movement can be observed locally;
// the front axle confirmation is an independent low-active signal.
export const DRIVE={label:'Привод переднего моста',dialog:'Передний мост · исполнитель и контакт',position:[1.04,1.23,.58] as [number,number,number],points:{driveFeedback:[1.04,.91,.78],driveInput:[1.04,.91,.50],driveGround:[1.04,.91,.22]} as Record<'driveFeedback'|'driveInput'|'driveGround',[number,number,number]>,serviceSource:'https://www.hover-club.ru/index.php?app=core&attach_id=159986&module=attach&s=d7f0d4c24610f75f7e710ce59a91e736&section=attach#page=21'} as const;
export const DRIVE_PARTS={feedback:{label:'Контакт обратной связи',replacement:'исправный контакт'},motor:{label:'Электропривод оси',replacement:'совместимый привод'}} as const;
export type DrivePart=keyof typeof DRIVE_PARTS;
const parts=Object.keys(DRIVE_PARTS) as DrivePart[];
export type DriveMode='off'|'two'|'four';
export type DriveWork={mode:DriveMode;unplugged:boolean;removed:DrivePart|null;serviced:DrivePart[]};
export type DriveAction={type:'connector'|'replace'|'reinstall'}|{type:'remove';part:DrivePart}|{type:'mode';mode:DriveMode};
export const isDriveCase=(f:Fault|undefined)=>f==='hoverAxleFeedbackOpen';
export const isDrivePoint=(p:string)=>Object.hasOwn(DRIVE.points,p);
export const drivePointExposed=(s:GameState,p:string)=>isDrivePoint(p)&&!!s.driveWork&&!s.driveWork.removed&&!s.driveWork.unplugged&&!s.isolated&&s.mode==='V';
export const driveInitial=():DriveWork=>({mode:'off',unplugged:false,removed:null,serviced:[]});
export const driveResolved=(w:DriveWork)=>!w.removed&&!w.unplugged&&w.serviced.includes('feedback');
export function driveResult(w:DriveWork,isolated:boolean){
 const active=!isolated&&!w.removed&&!w.unplugged&&w.mode!=='off';
 const requested=active&&w.mode==='four',transfer=requested,axle=requested;
 // Both mechanical mock-ups move; the open feedback contact leaves the
 // controller's pulled-up input high even when the local switch has closed.
 const local=active?(axle?0:5):0,input=active&&driveResolved(w)?local:active?5:0;
 const confirmed=active&&(requested?transfer&&input===0:!transfer&&input===5);
 return {active,requested,transfer,axle,local,input,confirmed,phase:!active?'off':!requested?'two':confirmed?'four':'unconfirmed'};
}
export function driveVoltage(s:Pick<GameState,'driveWork'|'isolated'>,red:Point,black:Point):number|null{
 const w=s.driveWork;if(!w||!driveResult(w,!!s.isolated).active)return null;
 const r=driveResult(w,false),p:Partial<Record<Point,number>>={driveFeedback:r.local,driveInput:r.input,driveGround:0};
 return p[red]===undefined||p[black]===undefined?null:Math.round((p[red]-p[black])*100)/100;
}
export function driveReduce(w:DriveWork,a:DriveAction,safe:boolean,isolated:boolean){
 const reply=(message:string,state=w)=>({message,state});
 if(a.type==='mode'){
  if(isolated||w.removed||w.unplugged)return reply('Собери узел и подключи питание.');
  return reply(a.mode==='off'?'Стенд остановлен.':a.mode==='two'?'Запрос 2H.':'Запрос 4H.',{...w,mode:a.mode});
 }
 if(!safe)return reply('Останови стенд, сними щупы и отключи питание.');
 if(a.type==='connector')return w.removed?reply('Установи снятую деталь.'):reply(w.unplugged?'Разъём соединён.':'Разъём отделён от цепи.',{...w,unplugged:!w.unplugged});
 if(!w.unplugged)return reply('Сначала отдели узел от цепи.');
 if(a.type==='remove')return w.removed?reply('Установи снятую деталь.'):!parts.includes(a.part)?reply('Деталь не относится к узлу.'):reply('Деталь снята.',{...w,removed:a.part});
 if(!w.removed)return reply('Сначала сними деталь.');
 return reply(a.type==='replace'?'Совместимая деталь установлена.':'Прежняя деталь установлена.',{...w,removed:null,serviced:a.type==='replace'?withMember(w.serviced,w.removed):w.serviced});
}
export function validDriveWork(w:unknown):w is DriveWork{
 if(!w||typeof w!=='object')return false;const x=w as DriveWork;
 return ['off','two','four'].includes(x.mode)&&typeof x.unplugged==='boolean'&&(x.removed===null||x.unplugged&&parts.includes(x.removed))&&uniqueSubset(x.serviced,parts);
}
export const driveReady=(s:GameState)=>!!s.driveWork&&driveResolved(s.driveWork)&&!s.isolated&&!s.red&&!s.black&&!s.clampWire&&driveResult({...s.driveWork,mode:'two'},false).confirmed&&driveResult({...s.driveWork,mode:'four'},false).confirmed;
