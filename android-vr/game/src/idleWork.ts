import connectorScene from './data/dryConnectorScene.json';
import type {GameState,Fault,Point} from './model';
import {dryAssembly,type DryAssemblyState,type DryAssemblyAction} from './dryAssembly';

// Shared dry stepper assembly. The domain descriptor defines the winding
// topology and simulated mechanical output; these are never OEM pins.
export type IdlePart='actuator'|'tps';
export type IdleMode='off'|'idle'|'throttle'|'ratioA'|'ratioB';
export type IdleWork=DryAssemblyState<IdlePart,IdleMode>;
export type IdleAction=DryAssemblyAction<IdlePart,IdleMode>;
type Mode={mode:IdleMode;label:string;short:string;message:string};
type Profile={label:string;dialog:string;reference:string;source:string;sourceLabel:string;parts:Record<IdlePart,{label:string;replacement:string}>;points:Point[];modes:Mode[];unsafe:string;failure:string};
const profiles={
 idle:{label:'Регулятор холостого хода',dialog:'Дроссельный узел · РХХ и ДПДЗ',reference:'Шаговый регулятор меняет сечение обходного канала при закрытой заслонке. Две обмотки независимы; рисунок не OEM распиновка.',source:'https://www.manualslib.com/manual/1217000/Geely-Mr479q.html?page=190',sourceLabel:'Руководство Geely · РХХ',parts:{actuator:{label:'Регулятор ХХ',replacement:'совместимый регулятор ХХ'},tps:{label:'Датчик положения заслонки',replacement:'исправный ДПДЗ'}},points:['idleA1','idleA2','idleB1','idleB2'],modes:[{mode:'off',label:'Остановить двигатель',short:'Стоп',message:'Двигатель остановлен.'},{mode:'idle',label:'Отпустить педаль',short:'ХХ',message:'Педаль отпущена.'},{mode:'throttle',label:'Нажать педаль',short:'Педаль',message:'Педаль слегка нажата.'}],unsafe:'Останови двигатель, сними щупы и отключи питание.',failure:'Мотор не держит холостой ход. Собери узел, сними щупы и отпусти педаль.'},
 cvt:{label:'Шаговый привод CVT · макет',dialog:'RE0F10A · сухой макет привода',reference:'Четыре обмотки с общей точкой в условной модели. Команда шагов и фактическое отношение — независимые наблюдения, не распиновка или допуск Nissan.',source:'https://sinref.ru/avtomobili/Nissan/001_00_Nissan_qashkai_07_10_manual_english/585.htm',sourceLabel:'Nissan · TM-276–278',parts:{actuator:{label:'Шаговый привод макета',replacement:'исправный шаговый привод'},tps:{label:'Датчик частоты макета',replacement:'совместимый датчик'}},points:['cvtCoilA','cvtCoilB','cvtCoilC','cvtCoilD','cvtCommon'],modes:[{mode:'off',label:'Остановить архив',short:'Стоп',message:'Архив остановлен.'},{mode:'ratioA',label:'Архив A',short:'A',message:'Запрос положения A.'},{mode:'ratioB',label:'Архив B',short:'B',message:'Запрос положения B.'}],unsafe:'Останови архив, сними щупы и отключи питание.',failure:'Отношение не меняется по запросу. Собери узел, сними щупы и продолжай поиск.'}
} satisfies Record<string,Profile>;
export const isCvtCase=(f:Fault|undefined)=>f==='qashqaiCvtCoilOpen';
export const idleProfile=(f:Fault|undefined):Profile=>isCvtCase(f)?profiles.cvt:profiles.idle;
export const isIdleCase=(f:Fault|undefined)=>f==='geelyIdleStuck'||isCvtCase(f);
export const IDLE={...profiles.idle,position:connectorScene.service as [number,number,number],connector:connectorScene.connector as [number,number,number],points:{...connectorScene.idlePoints,...connectorScene.cvtPoints,...connectorScene.idlePowerPoints} as Record<'idleSupply'|'idleGround'|'idleA1'|'idleA2'|'idleB1'|'idleB2'|'cvtCoilA'|'cvtCoilB'|'cvtCoilC'|'cvtCoilD'|'cvtCommon',[number,number,number]>};
const assemblyFor=(p:Profile)=>dryAssembly<IdlePart,IdleMode>({parts:['actuator','tps'],modes:Object.fromEntries(p.modes.map(m=>[m.mode,m.message])) as Record<IdleMode,string>,initial:'off',messages:{unsafe:p.unsafe,disconnected:'Узел отделён от цепи.',connected:'Разъём соединён.',needDisconnect:'Сначала разъедини разъём.',removed:'Деталь снята.',needRemoved:'Сначала сними деталь.',replaced:'Совместимая деталь установлена.',reinstalled:'Прежняя деталь установлена.'}});
const assemblies={idle:assemblyFor(profiles.idle),cvt:assemblyFor(profiles.cvt)};
const assembly=(f:Fault|undefined)=>isCvtCase(f)?assemblies.cvt:assemblies.idle;
export const isIdlePoint=(point:string)=>Object.hasOwn(IDLE.points,point);
export const IDLE_POWER_POINTS=['idleSupply','idleGround'] as const;
export const idleMeterPoints=(f:Fault|undefined):Point[]=>isCvtCase(f)?idleProfile(f).points:[...idleProfile(f).points,...IDLE_POWER_POINTS];
// Separate driver supply and detached winding measurements, never a DC
// substitute for the pulsed winding drive or an OEM connector pinout.
export const idlePowerExposed=(s:Pick<GameState,'variant'|'idleWork'|'isolated'>)=>!isCvtCase(s.variant)&&!!s.idleWork&&!s.isolated&&!s.idleWork.unplugged&&!s.idleWork.removed;
export const idlePointExposed=(s:GameState,point:string)=>s.mode==='V'?idlePowerExposed(s)&&IDLE_POWER_POINTS.some(p=>p===point):idleProfile(s.variant).points.includes(point as Point)&&!!s.idleWork?.unplugged&&!!s.isolated&&s.mode==='ohm'&&!s.idleWork.removed;
export function idleVoltage(s:Pick<GameState,'variant'|'idleWork'|'isolated'>,red:Point,black:Point):number|null{
 if(!idlePowerExposed(s)||red===black||!IDLE_POWER_POINTS.some(p=>p===red)||!IDLE_POWER_POINTS.some(p=>p===black))return null;
 return red==='idleSupply'?12:-12;
}
export const idleMeterHint=(s:GameState)=>s.mode==='ohm'&&!s.isolated?'Ω: обесточь узел':s.mode==='ohm'&&!s.idleWork?.unplugged?'Ω: отдели разъём':s.mode==='V'&&!idlePowerExposed(s)?'V: собери и подай питание':'';

export const idleInitial=()=>assemblies.idle.initial();
export const idleResolved=(w:IdleWork)=>!w.removed&&!w.unplugged&&w.serviced.includes('actuator');
export function idleResult(w:IdleWork,isolated:boolean,f:Fault|undefined){
 const active=!isolated&&w.mode!=='off'&&!w.removed&&!w.unplugged;
 if(isCvtCase(f)){
  const requested=active&&w.mode==='ratioB',targetRatio=active?(requested ? .8 : 2):0;
  // Fictional archive: one failed coil prevents the change from position A.
  const actualRatio=active?(idleResolved(w)?targetRatio:2):0,confirmed=active&&actualRatio===targetRatio;
  return {active,requested,air:0,running:false,phase:!active?'stopped':confirmed?'ratio-ok':'ratio-mismatch',targetRatio,actualRatio,commandSteps:active?(requested?60:20):0};
 }
 const requested=active&&w.mode==='idle',open=idleResolved(w)&&requested;
 const bypass=open?65:8,air=!active?0:w.mode==='throttle'?100:bypass;
 return {active,requested,air,running:active&&air>=50,phase:!active?'stopped':air>=50?'running':'stall',targetRatio:0,actualRatio:0,commandSteps:0};
}
export function idleResistance(s:Pick<GameState,'idleWork'|'isolated'|'lights'|'variant'>,red:Point|null,black:Point|null):number|'OL'|null{
 const w=s.idleWork,p=idleProfile(s.variant);
 if(!w||!s.isolated||s.lights||!w.unplugged||w.removed||!red||!black||red===black||!p.points.includes(red)||!p.points.includes(black))return null;
 if(isCvtCase(s.variant)){
  if(!w.serviced.includes('actuator')&&(red==='cvtCoilB'||black==='cvtCoilB'))return 'OL';
  return red==='cvtCommon'||black==='cvtCommon'?8:16;
 }
 return red[4]===black[4]?53:'OL';
}
export const idleReduce=(w:IdleWork,a:IdleAction,safe:boolean,isolated:boolean,f:Fault)=>assembly(f).reduce(w,a,safe,isolated);
export const validIdleWork=(w:unknown,f:Fault):w is IdleWork=>assembly(f).valid(w);
export const idleReady=(s:GameState)=>!!s.idleWork&&idleResolved(s.idleWork)&&!s.isolated&&!s.red&&!s.black&&!s.clampWire&&(isCvtCase(s.variant)?(['ratioA','ratioB'] as const).every(mode=>idleResult({...s.idleWork!,mode},false,s.variant).phase==='ratio-ok'):s.idleWork.mode==='idle'&&idleResult(s.idleWork,false,s.variant).running);
