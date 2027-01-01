import type {GameState,Fault,Point} from './model';
import {dryAssembly,type DryAssemblyAction,type DryAssemblyState} from './dryAssembly';

// Stationary, dry didactic fixture, not a real connector or a service procedure.
// The actual transfer and front axle movement can be observed locally;
// the front axle confirmation is an independent low-active signal.
export const DRIVE={label:'Привод переднего моста',dialog:'Передний мост · исполнитель и контакт',position:[1.04,1.23,.58] as [number,number,number],points:{driveFeedback:[1.04,.91,.78],driveInput:[1.04,.91,.50],driveGround:[1.04,.91,.22]} as Record<'driveFeedback'|'driveInput'|'driveGround',[number,number,number]>,serviceSource:'https://www.hover-club.ru/index.php?app=core&attach_id=159986&module=attach&s=d7f0d4c24610f75f7e710ce59a91e736&section=attach#page=21'} as const;
export const DRIVE_PARTS={feedback:{label:'Контакт обратной связи',replacement:'исправный контакт'},motor:{label:'Электропривод оси',replacement:'совместимый привод'}} as const;
export type DrivePart=keyof typeof DRIVE_PARTS;
const parts=Object.keys(DRIVE_PARTS) as DrivePart[];
export type DriveMode='off'|'two'|'four';
export type DriveWork=DryAssemblyState<DrivePart,DriveMode>;
export type DriveAction=DryAssemblyAction<DrivePart,DriveMode>;
const assembly=dryAssembly<DrivePart,DriveMode>({parts,modes:{off:'Стенд остановлен.',two:'Запрос 2H.',four:'Запрос 4H.'},initial:'off',messages:{unsafe:'Останови стенд, сними щупы и отключи питание.',connected:'Разъём соединён.',disconnected:'Разъём отделён от цепи.',needDisconnect:'Сначала отдели узел от цепи.',removed:'Деталь снята.',needRemoved:'Сначала сними деталь.',replaced:'Совместимая деталь установлена.',reinstalled:'Прежняя деталь установлена.'}});
export const isDriveCase=(f:Fault|undefined)=>f==='hoverAxleFeedbackOpen';
export const isDrivePoint=(p:string)=>Object.hasOwn(DRIVE.points,p);
export const drivePointExposed=(s:GameState,p:string)=>isDrivePoint(p)&&!!s.driveWork&&!s.driveWork.removed&&!s.driveWork.unplugged&&!s.isolated&&s.mode==='V';
export const driveInitial=assembly.initial;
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
export const driveReduce=assembly.reduce;
export const validDriveWork=assembly.valid;
export const driveReady=(s:GameState)=>!!s.driveWork&&driveResolved(s.driveWork)&&!s.isolated&&!s.red&&!s.black&&!s.clampWire&&driveResult({...s.driveWork,mode:'two'},false).confirmed&&driveResult({...s.driveWork,mode:'four'},false).confirmed;
