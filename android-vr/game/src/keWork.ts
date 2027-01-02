import profile from './data/keService.json';
import type {Fault,GameState} from './model';
export const KE_SERVICE={...profile,position:profile.position as [number,number,number]};
export type KePart=keyof typeof profile.parts;
type Condition='sealed'|'leak';
export type KeWork={parts:Record<KePart,Condition>;temperature:'cold'|'warm';charged:boolean;soak:number;engine:'stopped'|'running'|'no-start';held:boolean;connected:boolean;removed:KePart|null;hotRestart:boolean};
// A vehicle supplies engine state rather than owning a second ignition truth.
export type KeComponents=Omit<KeWork,'engine'|'hotRestart'>;
export const keComponents=({engine:_engine,hotRestart:_hotRestart,...state}:KeWork):KeComponents=>state;
export const keHotRequest=(w:KeComponents)=>w.temperature==='warm'&&w.soak>=profile.soakUnits;
export const keStartAllowed=(w:KeComponents)=>!w.removed&&(!keHotRequest(w)||keResidual(w)>=profile.warmMinimum);
export type KeAction={type:'take'|'return'|'attach'|'detach'|'warm'|'cool'|'soak'|'replace'|'reinstall'}|{type:'remove';part:KePart};
export const keParts=Object.keys(profile.parts) as KePart[];
export const isKeCase=(f:Fault)=>f==='keRetention';
export const keInitial=(fault:KePart|null='accumulator'):KeWork=>({parts:{accumulator:fault==='accumulator'?'leak':'sealed',checkValve:fault==='checkValve'?'leak':'sealed'},temperature:'warm',charged:true,soak:profile.soakUnits,engine:'stopped',held:false,connected:false,removed:null,hotRestart:false});
// Indices are dimensionless and fictional. Running supply and stored pressure
// are separate: the latter decays after shutdown through independent loss paths.
export function keResidual(w:KeComponents,soak=w.soak){
 if(!w.charged||w.removed)return 0;
 const loss=profile.baselineLoss+keParts.reduce((n,part)=>n+(w.parts[part]==='leak'?profile.parts[part].loss:0),0);
 return Math.round(profile.residualInitial*Math.exp(-loss*soak));
}
// The dry adapter supplies a standardized virtual charge to one removed
// component. The observation separates its retention from common system decay.
export const kePressure=(w:KeWork)=>w.removed?Math.round(profile.residualInitial*Math.exp(-(profile.baselineLoss+(w.parts[w.removed]==='leak'?profile.parts[w.removed].loss:0))*profile.soakUnits)):w.engine==='running'?profile.workingIndex:keResidual(w);
export const keResolved=(w:KeComponents)=>!w.removed&&keResidual({...w,charged:true},profile.soakUnits)>=profile.warmMinimum;
export const keReady=(s:GameState)=>!!s.keWork&&s.keWork.engine==='running'&&s.keWork.hotRestart&&keResolved(s.keWork)&&!s.keWork.connected&&!s.keWork.removed&&!s.isolated&&s.lights;
export const keResultText={stopped:'Двигатель остановлен',running:'Двигатель работает ровно','no-start':'Горячий пуск не удался'};
export function keCrank(w:KeWork,isolated:boolean){
 const reply=(message:string,state=w)=>({message,state});
 if(isolated||w.removed)return reply('Собери сухой стенд и восстанови питание.');
 if(w.engine==='running')return reply('Двигатель остановлен.',{...w,engine:'stopped',soak:0,charged:true});
 const hot=keHotRequest(w);
 if(!keStartAllowed(w))return reply('Горячий пуск не удался; мотор не заработал.',{...w,engine:'no-start',hotRestart:false});
 return reply(hot?'Горячий пуск удался.':'Двигатель запустился.',{...w,engine:'running',charged:true,soak:0,hotRestart:hot});
}
export function keReduce(w:KeWork,a:KeAction,isolated:boolean){
 const reply=(message:string,state=w)=>({message,state});
 switch(a.type){
 case 'take':return reply('Манометр взят.',{...w,held:true});
 case 'return':return w.connected?reply('Сначала сними манометр со стенда.'):reply('Манометр убран.',{...w,held:false});
 case 'attach':return !w.held?reply('Возьми манометр.'):reply('Манометр подключён к виртуальному каналу.',{...w,connected:true});
 case 'detach':return reply('Манометр снят.',{...w,connected:false});
 case 'warm':return w.engine!=='running'?reply('Для прогрева запусти двигатель.'):reply('Двигатель прогрет (игровой цикл).',{...w,temperature:'warm'});
 case 'cool':return w.engine==='running'||w.removed?reply('Останови мотор и собери стенд.'):reply('Мотор остыл (игровой цикл).',{...w,temperature:'cold',engine:'stopped',hotRestart:false});
 case 'soak':return w.engine==='running'||w.temperature!=='warm'||!w.charged||w.removed?reply('Нужен прогретый остановленный двигатель после работы.'):reply('Тёплая стоянка завершена.',{...w,soak:profile.soakUnits,engine:'stopped',hotRestart:false});
 case 'remove':{
  if(!isolated||w.engine==='running'||w.connected)return reply('Останови двигатель, сними манометр и переведи сухой стенд в сервисный режим.');
  if(w.removed||!keParts.includes(a.part))return reply('Сначала установи снятый компонент.');
  return reply('Компонент снят с сухого макета.',{...w,removed:a.part,engine:'stopped',charged:false,soak:0,hotRestart:false});
 }
 case 'replace':case 'reinstall':{
  if(!isolated||!w.removed||w.connected)return reply('Сними манометр и работай со снятым компонентом сухого макета.');
  const parts=a.type==='replace'?{...w.parts,[w.removed]:'sealed' as const}:w.parts;
  return reply(a.type==='replace'?'Совместимая деталь установлена, макет собран.':'Прежняя деталь установлена, макет собран.',{...w,parts,removed:null,hotRestart:false});
 }
 }
 return reply('Работа с этим компонентом недоступна.');
}
export function validKeWork(w:unknown):w is KeWork{
 if(!w||typeof w!=='object')return false;
 const x=w as KeWork;
 return !!x.parts&&Object.keys(x.parts).length===keParts.length&&keParts.every(p=>['sealed','leak'].includes(x.parts[p]))&&['cold','warm'].includes(x.temperature)&&['stopped','running','no-start'].includes(x.engine)&&[x.charged,x.held,x.connected,x.hotRestart].every(v=>typeof v==='boolean')&&[0,profile.soakUnits].includes(x.soak)&&(x.removed===null||keParts.includes(x.removed))&&(!x.connected||x.held)&&(!x.removed||!x.charged&&x.engine==='stopped')&&(!x.hotRestart||keResolved(x));
}
