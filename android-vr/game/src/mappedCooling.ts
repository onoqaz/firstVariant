import data from './data/mappedCooling.json';
import {thermalStep,thermalValve} from './thermalBalance';
import type {GameState,Fault} from './model';
export const MAPPED={...data,position:data.position as [number,number,number]};
export type MappedPart=keyof typeof data.parts;
type Condition='open'|'conductive';
export type MappedTool='scanner'|'meter';
type Mode='idle'|'load';
export type MappedWork={heat:number;inlet:number;outlet:number;flow:number;stable:boolean;mode:Mode;engine:boolean;parts:Record<MappedPart,Condition>;removed:MappedPart|null;scannerHeld:boolean;scannerConnected:boolean;meterHeld:boolean;meterPoint:'circuit'|'part'|null};
export type MappedAction={type:'take'|'return'|'connect'|'disconnect';tool:MappedTool}|{type:'mode';mode:Mode}|{type:'cycle'|'cool'|'replace'|'reinstall'}|{type:'remove';part:MappedPart};
export const mappedParts=Object.keys(data.parts) as MappedPart[];
export const isMappedCase=(f:Fault)=>f==='mappedHeaterOpen';
export const mappedInitial=(fault:MappedPart|null='thermostat'):MappedWork=>({heat:data.ambient,inlet:data.ambient,outlet:data.ambient,flow:0,stable:false,mode:'idle',engine:false,parts:{thermostat:fault==='thermostat'?'open':'conductive',connector:fault==='connector'?'open':'conductive'},removed:null,scannerHeld:false,scannerConnected:false,meterHeld:false,meterPoint:null});
export const mappedTarget=(w:MappedWork)=>data[w.mode].target;
// The controller calls for additional wax heat only when needed in load mode.
export const mappedRequest=(w:MappedWork)=>w.engine&&w.mode==='load'&&w.heat>=mappedTarget(w)-8;
export const mappedCurrent=(w:MappedWork)=>mappedRequest(w)&&!w.removed&&mappedParts.every(p=>w.parts[p]==='conductive')?100:0;
export const mappedValve=(w:MappedWork)=>thermalValve(w.heat+data.waxBoost*mappedCurrent(w)/100,data.openingStart,data.openingFull);
export const mappedReading=(w:MappedWork)=>w.meterPoint==='part'&&w.removed?w.parts[w.removed]==='open'?'OL':'Цепь замкнута':w.meterPoint==='circuit'?mappedCurrent(w)+' %':'— —';
// A single modeled nominal resistance; it is illustrative, not a factory spec.
export const mappedPartOhms=(w:MappedWork)=>!w.removed||w.parts[w.removed]==='open'?null:w.removed==='thermostat'?data.heaterOhms:0;
export const mappedThermalReady=(w:MappedWork)=>w.engine&&w.mode==='load'&&w.stable&&Math.abs(w.heat-mappedTarget(w))<=data.tolerance&&w.flow>0&&!w.removed&&!w.meterPoint&&!w.scannerConnected;
export const mappedReady=(s:GameState)=>!!s.mappedWork&&s.lights&&mappedThermalReady(s.mappedWork)&&!s.isolated;
export const mappedStatus=(w:MappedWork)=>w.heat>=data.limit?'limit':!w.engine?'stopped':w.stable?(Math.abs(w.heat-mappedTarget(w))<=data.tolerance?'normal':'high'):'running';
export const mappedStatusText={limit:'Температурный предел · остановка',stopped:'Двигатель остановлен',running:'Двигатель работает',normal:'Температура в пределах цели',high:'Температура выше цели'};
export function mappedCrank(w:MappedWork,isolated:boolean){
 if(isolated||w.removed||!w.engine&&w.heat>=data.limit)return {state:w,message:'Собери макет, восстанови питание и дай двигателю остыть.'};
 const engine=!w.engine;return {state:{...w,engine,stable:false},message:engine?'Двигатель запущен.':'Двигатель остановлен.'};
}
export function mappedReduce(w:MappedWork,a:MappedAction,isolated:boolean):{state:MappedWork;message:string}{
 const reply=(message:string,state=w)=>({message,state});
 switch(a.type){
 case 'mode':return !w.engine?reply('Сначала запусти двигатель.'):reply(a.mode==='load'?'Выбрана условная нагрузка.':'Холостой ход.',{...w,mode:a.mode,stable:false});
 case 'cycle':{
  if(!w.engine||w.removed)return reply('Сначала запусти собранный двигатель.');
  let next={...w};
  for(let i=0;i<data.cycleSteps;i++){
   const t=thermalStep(next.heat,mappedValve(next),data[next.mode].input,data),stable=Math.abs(t.heat-next.heat)<=1&&t.flow>0;
   next={...next,...t,stable};
   if(t.heat>=data.limit){next={...next,engine:false,stable:false};break;}
  }
  return reply(next.heat>=data.limit?'Достигнут предел модели. Двигатель остановлен.':next.heat>mappedTarget(next)+data.tolerance?'Температура выше заданной под нагрузкой.':next.stable?'Тепловой режим стабилизировался.':'Тепловой цикл завершён.',next);
 }
 case 'cool':return w.engine||w.removed?reply('Останови двигатель и собери контур.'):reply('Модель остыла.',{...w,heat:data.ambient,inlet:data.ambient,outlet:data.ambient,flow:0,stable:false});
 case 'take':return a.tool==='scanner'?reply('Сканер взят.',{...w,scannerHeld:true}):reply('Мультиметр взят.',{...w,meterHeld:true});
 case 'return':return a.tool==='scanner'?(w.scannerConnected?reply('Отсоедини сканер.'):reply('Сканер убран.',{...w,scannerHeld:false})):(w.meterPoint?reply('Сними измеритель.'):reply('Мультиметр убран.',{...w,meterHeld:false}));
 case 'connect':return a.tool==='scanner'?(!w.scannerHeld||w.removed?reply('Возьми сканер и собери контур.'):reply('Сканер соединён с виртуальным каналом Simos.',{...w,scannerConnected:true})):(w.meterHeld?reply(w.removed?'Изолированная деталь на сухом адаптере.':'Измеритель тока подсоединён к виртуальной ветви.',{...w,meterPoint:w.removed?'part':'circuit'}):reply('Возьми мультиметр.'));
 case 'disconnect':return a.tool==='scanner'?reply('Сканер отсоединён.',{...w,scannerConnected:false}):reply('Измеритель снят.',{...w,meterPoint:null});
 case 'remove':return !isolated||w.engine||w.heat!==data.ambient||w.meterPoint||w.scannerConnected||w.removed||!mappedParts.includes(a.part)?reply('Останови и остуди модель, сними приборы, включи сервисный режим.'):reply('Компонент снят с сухого макета.',{...w,removed:a.part,stable:false});
 case 'replace':case 'reinstall':return !isolated||!w.removed||w.meterPoint?reply('Сними измеритель и работай на сухом макете.'):reply(a.type==='replace'?'Совместимый компонент установлен.':'Прежний компонент установлен.',{...w,parts:a.type==='replace'?{...w.parts,[w.removed]:'conductive'}:w.parts,removed:null,stable:false});
 }
 return reply('Действие недоступно.');
}
export const mappedResolved=(w:MappedWork)=>mappedParts.every(p=>w.parts[p]==='conductive')&&!w.removed;
export function validMappedWork(raw:unknown):raw is MappedWork{
 if(!raw||typeof raw!=='object')return false;const w=raw as MappedWork;
 return [w.heat,w.inlet,w.outlet].every(x=>Number.isFinite(x)&&x>=data.ambient&&x<=data.limit)&&Number.isFinite(w.flow)&&w.flow>=0&&w.flow<=1&&[w.stable,w.engine,w.scannerHeld,w.scannerConnected,w.meterHeld].every(x=>typeof x==='boolean')&&['idle','load'].includes(w.mode)&&!!w.parts&&Object.keys(w.parts).length===mappedParts.length&&mappedParts.every(p=>['open','conductive'].includes(w.parts[p]))&&(w.removed===null||mappedParts.includes(w.removed)&&!w.engine&&w.heat===data.ambient)&&(!w.scannerConnected||w.scannerHeld&&!w.removed)&&(w.meterPoint===null||w.meterHeld&&(w.meterPoint==='part'?!!w.removed:w.meterPoint==='circuit'&&!w.removed));
}
