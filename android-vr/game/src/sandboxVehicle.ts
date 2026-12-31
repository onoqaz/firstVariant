import data from './data/diagnosticSandbox.json';
import models from './data/entities/vehicleModels.json';
import {text,type TextUid} from './data/texts';
import {starterCircuit} from './starterCircuit';
import {chargeFixture} from './chargeModel';
import {batteryInitial,batteryReduce,validBatteryWork,type BatteryAction,type BatteryWork} from './batteryWork';
import {ignitionInitial,ignitionReduce,ignitionOpen,ignitionContinuity,validIgnitionWork,type IgnitionAction,type IgnitionWork} from './ignitionWork';
import {labMeterInitial,labMeterReduce,labRead,labValueText,type LabMeterAction,type LabMeterState} from './labMeter';
export const SANDBOX=data;
export const sandboxVehicleName=()=>text(models[data.vehicleModelUid as keyof typeof models].nameTextUid as TextUid);
export const sandboxPointLabels=Object.fromEntries(Object.entries(data.nodes).map(([id,row])=>[id,text(row.labelTextUid as TextUid)]));
export const sandboxWireLabels={starter:text('text.sandbox.starterWire')};
type EngineState='stopped'|'blocked'|'noCrank'|'cranking'|'running';
export type SandboxState={index:number;done:boolean;isolated:boolean;command:boolean;meterHeld:boolean;meter:LabMeterState;battery:BatteryWork;ignition:IgnitionWork;records:string[];message:string};
export type SandboxAction={type:'enter'|'next'|'retry'|'power'|'start'|'finish'|'takeMeter'|'returnMeter'|'record'|'fuel'|'compression'}|{type:'meter';action:LabMeterAction}|{type:'battery';action:BatteryAction}|{type:'ignition';action:IgnitionAction};
export const sandboxInitial=(index=0):SandboxState=>({index,done:false,isolated:false,command:false,meterHeld:false,meter:labMeterInitial(),battery:batteryInitial(),ignition:ignitionInitial(),records:[],message:text('text.sandbox.initial')});
const caseFor=(s:SandboxState)=>data.cases[s.index];
const ignitionFault=(s:SandboxState)=>caseFor(s).coilOpen?'ignitionCoil' as const:undefined;
export function sandboxSnapshot(s:SandboxState){
 const fault=caseFor(s).batteryWeak&&!s.battery.charged?'battery':undefined;
 const assembled=!s.battery.detached&&!ignitionOpen(s.ignition);
 const canPower=!s.isolated&&!s.battery.detached;
 const trial=starterCircuit(fault,s.command&&canPower&&assembled);
 const canCrank=trial.starterVoltage>=9&&s.command&&canPower&&assembled;
 const spark=canCrank&&(!caseFor(s).coilOpen||s.ignition.serviced.includes('coil'));
 // The pilot has healthy fuel/mechanical subsystems in both cases. Real
 // vehicle specifications and a universal starter limit are not inferred.
 const fuel=canCrank,compression=canCrank;
 const engine:EngineState=!s.command?'stopped':!canPower||!assembled?'blocked':!canCrank?'noCrank':spark&&fuel&&compression?'running':'cranking';
 const running=engine==='running',charging=chargeFixture('chargeControl',true,'idle');
 const actual=starterCircuit(fault,s.command&&canPower&&assembled&&!running);
 const supply=canPower?(running?charging.battery:actual.batteryPlus):0;
 const fixture={points:{batteryPlus:canPower?supply:actual.emf,batteryMinus:0,starterPlus:canPower?(running?supply:actual.starterPlus):0,starterMinus:canPower?actual.starterMinus:0,coilFeed:canPower&&s.command?supply:0,engineGround:0,generatorPlus:canPower?(running?charging.generator:supply):0},wires:{starter:canPower?actual.current:0}};
 return {engine,spark,fuel,compression,fixture,ignitionReading:ignitionContinuity(s.ignition,ignitionFault(s))};
}
const probeFree=(s:SandboxState)=>!s.meter.red&&!s.meter.black&&!s.meter.wire&&!s.ignition.first&&!s.ignition.second;
export function sandboxReduce(s:SandboxState,a:SandboxAction):SandboxState{
 const say=(message:string)=>({...s,message}),model=sandboxSnapshot(s);
 if(a.type==='enter')return s;
 if(a.type==='next')return s.done&&s.index+1<data.cases.length?sandboxInitial(s.index+1):s;
 if(a.type==='retry')return s.done?s:sandboxInitial(s.index);
 if(a.type==='takeMeter')return {...s,meterHeld:true,meter:{...labMeterInitial(),mode:'V'}};
 if(a.type==='returnMeter')return {...s,meterHeld:false,meter:labMeterInitial(),ignition:{...s.ignition,first:null,second:null}};
 if(s.done)return s;
 if(a.type==='meter'){
  if(!s.meterHeld)return say(text('text.sandbox.needMeter'));
  if(a.action.type==='probe'&&!Object.hasOwn(data.nodes,a.action.point))return s;
  if(a.action.type==='clamp'&&a.action.wire!=='starter')return s;
  return {...s,meter:labMeterReduce(s.meter,a.action)};
 }
 if(a.type==='record'){
  const v=labRead(s.meter,model.fixture);if(!s.meterHeld||!v)return s;
  const tag=s.meter.mode==='clamp'?sandboxWireLabels.starter:sandboxPointLabels[s.meter.red||'']+' → '+sandboxPointLabels[s.meter.black||''];
  return {...s,records:[...s.records,tag+' · '+labValueText(v)].slice(-24)};
 }
 if(a.type==='start')return s.command?{...s,command:false,message:text('text.sandbox.stopped')}:s.isolated||s.battery.detached||ignitionOpen(s.ignition)?say(text('text.sandbox.assemble')):{...s,command:true,message:text('text.sandbox.key')};
 if(a.type==='power'){
  if(s.command||!probeFree(s))return say(text('text.sandbox.safe'));
  if(s.isolated&&(s.battery.detached||ignitionOpen(s.ignition)))return say(text('text.sandbox.assemble'));
  return {...s,isolated:!s.isolated,message:text('text.sandbox.powerChanged')};
 }
 if(a.type==='battery'){
  const r=batteryReduce(s.battery,a.action,s.isolated&&!s.command&&probeFree(s));
  return {...s,battery:r.state,message:r.message};
 }
 if(a.type==='ignition'){
  if(a.action.type==='probe'&&(!s.meterHeld||s.meter.red||s.meter.black||s.meter.wire))return say(text('text.sandbox.needMeter'));
  const r=ignitionReduce(s.ignition,a.action,ignitionFault(s),s.isolated&&!s.command&&!s.meter.red&&!s.meter.black&&!s.meter.wire);
  return {...s,ignition:r.state,message:r.message};
 }
 if(a.type==='fuel')return say(text(model.fuel?'text.sandbox.fuelYes':'text.sandbox.needCrank'));
 if(a.type==='compression')return say(text(model.compression?'text.sandbox.compressionYes':'text.sandbox.needCrank'));
 if(a.type==='finish'){
  if(model.engine!=='running')return say(text('text.sandbox.notReady'));
  if(!probeFree(s))return say(text('text.sandbox.clear'));
  return {...s,done:true,command:false,message:text('text.sandbox.complete')};
 }
 return s;
}
export function validSandbox(raw:unknown):raw is SandboxState{
 if(!raw||typeof raw!=='object')return false;
 const s=raw as SandboxState;
 return Number.isInteger(s.index)&&s.index>=0&&s.index<data.cases.length&&typeof s.done==='boolean'&&typeof s.isolated==='boolean'&&typeof s.command==='boolean'&&typeof s.meterHeld==='boolean'&&!!s.meter&&['off','V','clamp','ohm'].includes(s.meter.mode)&&['red','black'].includes(s.meter.next)&&[s.meter.red,s.meter.black].every(x=>x===null||Object.hasOwn(data.nodes,x))&&(s.meter.wire===null||s.meter.wire==='starter')&&validBatteryWork(s.battery)&&validIgnitionWork(s.ignition,ignitionFault(s))&&Array.isArray(s.records)&&s.records.length<=24&&s.records.every(x=>typeof x==='string'&&x.length<200)&&typeof s.message==='string'&&s.message.length<400;
}
