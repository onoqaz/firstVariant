import data from './data/diagnosticSandbox.json';
import models from './data/entities/vehicleModels.json';
import {text,type TextUid} from './data/texts';
import {starterCircuit} from './starterCircuit';
import {headlampSnapshot,HEADLAMP_FILAMENT} from './headlampModel';
import {contactInitial,contactOpen,contactResolved,contactReduce,validContactWork,type ContactWork,type ContactAction} from './contactInspection';
import {chargeFixture} from './chargeModel';
import {batteryInitial,batteryReduce,validBatteryWork,type BatteryAction,type BatteryWork} from './batteryWork';
import {ignitionInitial,ignitionReduce,ignitionOpen,ignitionContinuity,validIgnitionWork,type IgnitionAction,type IgnitionWork} from './ignitionWork';
import {CYLINDERS,secondaryInitial,secondaryOpen,secondarySpark,secondaryLeadOhms,secondaryReduce,validSecondary,type SecondaryWork,type SecondaryAction,type SecondaryFault} from './secondaryIgnition';
import {labMeterInitial,labMeterReduce,labRead,labOpenCircuit,labValueText,type LabFixture,type LabMeterAction,type LabMeterState} from './labMeter';
export const SANDBOX=data;
export const sandboxVehicleName=()=>text(models[data.vehicleModelUid as keyof typeof models].nameTextUid as TextUid);
export const secondaryLeadPoints=['secondaryLeadA','secondaryLeadB'] as const;
export const sandboxPointLabels:Record<string,string>={...Object.fromEntries(Object.entries(data.nodes).map(([id,row])=>[id,text(row.labelTextUid as TextUid)])),secondaryLeadA:text('text.sandbox.secondary.leadA'),secondaryLeadB:text('text.sandbox.secondary.leadB')};
export const sandboxWireLabels:Record<string,string>={starter:text('text.sandbox.starterWire'),lamp:text('text.sandbox.lampWire')};
type EngineState='stopped'|'blocked'|'noCrank'|'cranking'|'rough'|'running';
// Closed virtual component; no real fluid or service procedure. The old
// specimen retains its own properties even after fitting a replacement.
export type PumpPart='original'|'replacement';
export type PumpWork={stage:'mounted'|'removed';installed:PumpPart;candidate:PumpPart|null};
export type PumpAction={type:'remove'|'inspect'|'install'}|{type:'select';part:PumpPart};
export const pumpInitial=():PumpWork=>({stage:'mounted',installed:'original',candidate:null});
export const pumpState=(s:SandboxState)=>s.pump||pumpInitial();
const pumpOpen=(s:SandboxState)=>pumpState(s).stage!=='mounted';
const validPump=(p:PumpWork)=>['mounted','removed'].includes(p.stage)&&['original','replacement'].includes(p.installed)&&(p.candidate===null||['original','replacement'].includes(p.candidate))&&(p.stage==='removed'||p.candidate===null);
// Installed component and transient disassembly are separate; re-opening a repaired cable cannot revive the defect.
export type StarterFeed={replaced:boolean;work?:ContactWork};
export const feedState=(s:SandboxState):StarterFeed=>s.starterFeed??{replaced:false};
const feedOpen=(s:SandboxState)=>contactOpen(feedState(s).work);
export const feedDamaged=(s:SandboxState)=>caseFor(s).starterSupplyHigh&&!feedState(s).replaced;
export type SandboxState={index:number;done:boolean;isolated:boolean;command:boolean;meterHeld:boolean;meter:LabMeterState;battery:BatteryWork;ignition:IgnitionWork;pump?:PumpWork;starterFeed?:StarterFeed;lights?:boolean;secondary?:SecondaryWork;records:string[];message:string};
export type SandboxAction={type:'enter'|'next'|'retry'|'power'|'start'|'finish'|'takeMeter'|'returnMeter'|'record'|'fuel'|'compression'|'lights'}|{type:'observeCylinder';cylinder:number}|{type:'secondary';action:SecondaryAction}|{type:'detachFeed'}|{type:'meter';action:LabMeterAction}|{type:'battery';action:BatteryAction}|{type:'ignition';action:IgnitionAction}|{type:'pump';action:PumpAction}|{type:'feed';action:ContactAction};
const complaintFor=(index:number)=>data.complaints[data.cases[index].complaint as keyof typeof data.complaints];
export const sandboxComplaint=(s:SandboxState)=>text(complaintFor(s.index).titleTextUid as TextUid);
export const sandboxComplete=(s:SandboxState)=>text(complaintFor(s.index).completeTextUid as TextUid);
export const secondaryState=(s:SandboxState)=>s.secondary??secondaryInitial();
const secondaryFault=(s:SandboxState)=>caseFor(s).secondaryFault as SecondaryFault;
export const secondaryLeadAvailable=(s:SandboxState)=>s.isolated&&!s.command&&secondaryState(s).removed?.part==='lead';
export const sandboxInitial=(index=0):SandboxState=>({index,done:false,isolated:false,command:false,meterHeld:false,meter:labMeterInitial(),battery:batteryInitial(),ignition:ignitionInitial(),records:[],message:text(complaintFor(index).initialTextUid as TextUid)});
const caseFor=(s:SandboxState)=>data.cases[s.index];
const ignitionFault=(s:SandboxState)=>caseFor(s).coilOpen?'ignitionCoil' as const:undefined;
export function sandboxSnapshot(s:SandboxState){
 const fault=caseFor(s).batteryWeak&&!s.battery.charged?'battery':feedDamaged(s)?'starterSupply':undefined;
 const assembled=!s.battery.detached&&!ignitionOpen(s.ignition)&&!pumpOpen(s)&&!feedOpen(s)&&!secondaryOpen(secondaryState(s));
 const canPower=!s.isolated&&!s.battery.detached;
 const lights=canPower&&!!s.lights,lightConductance=lights?2/HEADLAMP_FILAMENT:0;
 const trial=starterCircuit(fault,s.command&&canPower&&assembled,lightConductance);
 const canCrank=trial.starterVoltage>=9&&s.command&&canPower&&assembled;
 const spark=canCrank&&(!caseFor(s).coilOpen||s.ignition.serviced.includes('coil'));
 // The mechanical pump can feed the model only when driven and installed.
 // Compression still has a healthy modeled response in all current cases.
 const pump=pumpState(s),fuel=canCrank&&pump.stage==='mounted'&&(!caseFor(s).pumpFailed||pump.installed==='replacement'),compression=canCrank;
 const contribution=CYLINDERS.map(cylinder=>({cylinder,active:secondarySpark(secondaryState(s),secondaryFault(s),cylinder,spark)&&fuel&&compression}));
 const count=contribution.filter(c=>c.active).length;
 const engine:EngineState=!s.command?'stopped':!canPower||!assembled?'blocked':!canCrank?'noCrank':count===CYLINDERS.length?'running':count?'rough':'cranking';
 const running=engine==='running'||engine==='rough',charging=chargeFixture('chargeControl',true,lights?'load':'idle');
 const actual=starterCircuit(fault,s.command&&canPower&&assembled&&!running,lightConductance);
 const supply=canPower?(running?charging.battery:actual.batteryPlus):0;
 // The same terminal voltage supplies each parallel headlamp. With the switch off the switched terminal is at the fixture ground reference.
 const lamp=headlampSnapshot({loaded:lights,isolated:!canPower,sourceVoltage:lights?supply:0});
 const fixture:LabFixture={points:{...(secondaryLeadAvailable(s)?{secondaryLeadA:0,secondaryLeadB:0}:{}),lampPlus:lamp.nodes.lampPlus,lampMinus:lamp.nodes.lampMinus,batteryPlus:canPower?supply:actual.emf,batteryMinus:0,starterPlus:canPower?(running?supply:actual.starterPlus):0,starterMinus:canPower?actual.starterMinus:0,coilFeed:canPower&&s.command?supply:0,engineGround:0,generatorPlus:canPower?(running?charging.generator:supply):0},wires:{starter:canPower?actual.current:0,lamp:lamp.mainCurrent},...(secondaryLeadAvailable(s)?{resistance:{pair:secondaryLeadPoints,value:secondaryLeadOhms(secondaryState(s),secondaryFault(s)),isolated:true}}:{})};
 return {engine,canCrank,spark,fuel,compression,contribution,lamp,fixture,ignitionReading:ignitionContinuity(s.ignition,ignitionFault(s))};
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
  if(a.action.type==='mode'&&a.action.mode==='ohm'&&!secondaryLeadAvailable(s))return say(text('text.sandbox.secondary.needLead'));
  if(a.action.type==='probe'&&!(s.meter.mode==='ohm'?secondaryLeadAvailable(s)&&(secondaryLeadPoints as readonly string[]).includes(a.action.point):Object.hasOwn(data.nodes,a.action.point)))return s;
  if(a.action.type==='clamp'&&!Object.hasOwn(sandboxWireLabels,a.action.wire))return s;
  return {...s,meter:labMeterReduce(s.meter,a.action)};
 }
 if(a.type==='record'){
  const v=labRead(s.meter,model.fixture),open=labOpenCircuit(s.meter,model.fixture);if(!s.meterHeld||!v&&!open)return s;
  const tag=s.meter.mode==='clamp'?sandboxWireLabels[s.meter.wire||'']:sandboxPointLabels[s.meter.red||'']+' → '+sandboxPointLabels[s.meter.black||''];
  return {...s,records:[...s.records,tag+' · '+(v?labValueText(v):'OL')].slice(-24)};
 }
 if(a.type==='start')return s.command?{...s,command:false,message:text('text.sandbox.stopped')}:s.isolated||s.battery.detached||ignitionOpen(s.ignition)||pumpOpen(s)||feedOpen(s)||secondaryOpen(secondaryState(s))?say(text('text.sandbox.assemble')):{...s,command:true,message:text('text.sandbox.key')};
 if(a.type==='lights')return s.isolated||s.battery.detached?say(text('text.sandbox.lightsPower')):{...s,lights:!s.lights,message:text(s.lights?'text.sandbox.lightsOff':'text.sandbox.lightsOn')};
 if(a.type==='power'){
  if(s.command||!probeFree(s))return say(text('text.sandbox.safe'));
  if(s.isolated&&(s.battery.detached||ignitionOpen(s.ignition)||pumpOpen(s)||feedOpen(s)||secondaryOpen(secondaryState(s))))return say(text('text.sandbox.assemble'));
  return {...s,isolated:!s.isolated,lights:false,message:text(!s.isolated&&s.lights?'text.sandbox.powerLightsOff':'text.sandbox.powerChanged')};
 }
 if(a.type==='detachFeed'||a.type==='feed'){
  if(!s.isolated||s.command||!probeFree(s))return say(text('text.sandbox.safe'));
  const feed=feedState(s);
  if(a.type==='detachFeed')return feedOpen(s)?s:{...s,starterFeed:{...feed,work:contactInitial()},message:text('text.sandbox.feedDetached')};
  if(!feed.work||!feedOpen(s))return s;
  const r=contactReduce(feed.work,'starterSupply',a.action,true,feedDamaged(s));
  return {...s,starterFeed:{replaced:feed.replaced||!!contactResolved(r.state,'starterSupply'),work:r.state},message:r.message};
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
 if(a.type==='observeCylinder'){
  if(model.engine!=='running'&&model.engine!=='rough')return say(text('text.sandbox.secondary.needRunning'));
  const cylinder=model.contribution.find(c=>c.cylinder===a.cylinder);
  return cylinder?say('Цилиндр '+cylinder.cylinder+': '+text(cylinder.active?'text.sandbox.secondary.contributionYes':'text.sandbox.secondary.contributionNo')+'.'):s;
 }
 if(a.type==='secondary'){
  const w=secondaryState(s),r=secondaryReduce(w,a.action,secondaryFault(s),s.isolated&&!s.command,probeFree(s));
  return {...s,secondary:r.state,...(!secondaryOpen(r.state)&&s.meter.mode==='ohm'?{meter:labMeterInitial()}:{}),message:r.message};
 }
 if(a.type==='pump'){
  if(!s.isolated||s.command||!probeFree(s))return say(text('text.sandbox.safe'));
  const p=pumpState(s),act=a.action;
  if(act.type==='remove'&&p.stage==='mounted')return {...s,pump:{...p,stage:'removed',candidate:null},message:text('text.sandbox.pumpRemoved')};
  if(act.type==='inspect'&&p.stage==='removed')return say(text('text.sandbox.pumpInspect'));
  if(act.type==='select'&&p.stage==='removed'&&['original','replacement'].includes(act.part))return {...s,pump:{...p,candidate:act.part},message:text(act.part==='original'?'text.sandbox.pumpSelectedOld':'text.sandbox.pumpSelectedNew')};
  if(act.type==='install'&&p.stage==='removed'&&p.candidate)return {...s,pump:{stage:'mounted',installed:p.candidate,candidate:null},message:text('text.sandbox.pumpInstalled')};
  return s;
 }
 if(a.type==='fuel')return say(text(!model.canCrank?'text.sandbox.needCrank':model.fuel?'text.sandbox.fuelYes':'text.sandbox.fuelNo'));
 if(a.type==='compression')return say(text(model.compression?'text.sandbox.compressionYes':'text.sandbox.needCrank'));
 if(a.type==='finish'){
  if(model.engine!=='running')return say(text(complaintFor(s.index).notReadyTextUid as TextUid));
  if(!probeFree(s))return say(text('text.sandbox.clear'));
  return {...s,done:true,command:false,lights:false,message:sandboxComplete(s)};
 }
 return s;
}
export function validSandbox(raw:unknown):raw is SandboxState{
 if(!raw||typeof raw!=='object')return false;
 const s=raw as SandboxState;
 return Number.isInteger(s.index)&&s.index>=0&&s.index<data.cases.length&&typeof s.done==='boolean'&&typeof s.isolated==='boolean'&&typeof s.command==='boolean'&&typeof s.meterHeld==='boolean'&&!!s.meter&&['off','V','clamp','ohm'].includes(s.meter.mode)&&['red','black'].includes(s.meter.next)&&[s.meter.red,s.meter.black].every(x=>x===null||Object.hasOwn(data.nodes,x)||s.meter.mode==='ohm'&&secondaryLeadAvailable(s)&&(secondaryLeadPoints as readonly string[]).includes(x))&&(s.meter.wire===null||Object.hasOwn(sandboxWireLabels,s.meter.wire))&&(s.lights===undefined||typeof s.lights==='boolean'&&(!s.lights||!s.isolated&&!s.battery.detached))&&validBatteryWork(s.battery)&&validIgnitionWork(s.ignition,ignitionFault(s))&&(s.secondary===undefined||validSecondary(s.secondary)&&(!secondaryOpen(s.secondary)||s.isolated&&!s.command))&&(s.pump===undefined||!!s.pump&&validPump(s.pump))&&(s.starterFeed===undefined||!!s.starterFeed&&typeof s.starterFeed.replaced==='boolean'&&(s.starterFeed.work===undefined||validContactWork(s.starterFeed.work,'starterSupply',true))&&(!feedOpen(s)||s.isolated&&!s.command))&&Array.isArray(s.records)&&s.records.length<=24&&s.records.every(x=>typeof x==='string'&&x.length<200)&&typeof s.message==='string'&&s.message.length<400;
}
