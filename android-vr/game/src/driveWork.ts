import type {GameState,Fault,Point} from './model';
import {dryAssembly,type DryAssemblyAction,type DryAssemblyState} from './dryAssembly';

// Dry teaching assemblies; no live driveline operations or OEM pinouts.
const anchor=[1.04,1.23,.58] as [number,number,number];
const terminals=[[1.04,.91,.78],[1.04,.91,.50],[1.04,.91,.22]] as [number,number,number][];
export type DrivePart='feedback'|'motor';
export type DriveMode='off'|'two'|'four'|'six'|'reverse';
export type DriveWork=DryAssemblyState<DrivePart,DriveMode>;
export type DriveAction=DryAssemblyAction<DrivePart,DriveMode>;
type ModeProfile={mode:DriveMode;short:string;label:string;local:number;position:boolean;observation:string;phase:string};
type DriveProfile={label:string;dialog:string;position:[number,number,number];pointIds:[Point,Point,Point];serviceSource:string;sourceLabel:string;parts:Record<DrivePart,{label:string;short:string;replacement:string}>;modes:ModeProfile[];openInput:number;failure:string;reference:string};
const DRIVE_PROFILES={
 hover:{label:'Привод переднего моста',dialog:'Передний мост · исполнитель и контакт',position:anchor,pointIds:['driveFeedback','driveInput','driveGround'],serviceSource:'https://www.hover-club.ru/index.php?app=core&attach_id=159986&module=attach&s=d7f0d4c24610f75f7e710ce59a91e736&section=attach#page=21',sourceLabel:'GWM · архитектура привода',parts:{feedback:{label:'Контакт обратной связи',short:'Контакт',replacement:'исправный контакт'},motor:{label:'Электропривод оси',short:'Мотор',replacement:'совместимый привод'}},modes:[{mode:'two',short:'2H',label:'Запрос 2H',local:5,position:false,observation:'Муфта разомкнута',phase:'two'},{mode:'four',short:'4H',label:'Запрос 4H',local:0,position:true,observation:'Муфта перемещена к передней оси',phase:'four'}],openInput:5,failure:'Полный привод не подтверждён',reference:'Раздатка и передняя ось: отдельные исполнители и каналы подтверждения. Учебная схема, не распиновка.'},
 dsg:{label:'Макет хода вилки DSG',dialog:'DSG 02E · макет вилки 6/R',position:anchor,pointIds:['dsgFeedback','dsgInput','dsgGround'],serviceSource:'https://www.volkspage.net/technik/ssp/ssp/SSP_308.pdf#page=48',sourceLabel:'Volkswagen · SSP 308',parts:{feedback:{label:'Контакт учебного адаптера',short:'Контакт',replacement:'исправный контакт'},motor:{label:'Исполнитель макета вилки',short:'Привод',replacement:'совместимый привод макета'}},modes:[{mode:'six',short:'6',label:'Архив 6-й',local:4,position:true,observation:'Вилка в положении 6',phase:'six'},{mode:'reverse',short:'R',label:'Архив заднего хода',local:1,position:false,observation:'Вилка в положении R',phase:'reverse'}],openInput:2.5,failure:'Положение вилки не подтверждено',reference:'G489 следит за ходом вилки 6/R: шестая относится к K2, задняя к K1. Запрос, движение и подтверждение — разные наблюдения. Сухой макет, не распиновка.'},
} satisfies Record<string,DriveProfile>;
export const isDsgCase=(f:Fault|undefined)=>f==='dsgTravelContactOpen';
export const driveProfile=(f:Fault|undefined):DriveProfile=>isDsgCase(f)?DRIVE_PROFILES.dsg:DRIVE_PROFILES.hover;
const positions=(p:DriveProfile)=>Object.fromEntries(p.pointIds.map((id,i)=>[id,terminals[i]]));
export const DRIVE={...DRIVE_PROFILES.hover,points:{...positions(DRIVE_PROFILES.hover),...positions(DRIVE_PROFILES.dsg)} as Record<'driveFeedback'|'driveInput'|'driveGround'|'dsgFeedback'|'dsgInput'|'dsgGround',[number,number,number]>};
const parts=['feedback','motor'] as const;
const makeAssembly=(p:DriveProfile)=>dryAssembly<DrivePart,DriveMode>({parts,modes:Object.fromEntries([['off','Стенд остановлен.'],...p.modes.map(m=>[m.mode,m.label+'.'])]) as Record<DriveMode,string>,initial:'off',messages:{unsafe:'Останови стенд, сними щупы и отключи питание.',connected:'Разъём соединён.',disconnected:'Разъём отделён от цепи.',needDisconnect:'Сначала отдели узел от цепи.',removed:'Деталь снята.',needRemoved:'Сначала сними деталь.',replaced:'Совместимая деталь установлена.',reinstalled:'Прежняя деталь установлена.'}});
const assemblies={hover:makeAssembly(DRIVE_PROFILES.hover),dsg:makeAssembly(DRIVE_PROFILES.dsg)};
const assemblyFor=(f:Fault|undefined)=>isDsgCase(f)?assemblies.dsg:assemblies.hover;
export const isDriveCase=(f:Fault|undefined)=>f==='hoverAxleFeedbackOpen'||isDsgCase(f);
export const isDrivePoint=(p:string)=>Object.hasOwn(DRIVE.points,p);
export const drivePointExposed=(s:GameState,p:string)=>driveProfile(s.variant).pointIds.includes(p as Point)&&!!s.driveWork&&!s.driveWork.removed&&!s.driveWork.unplugged&&!s.isolated&&s.mode==='V';
export const driveInitial=()=>assemblies.hover.initial();
export const driveResolved=(w:DriveWork)=>!w.removed&&!w.unplugged&&w.serviced.includes('feedback');
export function driveResult(w:DriveWork,isolated:boolean,f:Fault|undefined){
 const p=driveProfile(f),m=p.modes.find(x=>x.mode===w.mode);
 const active=!isolated&&!w.removed&&!w.unplugged&&!!m;
 const requested=active&&!!m?.position,axle=requested;
 const local=active?m!.local:0,input=active?(driveResolved(w)?local:p.openInput):0;
 const confirmed=active&&input===local;
 return {active,requested,axle,local,input,confirmed,observation:active?m!.observation:'Стенд остановлен',command:active?m!.label:'',phase:!active?'off':confirmed?m!.phase:'unconfirmed'};
}
export function driveVoltage(s:Pick<GameState,'driveWork'|'isolated'|'variant'>,red:Point,black:Point):number|null{
 const w=s.driveWork;if(!w||!driveResult(w,!!s.isolated,s.variant).active)return null;
 const r=driveResult(w,false,s.variant),points=driveProfile(s.variant).pointIds,p=new Map<Point,number>([[points[0],r.local],[points[1],r.input],[points[2],0]]);
 return !p.has(red)||!p.has(black)?null:Math.round((p.get(red)!-p.get(black)!)*100)/100;
}
export const driveReduce=(w:DriveWork,a:DriveAction,safe:boolean,isolated:boolean,f:Fault)=>assemblyFor(f).reduce(w,a,safe,isolated);
export const validDriveWork=(w:unknown,f:Fault):w is DriveWork=>assemblyFor(f).valid(w);
export const driveReady=(s:GameState)=>!!s.driveWork&&driveResolved(s.driveWork)&&!s.isolated&&!s.red&&!s.black&&!s.clampWire&&driveProfile(s.variant).modes.every(m=>driveResult({...s.driveWork!,mode:m.mode},false,s.variant).confirmed);
export function driveStatus(r:ReturnType<typeof driveResult>,f:Fault){
 return isDsgCase(f)?!r.active?'Архив остановлен':r.confirmed?'Положение подтверждено':'Нет подтверждения':r.phase==='four'?'4WD · горит':r.phase==='unconfirmed'?'4WD · мигает':r.phase==='two'?'4WD · погашен':'Стенд остановлен';
}
