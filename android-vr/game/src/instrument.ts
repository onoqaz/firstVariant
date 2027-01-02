import {isGdiCase,isDpfCase,gdiVoltage} from './gdiWork';
import {isReadyCase,readyVoltage} from './readyWork';
import {isDriveCase,driveVoltage,driveProfile} from './driveWork';
import {isFanCase,fanVoltage} from './fanWork';
import {isIdleCase,isCvtCase,idleResistance,idleMeterPoints,idleVoltage} from './idleWork';
import {isVvtCase,vvtResistance,vvtVoltage} from './vvtWork';
import {starterCircuit} from './starterCircuit';
import {inFamily} from './data/orderCatalog';
import {isTiming,trimFixture} from './engineEvidenceModel';
// All instruments operate on fictional, labeled teaching terminals, not real pinouts.
// DC and AC voltage use two probes; current uses an isolated virtual clamp on a conductor.
import {generatorUpgradeResult} from './generatorUpgrade';
import {chargeFixture} from './chargeModel';
import {bodyFixture} from './bodyModel';
import {SLEEP_BRANCHES,sleepFixture,sleepValue,type SleepBranch} from './sleepModel';
import {isNtc,ntcFixture,ntcMeterKind} from './ntcModel';
import {sensorFixture,type SensorKind} from './sensorModel';
import {RELAY_COMPONENT_POINTS} from './relayWork';
import type {GameState,Fault,Point} from './model';
export const EXTRA_POINTS={...RELAY_COMPONENT_POINTS,generatorPlus:'Генератор B+',generatorCase:'Корпус генератора (31)',doorFeed:'Питание до жгута',doorMotorPlus:'Привод +',doorMotorMinus:'Привод −',sleepBodyIn:'F-B вход',sleepBodyOut:'F-B выход',sleepAudioIn:'F-A вход',sleepAudioOut:'F-A выход',sleepComfortIn:'F-C вход',sleepComfortOut:'F-C выход',sensorRefSource:'Источник опоры',sensorRefA:'Опора A',sensorRefB:'Опора B',sensorGndA:'Масса A',sensorGndB:'Масса B',sensorASignal:'Сигнал A у датчика',sensorAInput:'Вход A',sensorBSignal:'Сигнал B у датчика',sensorBInput:'Вход B',ntcSupply:'Источник опоры ECT',ntcInput:'Вход ECT',ntcReturn:'Сигнальная масса ECT',ntcGround:'Опорная масса ЭБУ',ntcPin1:'Вывод 1 NTC',ntcPin2:'Вывод 2 NTC',scopeSource:'Источник сигнала',scopeReceived:'Сигнал после соединения',scopeGround:'Опорная масса',trimSource:'Источник 12 В',trimFeed:'Вход нагрузки подачи',trimGround:'Масса нагрузки подачи',timingTdc:'Адаптер ВМТ сжатия',timingSpark:'Адаптер события искры',timingGround:'Опорная масса архива',dpfSupply:'G450 · опора',dpfSignal:'G450 · сигнал',dpfGround:'G450 · сигнальная масса',gdiFeedBefore:'Питание насоса до контакта',gdiFeedAfter:'Питание насоса после контакта',gdiPumpGround:'Масса насоса подачи',readyLamp:'Адаптер · лампа',readyInput:'Адаптер · вход',readyReference:'Адаптер · опора',driveFeedback:'Ось · сигнал положения',driveInput:'Ось · вход BCM',driveGround:'Ось · масса',dsgFeedback:'G489 · макет сигнала',dsgInput:'G489 · вход макета',dsgGround:'G489 · опора макета',fanLowIn:'J70 · питание',fanLowOut:'J70 · выход',fanHighOut:'J69 · выход',fanGround:'Вентилятор · масса',idleSupply:'Драйвер РХХ · +12 В',idleGround:'Драйвер РХХ · масса',idleA1:'РХХ · A1',idleA2:'РХХ · A2',idleB1:'РХХ · B1',idleB2:'РХХ · B2',cvtCoilA:'CVT · A',cvtCoilB:'CVT · B',cvtCoilC:'CVT · C',cvtCoilD:'CVT · D',cvtCommon:'CVT · N',vvtSupply:'Питание клапана VVT',vvtControl:'Управление клапаном VVT',vvtCoil1:'Вывод обмотки 1',vvtCoil2:'Вывод обмотки 2'} as const;
export type ExtraPoint=keyof typeof EXTRA_POINTS;
export const WIRES={starterCable:'Силовой провод стартера',lampWire:'Провод правой фары',motorWire:'Отдельный провод привода',motorPair:'Оба провода привода',batteryCable:'Один провод АКБ',generatorCable:'Выходной провод генератора',sleepBodyWire:'Ветвь кузова',sleepAudioWire:'Ветвь аудио',sleepComfortWire:'Ветвь комфорта'} as const;
export type ClampWire=keyof typeof WIRES;
export type ClampDirection=1|-1;
export type ClampSetup=Readonly<{zeroed:boolean;direction:ClampDirection}>;
export const freshClamp=():ClampSetup=>({zeroed:false,direction:1});
// Existing v1 sessions without this optional field used an ideal auto-zeroed head.
export const clampSetupFor=(s:{clampSetup?:ClampSetup}):ClampSetup=>s.clampSetup||{zeroed:true,direction:1};
export const validClampSetup=(value:unknown):value is ClampSetup=>!!value&&typeof value==='object'&&'zeroed' in value&&typeof value.zeroed==='boolean'&&'direction' in value&&(value.direction===1||value.direction===-1);
export type InstrumentMode='off'|'V'|'AC'|'mV'|'clamp'|'ohm';
export const INSTRUMENT_MODE_LABELS:Readonly<Record<InstrumentMode,string>>={V:'V⎓',AC:'V~',mV:'mV',ohm:'Ω',clamp:'Клещи DC',off:'Выкл.'};
export type InstrumentUnit='В'|'В AC'|'мВ'|'А'|'мА'|'Ω';
// Capability boundary: a measuring tool sees only circuit state, probe selection
// and two read-only simulation queries; it cannot reach XP, save or NPC state.
export type InstrumentCircuitState=Readonly<Pick<GameState,'variant'|'repaired'|'lights'|'isolated'|'chargeMode'|'generatorUpgradeWork'|'doorPosition'|'sleepMinutes'|'sleepWork'|'ntcTemp'|'ntcUnplugged'|'sensorMode'|'readyWork'|'driveWork'|'fanWork'|'idleWork'|'vvtWork'|'gdiWork'>> & {readonly trim?:Readonly<Pick<NonNullable<GameState['trim']>,'mode'>>};
export type MeterReadState=InstrumentCircuitState&Readonly<Pick<GameState,'tool'|'mode'|'red'|'black'|'clampWire'|'clampSetup'>>;
export interface CircuitReadPort {classicVoltage(red:Point,black:Point):number;lampVoltage():number;lampCurrent?():number|undefined;relayResistance?(red:Point,black:Point):number|null}
export type InstrumentReading={mode:Exclude<InstrumentMode,'off'>;red:Point|null;black:Point|null;wire:ClampWire|null;value:number;unit:InstrumentUnit;context:string;afterRepair:boolean;clampDirection?:ClampDirection};
export const isCharge=(f:Fault)=>inFamily(f,'charge');
const isGeneratorUpgrade=(f:Fault)=>inFamily(f,'generator-upgrade');
export const isBody=(f:Fault)=>inFamily(f,'body');
export const isSleep=(f:Fault)=>inFamily(f,'sleep');
export const isSensor=(f:Fault)=>inFamily(f,'sensor');
export const isStarter=(f:Fault):f is 'battery'|'starterSupply'|'starterGround'=>inFamily(f,'starter');
export const isRelay=(f:Fault)=>inFamily(f,'relay');
export const isTrimCase=(f:Fault):f is 'intakeLeak'|'fuelSupply'=>inFamily(f,'mixture');
export const isSpecialMeter=(f:Fault)=>isTrimCase(f)||isCharge(f)||isGeneratorUpgrade(f)||isBody(f)||isSleep(f)||isSensor(f)||isNtc(f)||isReadyCase(f)||isDriveCase(f)||isFanCase(f)||isIdleCase(f)||isVvtCase(f)||isGdiCase(f);
export const noMeter=(f:Fault)=>inFamily(f,'signal')||inFamily(f,'timing')||inFamily(f,'ignition')||inFamily(f,'injector')||inFamily(f,'ke')||inFamily(f,'ckp')||inFamily(f,'transmission-signal')||inFamily(f,'sequential-ignition')||inFamily(f,'charging-signal')||inFamily(f,'mapped-cooling')||inFamily(f,'ignition-upgrade');
export const SLEEP_POINTS:Record<SleepBranch,[ExtraPoint,ExtraPoint]>={body:['sleepBodyIn','sleepBodyOut'],audio:['sleepAudioIn','sleepAudioOut'],comfort:['sleepComfortIn','sleepComfortOut']};
export const SENSOR_POINTS:Record<Exclude<SensorKind,'scan'>,ExtraPoint[]>={reference:['sensorRefSource','sensorRefA','sensorRefB'],ground:['sensorGndA','sensorGndB'],signalA:['sensorASignal','sensorAInput'],signalB:['sensorBSignal','sensorBInput']};
export function meterPoints(f:Fault):Point[]{
 if(noMeter(f))return [];
 if(isDpfCase(f))return ['batteryMinus','dpfSupply','dpfSignal','dpfGround'];
 if(isGdiCase(f))return ['batteryMinus','gdiFeedBefore','gdiFeedAfter','gdiPumpGround'];
 if(isReadyCase(f))return ['readyLamp','readyInput','readyReference'];
 if(isDriveCase(f))return driveProfile(f).pointIds;
 if(isFanCase(f))return ['fanLowIn','fanLowOut','fanHighOut','fanGround'];
 if(isIdleCase(f))return idleMeterPoints(f);
 if(isVvtCase(f))return ['batteryMinus','vvtSupply','vvtControl','vvtCoil1','vvtCoil2'];
 if(isTrimCase(f))return ['trimSource','trimFeed','trimGround'];
 if(isCharge(f)||isGeneratorUpgrade(f))return ['batteryPlus','batteryMinus','generatorPlus','generatorCase'];
 if(isBody(f))return ['batteryPlus','batteryMinus','doorFeed','doorMotorPlus','doorMotorMinus'];
 if(isSleep(f))return ['batteryPlus','batteryMinus',...SLEEP_BRANCHES.flatMap(b=>SLEEP_POINTS[b])];
 if(isNtc(f))return ['ntcSupply','ntcInput','ntcReturn','ntcGround','ntcPin1','ntcPin2'];
 if(isSensor(f))return ['batteryMinus',...Object.values(SENSOR_POINTS).flat()];
 if(isStarter(f))return ['batteryPlus','batteryMinus','starterPlus','starterMinus'];
 if(isRelay(f))return ['batteryPlus','batteryMinus','fuseIn','fuseOut','lampPlus','lampMinus','relayIn','relayOut','relayCoil','relayReturn',...Object.keys(RELAY_COMPONENT_POINTS) as (keyof typeof RELAY_COMPONENT_POINTS)[]];
 return ['batteryPlus','batteryMinus','fuseIn','fuseOut','lampPlus','lampMinus'];
}
export function clampWires(f:Fault):ClampWire[]{
 if(isGeneratorUpgrade(f))return ['generatorCable','batteryCable'];
 if(noMeter(f)||isTrimCase(f)||isCharge(f)||isSensor(f)||isNtc(f)||isReadyCase(f)||isDriveCase(f)||isFanCase(f)||isIdleCase(f)||isVvtCase(f)||isGdiCase(f))return [];
 if(isBody(f))return ['motorWire','motorPair'];
 if(isSleep(f))return ['batteryCable','sleepBodyWire','sleepAudioWire','sleepComfortWire'];
 return isStarter(f)?['starterCable']:['lampWire'];
}
export const clampHead=(f:Fault)=>isSleep(f)?'DC · малые токи (мА)':'DC · ток нагрузки (А)';
export function meterModes(f:Fault):InstrumentMode[]{
 if(noMeter(f))return ['off'];
 if(isIdleCase(f))return isCvtCase(f)?['ohm','off']:['V','ohm','off'];
 return ['V',...((isNtc(f)||isVvtCase(f)||isRelay(f)||f==='fuse')?['ohm' as const]:[]),...(isCharge(f)?['AC' as const]:[]),...(isSleep(f)?['mV' as const]:[]),...(clampWires(f).length?['clamp' as const]:[]),'off'];
}
export const pairPoints=(red:Point|null,black:Point|null,a:Point,b:Point)=>red===a&&black===b||red===b&&black===a;
const round=(n:number,d:number)=>Math.round(n*10**d)/10**d;
export function specialVoltage(s:InstrumentCircuitState,red:Point,black:Point,mode:InstrumentMode):number|null{
 if(!meterPoints(s.variant).includes(red)||!meterPoints(s.variant).includes(black)||!['V','AC','mV'].includes(mode))return null;
 if(mode==='AC'&&!isCharge(s.variant))return null;
 if(mode==='mV'&&!isSleep(s.variant))return null;
 if(isGdiCase(s.variant))return mode==='V'?gdiVoltage(s,red,black):null;
 if(isReadyCase(s.variant))return mode==='V'?readyVoltage(s.readyWork,!!s.isolated,red,black):null;
 if(isDriveCase(s.variant))return mode==='V'?driveVoltage(s,red,black):null;
 if(isFanCase(s.variant))return mode==='V'?fanVoltage(s,red,black):null;
 if(isIdleCase(s.variant))return mode==='V'?idleVoltage(s,red,black):null;
 if(isVvtCase(s.variant))return mode==='V'?vvtVoltage(s,red,black):null;
 if(s.isolated)return 0;
 let potentials:Partial<Record<Point,number>>={};
 if(isTrimCase(s.variant)){const f=trimFixture(s.variant,s.repaired,s.trim?.mode||'idle');potentials={trimSource:f.supply,trimFeed:s.lights?f.feed:f.supply,trimGround:f.ground};}
 else if(s.variant==='chargeControl'||s.variant==='chargeRipple'){
  const f=chargeFixture(s.variant,s.repaired,s.chargeMode||'off');
  if(mode==='AC'){const positive=(p:Point)=>p==='batteryPlus'||p==='generatorPlus';return positive(red)!==positive(black)?f.ripple:0;}
  potentials={batteryPlus:f.battery,batteryMinus:0,generatorPlus:f.generator,generatorCase:0};
 }else if(isGeneratorUpgrade(s.variant)){
  const f=generatorUpgradeResult(s);potentials={batteryPlus:f.battery,batteryMinus:0,generatorPlus:f.generator,generatorCase:0};
 }else if(s.variant==='doorHarness'||s.variant==='windowJam'){
  const f=bodyFixture(s.variant,s.repaired,s.doorPosition||'A',s.lights);
  potentials={batteryPlus:12.4,batteryMinus:0,doorFeed:s.lights?12.4:0,doorMotorPlus:f.voltage,doorMotorMinus:0};
 }else if(s.variant==='sleepLeak'||s.variant==='awakeModule'){
  potentials={batteryPlus:12.4,batteryMinus:0};
  for(const branch of SLEEP_BRANCHES){const [a,b]=SLEEP_POINTS[branch];potentials[a]=12.4;potentials[b]=12.4-sleepValue(s.variant,s.repaired,s.sleepMinutes||0,'fuse',branch,s.sleepWork?.fusesOut)/1000;}
 }else if(isNtc(s.variant)){
  const f=ntcFixture(s.variant,s.repaired,s.ntcTemp||20);
  const on=s.lights&&!s.ntcUnplugged;
  potentials={ntcSupply:s.lights?f.source:0,ntcInput:on?f.signal:0,ntcReturn:on?f.return:0,ntcGround:0,ntcPin1:on?f.signal:0,ntcPin2:on?f.return:0};
 }else if(s.variant==='sensorSignal'||s.variant==='sharedReference'){
  const f=sensorFixture(s.variant,s.repaired,s.sensorMode||'A');potentials={batteryMinus:0};
  for(const [kind,points] of Object.entries(SENSOR_POINTS) as [Exclude<SensorKind,'scan'>,ExtraPoint[]][])points.forEach((point,i)=>potentials[point]=s.lights?f[kind][i]:0);
 }else return null;
 if(potentials[red]===undefined||potentials[black]===undefined)return null;
 const diff=potentials[red]!-potentials[black]!;
 return mode==='mV'?round(diff*1000,3):round(diff,2);
}
export function clampReading(s:InstrumentCircuitState,wire:ClampWire,legacyLampVoltage?:number):{value:number;unit:'А'|'мА'}|null{
 if(!clampWires(s.variant).includes(wire))return null;
 if(s.variant==='sleepLeak'||s.variant==='awakeModule'){
  if(s.isolated)return {value:0,unit:'мА'};
  const f=sleepFixture(s.variant,s.repaired,s.sleepMinutes||0,s.sleepWork?.fusesOut);const branches={sleepBodyWire:'body',sleepAudioWire:'audio',sleepComfortWire:'comfort'} as const;
  return {value:wire==='batteryCable'?f.total:wire in branches?f.currents[branches[wire as keyof typeof branches]]:0,unit:'мА'};
 }
 if(isRelay(s.variant))return {value:round(Math.abs(legacyLampVoltage||0)/3,2),unit:'А'};
 if(s.isolated||!s.lights)return {value:0,unit:'А'};
 if(isGeneratorUpgrade(s.variant)){const f=generatorUpgradeResult(s);return {value:wire==='generatorCable'?f.output:f.net,unit:'А'};}
 if(s.variant==='doorHarness'||s.variant==='windowJam')return {value:wire==='motorPair'?0:bodyFixture(s.variant,s.repaired,s.doorPosition||'A',true).current,unit:'А'};
 if(isStarter(s.variant)){
  return {value:round(starterCircuit(s.repaired?undefined:s.variant,true).current,2),unit:'А'};
 }
 return {value:round(Math.abs(legacyLampVoltage||0)/3,2),unit:'А'};
}
export function readMeter(s:MeterReadState,port:Readonly<CircuitReadPort>):{value:number;unit:InstrumentUnit}|null{
 if(!s.tool||s.mode==='off')return null;
 if(s.mode==='clamp'){
  const setup=clampSetupFor(s);if(!setup.zeroed||!s.clampWire)return null;
  const current=s.clampWire==='lampWire'?port.lampCurrent?.():undefined;
  const reading=current===undefined?clampReading(s,s.clampWire,port.lampVoltage()):{value:round(current,2),unit:'А' as const};
  return reading?{...reading,value:reading.value===0?0:reading.value*setup.direction}:null;
 }
 if(!s.red||!s.black||!meterPoints(s.variant).includes(s.red)||!meterPoints(s.variant).includes(s.black))return null;
 if(s.mode==='ohm'){
  if(isIdleCase(s.variant)){const v=idleResistance(s,s.red,s.black);return typeof v==='number'?{value:v,unit:'Ω'}:null;}
  if(isVvtCase(s.variant)){const v=vvtResistance(s,s.red,s.black);return typeof v==='number'?{value:v,unit:'Ω'}:null;}
  if(isRelay(s.variant)){const value=s.isolated&&!s.lights?port.relayResistance?.(s.red,s.black)??null:null;return value===null?null:{value,unit:'Ω'};}
  if(!isNtc(s.variant)||ntcMeterKind(s)!=='resistance')return null;
  return {value:ntcFixture(s.variant,s.repaired,s.ntcTemp||20).resistance,unit:'Ω'};
 }
 const value=isSpecialMeter(s.variant)?specialVoltage(s,s.red,s.black,s.mode):s.mode==='V'?port.classicVoltage(s.red,s.black):null;
 return value===null?null:{value,unit:s.mode==='AC'?'В AC':s.mode==='mV'?'мВ':'В'};
}
export function instrumentContext(s:InstrumentCircuitState):string{
 return isReadyCase(s.variant)?'ready:'+(s.readyWork?.mode||'off')+':'+(s.readyWork?.unplugged?'disconnected':'connected'):isDriveCase(s.variant)?'drive:'+(s.driveWork?.mode||'off')+':'+(s.driveWork?.unplugged?'disconnected':'connected'):isFanCase(s.variant)?'fan:'+(s.fanWork?.mode||'off')+':'+(s.fanWork?.unplugged?'disconnected':'connected'):isIdleCase(s.variant)?'idle:'+(s.idleWork?.mode||'off')+':'+(s.idleWork?.unplugged?'disconnected':'connected'):isGdiCase(s.variant)?'gdi:'+(s.gdiWork?.mode||'off')+':'+(s.gdiWork?.unplugged?'disconnected':'connected'):isVvtCase(s.variant)?'vvt:'+(s.vvtWork?.mode||'off')+':'+(s.vvtWork?.unplugged?'disconnected':'connected'):isTrimCase(s.variant)?'trim:'+(s.trim?.mode||'idle')+':'+(s.lights?'on':'off'):isNtc(s.variant)?'ntc:'+(s.ntcTemp||20)+':'+(s.lights?'on':'off')+':'+(s.ntcUnplugged?'disconnected':'connected'):isGeneratorUpgrade(s.variant)?'generator-upgrade:'+(s.chargeMode||'off'):isCharge(s.variant)?'charge:'+(s.chargeMode||'off'):isBody(s.variant)?'door:'+(s.doorPosition||'A')+':'+(s.lights?'on':'off'):isSleep(s.variant)?'sleep:'+(s.sleepMinutes||0)+':'+(s.sleepWork?.fusesOut.join(',')||'all'):isSensor(s.variant)?'sensor:'+(s.sensorMode||'A')+':'+(s.lights?'on':'off'):'circuit:'+(s.lights?'load':'off');
}
export function instrumentLatest(records:InstrumentReading[]):InstrumentReading[]{
 const map=new Map<string,InstrumentReading>();for(const r of records)map.set([r.mode,r.red,r.black,r.wire,r.context,r.afterRepair,r.mode==='clamp'?(r.clampDirection??1):''].join(':'),r);return [...map.values()].slice(-160);
}
export function validInstrumentRecord(r:InstrumentReading):boolean{
 return !!r&&['V','AC','mV','clamp','ohm'].includes(r.mode)&&['В','В AC','мВ','А','мА','Ω'].includes(r.unit)&&Number.isFinite(r.value)&&typeof r.afterRepair==='boolean'&&typeof r.context==='string'&&r.context.length<80&&(r.clampDirection===undefined||r.mode==='clamp'&&(r.clampDirection===1||r.clampDirection===-1))&&(r.mode==='clamp'?r.red===null&&r.black===null&&typeof r.wire==='string'&&Object.hasOwn(WIRES,r.wire):r.wire===null&&typeof r.red==='string'&&typeof r.black==='string');
}
export function sensorPartialValues(records:InstrumentReading[],mode:'A'|'B',afterRepair:boolean,kind:Exclude<SensorKind,'scan'>):(number|null)[]{
 const filtered=records.filter(r=>r.mode==='V'&&r.context==='sensor:'+mode+':on'&&r.afterRepair===afterRepair);
 return SENSOR_POINTS[kind].map(point=>{const r=[...filtered].reverse().find(r=>pairPoints(r.red,r.black,point,'batteryMinus'));return r?Math.abs(r.value):null;});
}
export function sleepBranchPair(red:Point|null,black:Point|null):SleepBranch|undefined{return SLEEP_BRANCHES.find(b=>pairPoints(red,black,...SLEEP_POINTS[b]));}
