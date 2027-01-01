import {dryAssembly,type DryAssemblyState,type DryAssemblyAction} from './dryAssembly';
// Safe dry board using invented 0/5V logic, no OEM pins and no real vehicle activation.
export const READY={label:'Учебный адаптер READY',dialog:'Сигналы перед READY · архив',position:[1.04,1.23,.58] as [number,number,number],
 points:{readyLamp:[1.04,.91,.78],readyInput:[1.04,.91,.50],readyReference:[1.04,.91,.22]} as Record<'readyLamp'|'readyInput'|'readyReference',[number,number,number]>,
 source:'https://www.jdmfsm.info/Auto/Japan/Toyota/Prius/XW20%20Prius%20%282003-2009%29/2008%20Prius%20NHW20%20Service%20Manual%20USA%20%28RM07X0U%29/rm07x0u/repair2/html/contents/rm000001tea003x.html'} as const;
export const READY_PARTS={contact:{label:'Контакт сигнала на адаптере',replacement:'совместимый контакт'},switch:{label:'Учебный переключатель педали',replacement:'совместимый переключатель'}} as const;
export type ReadyPart=keyof typeof READY_PARTS;
export type ReadyMode='off'|'brake'|'power';
export type ReadyWork=DryAssemblyState<ReadyPart,ReadyMode>;
export type ReadyAction=DryAssemblyAction<ReadyPart,ReadyMode>;
const assembly=dryAssembly<ReadyPart,ReadyMode>({parts:Object.keys(READY_PARTS) as ReadyPart[],initial:'off',
 modes:{off:'Учебный запрос снят.',brake:'В архиве нажатие педали. Сравни два независимых сигнала.',power:'В архиве запрос POWER при P и нажатой педали.'},
 messages:{unsafe:'Сними учебный запрос и щупы, обесточь адаптер.',connected:'Адаптер соединён.',disconnected:'Адаптер отделён от учебной цепи.',needDisconnect:'Сначала отдели адаптер от учебной цепи.',removed:'Учебная деталь снята.',needRemoved:'Сначала сними деталь.',replaced:'Совместимая учебная деталь установлена.',reinstalled:'Прежняя деталь установлена.'}});
export const readyInitial=assembly.initial,validReadyWork=assembly.valid,readyReduce=assembly.reduce;
export const readyResolved=(w:ReadyWork)=>assembly.closed(w)&&w.serviced.includes('contact');
export const isReadyCase=(f:string|undefined)=>f==='priusReadyBrakeSignal';
export const isReadyPoint=(p:string):p is keyof typeof READY.points=>Object.hasOwn(READY.points,p);
export function readyResult(w:ReadyWork,isolated:boolean){
 const supply=!isolated&&assembly.closed(w),brake=supply&&w.mode!=='off',lamp=brake,input=brake&&readyResolved(w),requested=supply&&w.mode==='power';
 return {supply,brake,lamp,input,requested,ready:requested&&input,engineRunning:false};
}
export function readyVoltage(w:ReadyWork|undefined,isolated:boolean,red:string,black:string):number|null{
 if(!w||!isReadyPoint(red)||!isReadyPoint(black)||red===black||!readyResult(w,isolated).supply)return null;
 const r=readyResult(w,isolated),p={readyLamp:r.lamp?5:0,readyInput:r.input?5:0,readyReference:0};
 return p[red]-p[black];
}
