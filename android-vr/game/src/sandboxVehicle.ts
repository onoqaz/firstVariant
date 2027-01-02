import data from './data/diagnosticSandbox.json';
import {sandboxDfMonitor,sandboxMappedCooling,sandboxCaseEntry,sandboxCaseAt,resolveSandboxIdentity,sandboxUsesMono,sandboxUsesMpi,sandboxMpiSpec,sandboxIntegratedCharge,sandboxElectricCooling,sandboxOilPressure,sandboxLightSystem,sandboxDualBeam,sandboxLightingSpec,sandboxDirectLightSwitch,sandboxUsesCarb,sandboxUsesKe,sandboxClassicIgnition,sandboxHasSystem,sandboxRpmSignal} from './data/sandboxCaseIdentity';
import {text,type TextUid} from './data/texts';
import {starterCircuit} from './starterCircuit';
import {headlampSnapshot,HEADLAMP_SOURCE,HEADLAMP_FILAMENT,type LampCondition,type LampFaultProfile} from './headlampModel';
import lampGroundFault from './data/entities/faults/fault.0001.json';
import lampSupplyFault from './data/entities/faults/fault.0002.json';
import lampFuseFault from './data/entities/faults/fault.0003.json';
import lampWireFault from './data/entities/faults/fault.0004.json';
import {newHarness,harnessReduce,harnessResolved,validHarness,harnessTone,type HarnessState,type HarnessAction,type HarnessFault,type HarnessNode} from './harnessModel';
import {contactInitial,contactOpen,contactResolved,contactReduce,validContactWork,type ContactWork,type ContactAction} from './contactInspection';
import {chargeFixture,chargeBranchCurrents,CHARGE_WIRES,type ChargeFault} from './chargeModel';
import {chargeWorkInitial,chargeWorkResolved,chargeWorkReduce,validChargeWork,type ChargeWork,type ChargeWorkAction} from './chargeWork';
import {batteryInitial,batteryReduce,validBatteryWork,type BatteryAction,type BatteryWork} from './batteryWork';
import {ignitionInitial,ignitionReduce,ignitionOpen,ignitionSpecimenResistance,ignitionPrimaryCycle,validIgnitionWork,type IgnitionAction,type IgnitionWork} from './ignitionWork';
import {CYLINDERS,secondaryInitial,secondaryOpen,secondarySpark,secondaryLeadOhms,secondaryReduce,validSecondary,type SecondaryWork,type SecondaryAction,type SecondaryFault} from './secondaryIgnition';
import {valveInitial,VALVE,cylinderMechanics,valveReduce,validValve,type ValveAction,type ValveWork,type ValveFault} from './valveMechanics';
import {MAPPED,mappedInitial,mappedCurrent,mappedRequest,mappedPartOhms,mappedThermalReady,mappedReduce,validMappedWork,type MappedWork,type MappedPart,type MappedAction} from './mappedCooling';
import {coolingInitial,coolingOpen,coolingHot,coolingReady,coolingReduce,coolingBenchMoves,radiatorCapacity,validCooling,coolingFanResult,coolingFanSwitchOhms,coolingFanRelayOhms,type CoolingWork,type CoolingFault,type CoolingAction} from './coolingWork';
import {oilInitial,oilLevelSafe,oilOpen,oilReady,oilReduce,oilPartDamaged,validOil,isSinglePressureSwitch,pressureWork,pressureResult,pressureReady,pressureBenchOhms,pressureReduce,validPressure,type PressurePart,type OilWork,type OilFault,type OilAction} from './oilWork';
import {CLASSIC_TIMING,classicTimingInitial,classicTimingAngle,classicRaisedResponse,classicRaisedUsable,classicTimingUsable,classicTimingShift,classicTimingObservation,classicTimingLabel,validClassicTiming,type ClassicTimingState,type ClassicTimingAction,type TimingRegime} from './classicTiming';
import {MONO_RPM,KE_TD,CKP,BFQ_G28,MPI_COMMAND,dfMonitorProfile,ckpInitial,pulsePathPresent,pulseWorkReduce,validPulseWork,type CkpWork,type CkpAction} from './ckpWork';
import {injectorInitial,injectorOpen,injectorResolved,injectorCylinderResponds,injectorReduce,validInjectorWork,type InjectorWork,type InjectorAction} from './injectorWork';
import {keInitial,keComponents,keHotRequest,keStartAllowed,keResolved,keReduce,validKeWork,type KeComponents,type KePart,type KeWork,type KeAction} from './keWork';
import {carburetorSupply} from './carburetorSupply';
import {INTAKE,intakeFlow,intakeInitial,intakeOpen,intakeLeaks,intakeMixture,intakeReduce,validIntake,type IntakeWork,type IntakeFault,type IntakeAction} from './intakeWork';
import {tracerInitial,tracerMove,tracerCanRecord,tracerConnected,validTracer,type TracerState,type TracerAction} from './tracerPuzzle';
import type {SmokeZone} from './advancedModel';
import {labMeterInitial,labMeterReduce,labRead,labOpenCircuit,labValueText,type LabFixture,type LabMeterAction,type LabMeterState} from './labMeter';
export const SANDBOX=data;
export {sandboxVehicleName} from './data/sandboxCaseIdentity';
export const secondaryLeadPoints=['secondaryLeadA','secondaryLeadB'] as const;
export const fuseTestPoints=['fuseTestA','fuseTestB'] as const;
export const ignitionBenchPoints=['ignitionBenchA','ignitionBenchB'] as const;
export const lightRelayBenchPoints=['lightRelayBenchA','lightRelayBenchB'] as const;
export const switchTestPoints=['switchTestA','switchTestB'] as const;
export const fanSwitchTestPoints=['fanSwitchTestA','fanSwitchTestB'] as const;
export const fanRelayTestPoints=['fanRelayTestA','fanRelayTestB'] as const;
export const mappedTestPoints=['mappedTestA','mappedTestB'] as const;
export const pressureTestPoints=['oilPressureTestA','oilPressureTestB'] as const;
export const KE_PUMP_POINTS=data.architectures['ke-jetronic'].pumpRelaySpec.points;
const electricalPoints={...KE_PUMP_POINTS,...data.nodes,...data.cooling.electricPoints,...data.cooling.ecuPoints,...data.lighting.fusePoints,...data.lighting.highFusePoints,...data.lighting.dualLampPoints,...data.lighting.switchPoints,...data.lighting.relayPoints,...data.oil.warningPoints,...data.starting.controlPoints,starterMotor:data.starting.motorPoint,ignitionSupplyIn:data.ignition.supplyPoint};
export const sandboxPointLabels:Record<string,string>={...Object.fromEntries(Object.entries(electricalPoints).map(([id,row])=>[id,text(row.labelTextUid as TextUid)])),ignitionBenchA:text('text.sandbox.ignition.benchA'),ignitionBenchB:text('text.sandbox.ignition.benchB'),secondaryLeadA:text('text.sandbox.secondary.leadA'),secondaryLeadB:text('text.sandbox.secondary.leadB'),fuseTestA:text('text.sandbox.fuse.testA'),fuseTestB:text('text.sandbox.fuse.testB'),lightRelayBenchA:text('text.sandbox.lightRelay.benchA'),lightRelayBenchB:text('text.sandbox.lightRelay.benchB'),switchTestA:text('text.sandbox.switch.testA'),switchTestB:text('text.sandbox.switch.testB'),fanSwitchTestA:text('text.sandbox.cooling.fanBenchA'),fanSwitchTestB:text('text.sandbox.cooling.fanBenchB'),fanRelayTestA:text('text.sandbox.cooling.fanRelayA'),fanRelayTestB:text('text.sandbox.cooling.fanRelayB'),mappedTestA:'Вывод 1',mappedTestB:'Вывод 2',oilPressureTestA:text('text.sandbox.oil.pressureBenchA'),oilPressureTestB:text('text.sandbox.oil.pressureBenchB')};
export const sandboxWireLabels:Record<string,string>={mappedHeater:'Нагреватель F265',fanMotor:text('text.sandbox.cooling.fanMotorWire'),starter:text('text.sandbox.starterWire'),lamp:text('text.sandbox.lampWire'),leftLamp:text('text.sandbox.leftLampWire'),lampHigh:text('text.sandbox.lampHighWire'),leftLampHigh:text('text.sandbox.leftLampHighWire'),generatorOutput:text('text.sandbox.charge.generatorWire'),batteryCharge:text('text.sandbox.charge.batteryWire')};
const sandboxWireAvailable=(s:SandboxState,id:string)=>id==='starter'||id==='mappedHeater'&&sandboxMappedCooling(s)||id==='fanMotor'&&sandboxElectricCooling(s)?.drive==='ecu-relay'||CHARGE_WIRES.some(w=>w===id)&&!!sandboxIntegratedCharge(s)||['lamp','leftLamp'].includes(id)&&sandboxLightSystem(s)||['lampHigh','leftLampHigh'].includes(id)&&sandboxDualBeam(s);
const highPoint=(id:string)=>Object.hasOwn(data.lighting.highFusePoints,id)||Object.hasOwn(data.lighting.dualLampPoints,id)&&id.includes("High");
type EngineState='stopped'|'blocked'|'noCrank'|'cranking'|'rough'|'running';
// Closed virtual component; no real fluid or service procedure. The old
// specimen retains its own properties even after fitting a replacement.
type PartChoice='original'|'replacement';
type PartSwapWork={stage:'mounted'|'removed';installed:PartChoice;candidate:PartChoice|null};
type PartSwapAction={type:'remove'|'inspect'|'install'}|{type:'select';part:PartChoice};
type PartSwapEvent='removed'|'inspect'|'selectedOld'|'selectedNew'|'installed';
const partSwapInitial=():PartSwapWork=>({stage:'mounted',installed:'original',candidate:null});
const validPartSwap=(p:PartSwapWork)=>!!p&&['mounted','removed'].includes(p.stage)&&['original','replacement'].includes(p.installed)&&(p.candidate===null||['original','replacement'].includes(p.candidate))&&(p.stage==='removed'||p.candidate===null);
// The removed specimen keeps its electrical properties independently of a selected replacement.
function partSwap(w:PartSwapWork,a:PartSwapAction):{state:PartSwapWork;event:PartSwapEvent}|null{
 if(a.type==='remove'&&w.stage==='mounted')return {state:{...w,stage:'removed',candidate:null},event:'removed'};
 if(a.type==='inspect'&&w.stage==='removed')return {state:w,event:'inspect'};
 if(a.type==='select'&&w.stage==='removed'&&['original','replacement'].includes(a.part))return {state:{...w,candidate:a.part},event:a.part==='original'?'selectedOld':'selectedNew'};
 if(a.type==='install'&&w.stage==='removed'&&w.candidate)return {state:{stage:'mounted',installed:w.candidate,candidate:null},event:'installed'};
 return null;
}
export const solenoidState=(s:SandboxState)=>s.solenoid??partSwapInitial();
const solenoidOpen=(s:SandboxState)=>solenoidState(s).stage==='removed';
const solenoidContactFailed=(s:SandboxState)=>!!caseFor(s).starterMainContactOpen&&solenoidState(s).installed==='original';
const solenoidMessages={removed:'text.sandbox.solenoid.removed',inspect:'text.sandbox.solenoid.inspectHealthy',selectedOld:'text.sandbox.solenoid.selectedOld',selectedNew:'text.sandbox.solenoid.selectedNew',installed:'text.sandbox.solenoid.installed'} as const;
export type PumpPart=PartChoice;
export type PumpWork=PartSwapWork;
export type PumpAction=PartSwapAction;
export const pumpInitial=partSwapInitial;
export const pumpState=(s:SandboxState)=>s.pump||pumpInitial();
const validPump=validPartSwap;
export const carbNeedleState=(s:SandboxState)=>s.carbNeedle??partSwapInitial();
export const carbMeteringState=(s:SandboxState)=>s.carbMetering??partSwapInitial();
export const carbFilterState=(s:SandboxState)=>s.carbFilter??partSwapInitial();
export const airFilterState=(s:SandboxState)=>s.airFilter??partSwapInitial();
const airFilterOpen=(s:SandboxState)=>airFilterState(s).stage==='removed';
const airFilterRestricted=(s:SandboxState)=>!!caseFor(s).airFilterRestricted&&airFilterState(s).installed==='original';
export const airFilterDirty=(s:SandboxState)=>airFilterOpen(s)&&airFilterRestricted(s);
export const exhaustState=(s:SandboxState)=>s.exhaust??partSwapInitial();
const exhaustOpen=(s:SandboxState)=>exhaustState(s).stage==='removed';
const exhaustRestricted=(s:SandboxState)=>!!caseFor(s).exhaustRestricted&&exhaustState(s).installed==='original';
export const exhaustObstructed=(s:SandboxState)=>exhaustOpen(s)&&exhaustRestricted(s);
export const keRelayState=(s:SandboxState)=>s.keRelay??partSwapInitial();
const keRelayFailed=(s:SandboxState)=>!!caseFor(s).kePumpRelayOpen&&keRelayState(s).installed==='original';
const supplyParts={keRelay:keRelayState,pump:pumpState,carbNeedle:carbNeedleState,carbMetering:carbMeteringState,carbFilter:carbFilterState,airFilter:airFilterState,exhaust:exhaustState};
const openSupplyPart=(s:SandboxState)=>(Object.keys(supplyParts) as (keyof typeof supplyParts)[]).find(key=>supplyParts[key](s).stage==='removed');
const supplyPartOpen=(s:SandboxState)=>openSupplyPart(s)!==undefined;
const meteringRestricted=(s:SandboxState)=>!!caseFor(s).carbMeteringRestricted&&carbMeteringState(s).installed==='original';
const filterRestricted=(s:SandboxState)=>!!caseFor(s).carbFilterRestricted&&carbFilterState(s).installed==='original';
export const carbFilterDirty=(s:SandboxState)=>carbFilterState(s).stage==='removed'&&filterRestricted(s);
const carbNeedleBlocked=(s:SandboxState)=>!!caseFor(s).carbNeedleClosed&&carbNeedleState(s).installed==='original';
const carbMessages={removed:'text.sandbox.carb.removed',inspect:'text.sandbox.carb.inspect',selectedOld:'text.sandbox.carb.old',selectedNew:'text.sandbox.carb.new',installed:'text.sandbox.carb.installed'} as const;
const pumpMessages={removed:'text.sandbox.pumpRemoved',inspect:'text.sandbox.pumpInspect',selectedOld:'text.sandbox.pumpSelectedOld',selectedNew:'text.sandbox.pumpSelectedNew',installed:'text.sandbox.pumpInstalled'} as const;
const meteringMessages={removed:'text.sandbox.metering.removed',inspect:'text.sandbox.metering.inspect',selectedOld:'text.sandbox.metering.old',selectedNew:'text.sandbox.metering.new',installed:'text.sandbox.metering.installed'} as const;
const filterMessages={removed:'text.sandbox.filter.removed',inspect:'text.sandbox.filter.inspectClean',selectedOld:'text.sandbox.filter.old',selectedNew:'text.sandbox.filter.new',installed:'text.sandbox.filter.installed'} as const;
const airFilterMessages={removed:'text.sandbox.airFilter.removed',inspect:'text.sandbox.airFilter.inspectClean',selectedOld:'text.sandbox.airFilter.old',selectedNew:'text.sandbox.airFilter.new',installed:'text.sandbox.airFilter.installed'} as const;
const exhaustMessages={removed:'text.sandbox.exhaust.removed',inspect:'text.sandbox.exhaust.inspectClean',selectedOld:'text.sandbox.exhaust.old',selectedNew:'text.sandbox.exhaust.new',installed:'text.sandbox.exhaust.installed'} as const;
const keRelayMessages={removed:'text.sandbox.keRelay.removed',inspect:'text.sandbox.keRelay.inspect',selectedOld:'text.sandbox.keRelay.old',selectedNew:'text.sandbox.keRelay.new',installed:'text.sandbox.keRelay.installed'} as const;
const supplyPartMessages={keRelay:keRelayMessages,pump:pumpMessages,carbNeedle:carbMessages,carbMetering:meteringMessages,carbFilter:filterMessages,airFilter:airFilterMessages,exhaust:exhaustMessages};
const switchMessages={removed:'text.sandbox.switch.removed',inspect:'text.sandbox.switch.inspect',selectedOld:'text.sandbox.switch.selectedOld',selectedNew:'text.sandbox.switch.selectedNew',installed:'text.sandbox.switch.installed'} as const;
export type LampSwitchAction=PartSwapAction|{type:'benchToggle'};
export const lampSwitchState=(s:SandboxState)=>s.lampSwitch??partSwapInitial();
const lampSwitchOpen=(s:SandboxState)=>lampSwitchState(s).stage==='removed';
// Null is an open contact, not zero resistance. Only the installed part supplies this property.
const lampSwitchResistance=(s:SandboxState):number|null=>{
 if(lampSwitchState(s).installed==='replacement')return 0;
 const fault=caseFor(s).lampSwitchFault;
 return fault==='open'?null:fault==='resistive'?data.lighting.switchArchitecture.resistiveOhms:0;
};

// Installed component and transient disassembly are separate; re-opening a repaired cable cannot revive the defect.
export type StarterFeed={replaced:boolean;work?:ContactWork};
export const STARTER_CONTACT_PATHS=['supply','ground','control'] as const;
export type StarterContactPath=typeof STARTER_CONTACT_PATHS[number];
export const VEHICLE_CONTACT_PATHS=[...STARTER_CONTACT_PATHS,'ignition'] as const;
export type VehicleContactPath=typeof VEHICLE_CONTACT_PATHS[number];
const feedProfiles={
 supply:{key:'starterFeed',fault:'starterSupply',caseKey:'starterSupplyHigh',opened:'text.sandbox.feedDetached'},
 ground:{key:'starterGround',fault:'starterGround',caseKey:'starterGroundHigh',opened:'text.sandbox.starterGroundDetached'},
 control:{key:'starterControl',fault:'starterControl',caseKey:'starterControlOpen',opened:'text.sandbox.starterControlDetached'},
 ignition:{key:'ignitionFeed',fault:'ignitionSupply',caseKey:'ignitionSupplyOpen',opened:'text.sandbox.ignitionSupplyDetached'}
} as const;
export const feedRepair=(path:VehicleContactPath)=>feedProfiles[path].fault;
export const feedState=(s:SandboxState,path:VehicleContactPath='supply'):StarterFeed=>s[feedProfiles[path].key]??{replaced:false};
const openFeed=(s:SandboxState)=>VEHICLE_CONTACT_PATHS.find(path=>contactOpen(feedState(s,path).work));
const feedOpen=(s:SandboxState)=>openFeed(s)!==undefined;
export const feedDamaged=(s:SandboxState,path:VehicleContactPath='supply')=>!!caseFor(s)[feedProfiles[path].caseKey]&&!feedState(s,path).replaced;
const writeFeed=(s:SandboxState,path:VehicleContactPath,part:StarterFeed):SandboxState=>({...s,[feedProfiles[path].key]:part});
const validVehicleFeeds=(s:SandboxState)=>{
 const valid=VEHICLE_CONTACT_PATHS.every(path=>{
  const p=s[feedProfiles[path].key];return p===undefined||!!p&&typeof p.replaced==='boolean'&&(p.work===undefined||validContactWork(p.work,feedRepair(path),true));
 });
 if(!valid)return false;
 const opened=VEHICLE_CONTACT_PATHS.filter(path=>contactOpen(feedState(s,path).work));
 return opened.length<=1&&(!opened.length||s.isolated&&!s.command)&&!(opened.includes('ignition')&&ignitionOpen(s.ignition));
};
export const LAMP_SIDES=['left','right'] as const;
export type LampSide=typeof LAMP_SIDES[number];
export const LAMP_CONTACT_PATHS=['ground','supply'] as const;
export type LampContactPath=typeof LAMP_CONTACT_PATHS[number];
export type LampContactTarget={side:LampSide;path:LampContactPath};
type LampContactKey=`${LampSide}.${LampContactPath}`;
type LampContact={restored:boolean;work?:ContactWork};
type LampContacts=Partial<Record<LampContactKey,LampContact>>;
export const LAMP_CONTACT_TARGETS=LAMP_SIDES.flatMap(side=>LAMP_CONTACT_PATHS.map(path=>({side,path})));
const lampContactKey=({side,path}:LampContactTarget):LampContactKey=>`${side}.${path}`;
const lampContactProfiles={
 ground:{uid:'fault.0001',spec:lampGroundFault,repair:'ground'},
 supply:{uid:'fault.0002',spec:lampSupplyFault,repair:'lampSupply'}
} as const;
export const lampContactRepair=(path:LampContactPath)=>lampContactProfiles[path].repair;
const lampContactProfile=(path:LampContactPath):LampFaultProfile=>({segmentUid:lampContactProfiles[path].spec.lampSegmentUid as LampFaultProfile['segmentUid'],voltageDrop:lampContactProfiles[path].spec.voltageDrop});
export const lampContactState=(s:SandboxState,target:LampContactTarget):LampContact=>s.lampContacts?.[lampContactKey(target)]??(target.path==='ground'?s.lampGrounds?.[target.side]:undefined)??{restored:false};
export const lampContactDamaged=(s:SandboxState,target:LampContactTarget)=>caseFor(s).lampFault?.location!=='harness'&&caseFor(s).lampFault?.faultUid===lampContactProfiles[target.path].uid&&caseFor(s).lampFault?.side===target.side&&!lampContactState(s,target).restored;
export const openLampContact=(s:SandboxState)=>LAMP_CONTACT_TARGETS.find(target=>contactOpen(lampContactState(s,target).work));
const writeLampContact=(s:SandboxState,target:LampContactTarget,part:LampContact):SandboxState=>{
 const lampContacts:LampContacts={...s.lampContacts};
 for(const side of LAMP_SIDES){const key=lampContactKey({side,path:'ground'}),old=s.lampGrounds?.[side];if(old&&!lampContacts[key])lampContacts[key]=old;}
 lampContacts[lampContactKey(target)]=part;
 const updated={...s,lampContacts};delete updated.lampGrounds;
 return updated;
};
const validLampContacts=(s:SandboxState)=>{
 const validPart=(p:LampContact|undefined,path:LampContactPath)=>!!p&&typeof p.restored==='boolean'&&(p.work===undefined||validContactWork(p.work,lampContactRepair(path),true));
 if(s.lampGrounds!==undefined&&(!s.lampGrounds||!Object.entries(s.lampGrounds).every(([side,g])=>LAMP_SIDES.includes(side as LampSide)&&validPart(g,'ground'))))return false;
 if(s.lampContacts!==undefined&&(!s.lampContacts||!Object.entries(s.lampContacts).every(([key,g])=>{const target=LAMP_CONTACT_TARGETS.find(t=>lampContactKey(t)===key);return !!target&&validPart(g,target.path);})))return false;
 const active=LAMP_CONTACT_TARGETS.filter(target=>contactOpen(lampContactState(s,target).work));
 return active.length<=1&&(!active.length||s.isolated&&!s.command);
};
const lampAssembleMessage=(path:LampContactPath)=>text(path==='ground'?'text.sandbox.lighting.groundAssemble':'text.sandbox.lighting.supplyAssemble');
const lampFuseProfile: LampFaultProfile={segmentUid:lampFuseFault.lampSegmentUid as LampFaultProfile['segmentUid'],voltageDrop:lampFuseFault.voltageDrop};
export type LampBeam='low'|'high';
const BEAMS=['low','high'] as const;
export const lampRelaySpec=(s:SandboxState)=>{const spec=sandboxLightingSpec(s);return spec&&'relayIds' in spec&&spec.relayIds?spec as typeof data.architectures['vaz-2111-mpi']['lightingSpec']:null;};
export const lightRelayState=(s:SandboxState,beam:LampBeam)=>s.lightRelays?.[beam]??partSwapInitial();
export const removedLightRelay=(s:SandboxState)=>BEAMS.find(beam=>lightRelayState(s,beam).stage==='removed');
const lightRelayHealthy=(s:SandboxState,beam:LampBeam)=>lightRelayState(s,beam).installed==='replacement'||caseFor(s).lampRelayFault!==beam;
export const lightRelayPoint=(beam:LampBeam,point:'Supply'|'Out'|'Command'|'Ground')=>'lightRelay'+(beam==='low'?'Low':'High')+point;

export type LampFuseId=LampSide|'leftHigh'|'rightHigh';
export const lampFuseIds=(s:SandboxState):readonly LampFuseId[]=>sandboxDualBeam(s)?['left','right','leftHigh','rightHigh']:LAMP_SIDES;
const lampFuseId=(side:LampSide,beam:LampBeam):LampFuseId=>beam==='high'?(side==='left'?'leftHigh':'rightHigh'):side;
export type LampFuseWork={removed:LampFuseId|null;replaced:LampFuseId[]};
export const lampFuseState=(s:SandboxState):LampFuseWork=>s.lampFuses??{removed:null,replaced:[]};
const lampFuseFailed=(s:SandboxState,id:LampFuseId)=>{const f=caseFor(s).lampFault;return !!f&&f.faultUid==='fault.0003'&&lampFuseId(f.side as LampSide,'beam' in f&&f.beam==='high'?'high':'low')===id&&!lampFuseState(s).replaced.includes(id);};
const validLampFuses=(s:SandboxState,w:LampFuseWork)=>{const ids=lampFuseIds(s);return !!w&&(w.removed===null||ids.includes(w.removed))&&Array.isArray(w.replaced)&&w.replaced.length<=ids.length&&new Set(w.replaced).size===w.replaced.length&&w.replaced.every(id=>ids.includes(id));};
// One active branch on the workbench, with its original inspection state separate from installed repair.
export type SandboxHarness={side:LampSide;work:HarnessState;held:boolean;faultAtOpen:HarnessFault|null;restored:LampSide[]};
const lampWireProfile: LampFaultProfile={segmentUid:lampWireFault.lampSegmentUid as LampFaultProfile['segmentUid'],voltageDrop:lampWireFault.voltageDrop};
const wireFault=(s:SandboxState,side:LampSide):HarnessFault|null=>{const fault=caseFor(s).lampFault;if(fault?.side!==side)return null;return fault.faultUid==='fault.0004'?'wire':fault.faultUid==='fault.0002'&&fault.location==='harness'?'supply':null;};
const installedWireFault=(s:SandboxState,side:LampSide)=>s.harness?.restored.includes(side)?null:wireFault(s,side);
const harnessOpen=(s:SandboxState)=>!!s.harness&&(s.harness.work.ends.length>0||s.harness.work.transmitter||!!s.harness.work.probe);
export const sandboxHarnessSafe=(s:SandboxState)=>s.isolated&&!s.command&&probeFree(s);
export const sandboxHarnessTone=(s:SandboxState,node:HarnessNode)=>s.harness&&s.harness.held&&sandboxHarnessSafe(s)&&s.harness.work.phase==='locate'&&s.harness.work.tool==='receiver'&&s.harness.work.transmitter&&s.harness.work.ends.length===2?harnessTone(s.harness.faultAtOpen,node):null;
const validSandboxHarness=(s:SandboxState)=>{const h=s.harness;if(h===undefined)return true;if(!h||!LAMP_SIDES.includes(h.side)||typeof h.held!=='boolean'||!Array.isArray(h.restored)||h.restored.length>1||h.restored.some(side=>!LAMP_SIDES.includes(side)||!wireFault(s,side)))return false;if(!validHarness(h.work,h.faultAtOpen))return false;const expected=installedWireFault(s,h.side);return (h.faultAtOpen===expected||h.faultAtOpen===wireFault(s,h.side)&&h.work?.phase==='ready'&&harnessResolved(h.work,h.faultAtOpen))&&(!harnessOpen(s)||s.isolated&&!s.command);};
const lampBranchCondition=(s:SandboxState,side:LampSide,beam:LampBeam='low'):{condition:LampCondition;profile:LampFaultProfile}=>{
 const fuse=lampFuseId(side,beam);if(lampFuseState(s).removed===fuse||lampFuseFailed(s,fuse))return {condition:lampFuseState(s).removed===fuse?'disconnected':'faulted',profile:lampFuseProfile};
 if(s.harness?.side===side&&harnessOpen(s))return {condition:'disconnected',profile:lampWireProfile};
 const wire=installedWireFault(s,side);if(wire)return {condition:'faulted',profile:wire==='wire'?lampWireProfile:lampContactProfile('supply')};
 const targets=LAMP_CONTACT_TARGETS.filter(target=>target.side===side),open=targets.find(target=>contactOpen(lampContactState(s,target).work));
 if(open)return {condition:'disconnected',profile:lampContactProfile(open.path)};
 const damaged=targets.find(target=>lampContactDamaged(s,target));
 return {condition:damaged?'faulted':'healthy',profile:lampContactProfile(damaged?.path??'ground')};
};
export type SandboxState={caseUid:string;index:number;done:boolean;isolated:boolean;command:boolean;meterHeld:boolean;meter:LabMeterState;ke?:KeComponents;keRelay?:PartSwapWork;injector?:InjectorWork;mpiModule?:PartSwapWork;rpmPath?:CkpWork;dfPath?:CkpWork;mpiCommands?:{selected:number;work:CkpWork;repaired:number[]};battery:BatteryWork;ignition:IgnitionWork;timing?:ClassicTimingState;regime?:TimingRegime;centrifugal?:PartSwapWork;advanceChecked?:boolean;pump?:PumpWork;carbNeedle?:PartSwapWork;carbMetering?:PartSwapWork;carbFilter?:PartSwapWork;airFilter?:PartSwapWork;exhaust?:PartSwapWork;pressurePoint?:'filter'|'exhaust'|null;starterFeed?:StarterFeed;starterGround?:StarterFeed;starterControl?:StarterFeed;ignitionFeed?:StarterFeed;solenoid?:PartSwapWork;lights?:boolean;beam?:LampBeam;secondary?:SecondaryWork;valve?:ValveWork;feelerHeld?:boolean;intake?:IntakeWork;tracer?:TracerState;tracerHeld?:boolean;oil?:OilWork;cooling?:CoolingWork;mapped?:SandboxMappedWork;charge?:ChargeWork;chargeLoad?:boolean;lampGrounds?:Partial<Record<LampSide,LampContact>>;lampContacts?:LampContacts;lampFuses?:LampFuseWork;harness?:SandboxHarness;lampSwitch?:PartSwapWork;lightRelays?:Partial<Record<LampBeam,PartSwapWork>>;lightRelayBench?:boolean;switchBenchClosed?:boolean;records:string[];message:string};
export type SandboxAction={type:'dfPath';action:CkpAction}|{type:'mapped';action:MappedAction}|{type:'mpiCommandSelect';cylinder:number}|{type:'mpiCommand';action:CkpAction}|{type:'lightRelay';beam:LampBeam;action:LampSwitchAction}|{type:'ke';action:KeAction}|{type:'rpmPath';action:CkpAction}|{type:'injector';action:InjectorAction}|{type:'mpiModule';action:PartSwapAction}|{type:'enter'|'next'|'retry'|'power'|'start'|'finish'|'chargeLoad'|'takeMeter'|'returnMeter'|'record'|'fuel'|'chamberLevel'|'metering'|'compression'|'lights'|'air'|'takeFeeler'|'returnFeeler'|'takeTracer'|'returnTracer'|'recordTracer'}|{type:'observeCylinder'|'observeSpark'|'observeCompression'|'observeAir';cylinder:number}|{type:'oil';action:OilAction}|{type:'cooling';action:CoolingAction}|{type:'charge';action:ChargeWorkAction}|{type:'intake';action:IntakeAction}|{type:'tracer';action:TracerAction}|{type:'valve';action:ValveAction}|{type:'secondary';action:SecondaryAction}|{type:'openHarness';side:LampSide}|{type:'returnHarnessTool'}|{type:'harness';action:HarnessAction}|{type:'detachFeed';path?:VehicleContactPath}|{type:'detachLampContact';target:LampContactTarget}|{type:'beam';beam:LampBeam}|{type:'fuseRemove';side:LampFuseId}|{type:'fuseInstall';replacement:boolean}|{type:'lampContact';target:LampContactTarget;action:ContactAction}|{type:'meter';action:LabMeterAction}|{type:'battery';action:BatteryAction}|{type:'ignition';action:IgnitionAction}|{type:'timing';action:ClassicTimingAction}|{type:'regime';regime:TimingRegime}|{type:'centrifugal';action:PartSwapAction}|{type:'keRelay';action:PartSwapAction}|{type:'pump';action:PumpAction}|{type:'carbNeedle';action:PartSwapAction}|{type:'carbMetering';action:PartSwapAction}|{type:'carbFilter';action:PartSwapAction}|{type:'airFilter';action:PartSwapAction}|{type:'exhaust';action:PartSwapAction}|{type:'airPressure';point:'filter'|'exhaust'}|{type:'solenoid';action:PartSwapAction}|{type:'lampSwitch';action:LampSwitchAction}|{type:'feed';path?:VehicleContactPath;action:ContactAction};
const complaintFor=(s:SandboxState)=>data.complaints[caseFor(s).complaint as keyof typeof data.complaints];
export const sandboxComplaintCode=(s:SandboxState)=>caseFor(s).complaint;
export const sandboxComplaint=(s:SandboxState)=>text(complaintFor(s).titleTextUid as TextUid);
export const sandboxComplete=(s:SandboxState,debug=false)=>{const message=text(complaintFor(s).completeTextUid as TextUid);return debug?message.replace(/\s*\+100 XP · 1500 ₽$/,' · DEBUG: без награды.'):message;};
export const valveState=(s:SandboxState)=>s.valve??valveInitial();
const valveFault=(s:SandboxState)=>caseFor(s).valveFault as ValveFault;
export const sandboxChargeState=(s:SandboxState)=>s.charge??chargeWorkInitial('chargeControl');
const chargeFault=(s:SandboxState)=>caseFor(s).chargeFault as ChargeFault|null;
const chargeOpen=(s:SandboxState)=>sandboxChargeState(s).open;
// Persist physical/thermal state only; engine, load and held meter derive from the car.
type SandboxMappedWork=Omit<MappedWork,'engine'|'mode'|'meterHeld'|'meterPoint'>;
const mappedComponents=(w:MappedWork):SandboxMappedWork=>{const {engine,mode,meterHeld,meterPoint,...physical}=w;return physical;};
export const sandboxMappedState=(s:SandboxState)=>s.mapped??mappedComponents(mappedInitial((caseFor(s).mappedFault??null) as MappedPart|null));
export const sandboxMappedView=(s:SandboxState,engine:string):MappedWork=>({...sandboxMappedState(s),engine:engine==='running'||engine==='rough',mode:s.regime==='raised'?'load':'idle',meterHeld:s.meterHeld,meterPoint:null});
const mappedOpen=(s:SandboxState)=>sandboxMappedCooling(s)&&!!sandboxMappedState(s).removed;
const mappedHot=(s:SandboxState)=>sandboxMappedCooling(s)&&sandboxMappedState(s).heat>=MAPPED.limit;
export const coolingState=(s:SandboxState)=>s.cooling??coolingInitial();
const coolingFault=(s:SandboxState)=>caseFor(s).coolingFault as CoolingFault;
export const sandboxThermostatMoves=(s:SandboxState)=>coolingBenchMoves(coolingState(s),coolingFault(s));
export const sandboxRadiatorBenchFlow=(s:SandboxState)=>coolingState(s).bench&&coolingState(s).removed==='radiator'?radiatorCapacity(coolingState(s),coolingFault(s)):null;
export const oilState=(s:SandboxState)=>s.oil??oilInitial(caseFor(s).oilInitialLevel);
const oilFault=(s:SandboxState)=>caseFor(s).oilFault as OilFault;
const oilPressureFault=(s:SandboxState)=>(caseFor(s).pressureSenderFault??caseFor(s).pressureSwitchFault??null) as PressurePart|null;
export const sandboxOilSealWorn=(s:SandboxState)=>oilState(s).removed==='valveSeal'&&oilPartDamaged(oilState(s),oilFault(s),'valveSeal');
export const intakeState=(s:SandboxState)=>s.intake??intakeInitial();
const intakeFault=(s:SandboxState)=>caseFor(s).intakeFault as IntakeFault;
export const sandboxTracerState=(s:SandboxState)=>s.tracer??tracerInitial();
export const sandboxTracerSafe=(s:SandboxState)=>!!s.tracerHeld&&s.isolated&&!s.command&&probeFree(s)&&!airFilterOpen(s)&&!exhaustOpen(s)&&!intakeOpen(intakeState(s));
export const sandboxLeakAt=(s:SandboxState,zone:SmokeZone)=>intakeLeaks(intakeState(s),intakeFault(s),zone);
export const secondaryState=(s:SandboxState)=>s.secondary??secondaryInitial();
const secondaryFault=(s:SandboxState)=>caseFor(s).secondaryFault as SecondaryFault;
export const secondaryLeadAvailable=(s:SandboxState)=>s.isolated&&!s.command&&secondaryState(s).removed?.part==='lead';
const sandboxResistancePair=(s:SandboxState):readonly [string,string]|undefined=>!s.isolated||s.command?undefined:mappedOpen(s)?mappedTestPoints:pressureWork(oilState(s)).removed?pressureTestPoints:coolingState(s).removed==='fanSwitch'?fanSwitchTestPoints:coolingState(s).removed==='fanRelay'?fanRelayTestPoints:lampFuseState(s).removed?fuseTestPoints:removedLightRelay(s)?lightRelayBenchPoints:lampSwitchOpen(s)?switchTestPoints:secondaryLeadAvailable(s)?secondaryLeadPoints:s.ignition.stage==='removed'?ignitionBenchPoints:undefined;
export const sandboxResistance=(s:SandboxState):LabFixture['resistance']=>{
 const pair=sandboxResistancePair(s);if(!pair)return undefined;
 const fuse=lampFuseState(s).removed;
 return {pair,value:pair===mappedTestPoints?mappedPartOhms(sandboxMappedView(s,'stopped')):pair===pressureTestPoints?pressureBenchOhms(oilState(s),sandboxOilPressure(s)!,oilPressureFault(s)):pair===fanSwitchTestPoints?coolingFanSwitchOhms(coolingState(s),coolingFault(s)):pair===fanRelayTestPoints?coolingFanRelayOhms(coolingState(s),coolingFault(s)):fuse?(lampFuseFailed(s,fuse)?null:0):pair===lightRelayBenchPoints?(s.lightRelayBench&&lightRelayHealthy(s,removedLightRelay(s)!)?0:null):lampSwitchOpen(s)?(s.switchBenchClosed?lampSwitchResistance(s):null):pair===ignitionBenchPoints?ignitionSpecimenResistance(s.ignition,ignitionFault(s)):secondaryLeadOhms(secondaryState(s),secondaryFault(s)),isolated:true};
};
export const sandboxInitial=(index=0):SandboxState=>{
 const row=sandboxCaseAt(index);
 if(!row)throw Error('Unknown sandbox position');
 const complaint=data.complaints[row.complaint as keyof typeof data.complaints];
 return {caseUid:row.uid,index,done:false,isolated:false,command:false,meterHeld:false,meter:labMeterInitial(),battery:batteryInitial(),ignition:ignitionInitial(),records:[],message:text(row.complaint==='charge'&&sandboxIntegratedCharge({caseUid:row.uid})?'text.sandbox.charge.integratedInitial':complaint.initialTextUid as TextUid)};
};
const caseEntry=(s:SandboxState)=>sandboxCaseEntry(s.caseUid)!;
const caseFor=(s:SandboxState)=>caseEntry(s).row;
export const sandboxKeState=(s:SandboxState)=>s.ke??keComponents(keInitial((caseFor(s).keRetentionFault??null) as KePart|null));
// Single source of engine truth: derive the shared component's presentation
// from the whole car. Persist only pressure/temperature/parts, never a second engine.
export function sandboxKeView(s:SandboxState,engine:EngineState):KeWork{
 const w=sandboxKeState(s);
 const running=engine==='running'||engine==='rough';
 return {...w,engine:running?'running':s.command?'no-start':'stopped',hotRestart:running&&keHotRequest(w)&&keResolved(w)};
}
const keOpen=(s:SandboxState)=>sandboxUsesKe(s)&&!!sandboxKeState(s).removed;
// Cold save boundary only; the reducer maintains the canonical identity.
export function migrateSandbox(raw:unknown):SandboxState|null{
 const identity=resolveSandboxIdentity(raw);
 if(!identity)return null;
 const s={...(raw as SandboxState),...identity};
 return validSandbox(s)?s:null;
}
export const sandboxInjectorState=(s:SandboxState)=>s.injector??injectorInitial();
export const sandboxInjectorFaulted=(s:SandboxState)=>!!caseFor(s).centralInjectorOpen||typeof caseFor(s).mpiInjectorOpen==='number';
export const sandboxInjectorFailedCylinder=(s:SandboxState)=>caseFor(s).mpiInjectorOpen??(sandboxUsesMpi(s)?3:1);
export const sandboxInjectorKind=(s:SandboxState)=>sandboxUsesMpi(s)?'injectorOpen' as const:'monoInjectorOpen' as const;
export const mpiModuleState=(s:SandboxState)=>s.mpiModule??partSwapInitial();
const mpiModuleOpen=(s:SandboxState)=>sandboxUsesMpi(s)&&mpiModuleState(s).stage==='removed';
export const sandboxRpmState=(s:SandboxState)=>s.rpmPath??ckpInitial();
export const sandboxRpmFaulted=(s:SandboxState)=>!!caseFor(s).rpmPathOpen;
const rpmProfiles={'tsz-to-mono':MONO_RPM,'ke-td':KE_TD,'vaz-ckp':CKP,'bfq-g28':BFQ_G28} as const;
export const sandboxRpmProfile=(s:SandboxState)=>rpmProfiles[sandboxRpmSignal(s) as keyof typeof rpmProfiles]??null;
export const sandboxMpiCommands=(s:SandboxState)=>{const spec=sandboxMpiSpec(s);return spec?.commandHarness===true;};
export const mpiCommandState=(s:SandboxState)=>s.mpiCommands??{selected:1,work:ckpInitial(),repaired:[]};
export const mpiCommandWork=(s:SandboxState)=>({...mpiCommandState(s).work,held:sandboxRpmState(s).held});
export const mpiCommandFaulted=(s:SandboxState,cylinder:number)=>caseFor(s).mpiCommandOpen===cylinder&&!mpiCommandState(s).repaired.includes(cylinder);
const mpiCommandOpen=(s:SandboxState)=>!!mpiCommandState(s).work.removed;
export const dfPathState=(s:SandboxState)=>s.dfPath??ckpInitial();
export const dfPathView=(s:SandboxState)=>({...dfPathState(s),held:sandboxRpmState(s).held});
export const dfWireFaulted=(s:SandboxState)=>caseFor(s).dfWireOpen===true;
const dfOpen=(s:SandboxState)=>sandboxDfMonitor(s)&&!!dfPathState(s).removed;
const rpmOpen=(s:SandboxState)=>!!sandboxRpmProfile(s)&&!!sandboxRpmState(s).removed;
const injectionOpen=(s:SandboxState)=>(sandboxUsesMono(s)||sandboxUsesMpi(s))&&injectorOpen(sandboxInjectorState(s));
export const sandboxTimingState=(s:SandboxState)=>s.timing??classicTimingInitial(caseFor(s).crankTimingOffset??0);
export const sandboxTimingDisplacement=(s:SandboxState)=>sandboxTimingState(s).advance-classicTimingInitial(caseFor(s).crankTimingOffset??0).advance;
export const centrifugalState=(s:SandboxState)=>s.centrifugal??partSwapInitial();
const centrifugalOpen=(s:SandboxState)=>centrifugalState(s).stage==='removed';
const centrifugalMoves=(s:SandboxState)=>!caseFor(s).centrifugalSeized||centrifugalState(s).installed==='replacement';
export const centrifugalBenchSpread=(s:SandboxState)=>!!s.advanceChecked&&centrifugalOpen(s)&&centrifugalMoves(s);
const advanceMessages={removed:'text.sandbox.advance.removed',inspect:'text.sandbox.advance.inspectHealthy',selectedOld:'text.sandbox.advance.selectedOld',selectedNew:'text.sandbox.advance.selectedNew',installed:'text.sandbox.advance.installed'} as const;
const ignitionFault=(s:SandboxState)=>caseFor(s).coilOpen?'ignitionCoil' as const:caseFor(s).breakerOpen?'ignitionBreaker' as const:undefined;
export function sandboxSnapshot(s:SandboxState){
 const fault=caseFor(s).batteryWeak&&!s.battery.charged?'battery':feedDamaged(s,'supply')?'starterSupply':feedDamaged(s,'ground')?'starterGround':undefined;
 const timing=sandboxTimingState(s),mono=sandboxUsesMono(s),mpi=sandboxUsesMpi(s),carb=sandboxUsesCarb(s),ke=sandboxUsesKe(s),classic=sandboxClassicIgnition(s),chargeProfile=sandboxIntegratedCharge(s),electricCooling=sandboxElectricCooling(s);
 const assembled=!keOpen(s)&&!rpmOpen(s)&&!dfOpen(s)&&!mpiCommandOpen(s)&&!injectionOpen(s)&&!mpiModuleOpen(s)&&!centrifugalOpen(s)&&!timing.unlocked&&!s.battery.detached&&!ignitionOpen(s.ignition)&&!supplyPartOpen(s)&&!feedOpen(s)&&!solenoidOpen(s)&&!secondaryOpen(secondaryState(s))&&!valveState(s).coverOpen&&!intakeOpen(intakeState(s))&&!tracerConnected(sandboxTracerState(s))&&!oilOpen(oilState(s))&&oilLevelSafe(oilState(s))&&!coolingOpen(coolingState(s))&&!coolingHot(coolingState(s))&&!mappedOpen(s)&&!mappedHot(s)&&!chargeOpen(s)&&!openLampContact(s)&&!lampFuseState(s).removed&&!harnessOpen(s)&&!lampSwitchOpen(s)&&!removedLightRelay(s);
 const canPower=!s.isolated&&!s.battery.detached;
 const lights=canPower&&sandboxLightSystem(s)&&!!s.lights,switchResistance=lampSwitchResistance(s),closed=lights&&!lampSwitchOpen(s)&&switchResistance!==null;
 const dual=sandboxDualBeam(s),lightSpec=sandboxLightingSpec(s),beam:LampBeam=dual&&s.beam==='high'?'high':'low';
 const relaySpec=lampRelaySpec(s),relayCommand=(mode:LampBeam)=>lights&&(mode===beam||!!relaySpec?.highKeepsLow&&beam==='high'&&mode==='low');
 const relayContact=(mode:LampBeam)=>!relaySpec||lightRelayState(s,mode).stage==='mounted'&&lightRelayHealthy(s,mode);
 const branch=(side:LampSide,sourceVoltage:number,mode:LampBeam=beam,loaded=lights)=>{const {condition,profile}=lampBranchCondition(s,side,mode);const filamentOhms=mode==='high'&&lightSpec&&'highW' in lightSpec&&typeof lightSpec.highW==='number'&&typeof lightSpec.lowW==='number'?HEADLAMP_FILAMENT*lightSpec.lowW/lightSpec.highW:HEADLAMP_FILAMENT;return headlampSnapshot({loaded,isolated:!canPower,sourceVoltage,condition,filamentOhms},profile);};
 // A one-volt virtual source gives each linear branch's conductance before solving the common supply.
 const branchConductance=closed?BEAMS.filter(mode=>relayCommand(mode)&&relayContact(mode)).reduce((total,mode)=>total+LAMP_SIDES.reduce((sum,side)=>sum+branch(side,1,mode,true).totalCurrent,0),0):0;
 // The common series contact drops voltage in proportion to the sum of the two branch currents.
 const switchFactor=1+(switchResistance??0)*branchConductance;
 const lightConductance=branchConductance/switchFactor+(relaySpec?BEAMS.filter(mode=>relayCommand(mode)&&lightRelayState(s,mode).stage==='mounted').length*relaySpec.coilConductance:0);
 const fanCircuit=coolingFanResult(coolingState(s),coolingFault(s),electricCooling,canPower);
 const accessoryConductance=lightConductance+(electricCooling&&fanCircuit.energized?electricCooling.fanConductance:0)+(electricCooling&&fanCircuit.coilEnergized?electricCooling.coilConductance??0:0)+(chargeProfile&&canPower&&s.chargeLoad?chargeProfile.loadConductance:0);
 const chargeLoaded=accessoryConductance>0;
 const startRequested=s.command&&canPower&&assembled,commandReachesStarter=startRequested&&!feedDamaged(s,'control');
 const mainContactCloses=commandReachesStarter&&!solenoidContactFailed(s);
 const trial=starterCircuit(fault,mainContactCloses,accessoryConductance);
 const canCrank=mainContactCloses&&trial.starterVoltage>=9;
 const ignitionSupplied=startRequested&&!feedDamaged(s,'ignition');
 const rpmProfile=sandboxRpmProfile(s),rpmSource=!!rpmProfile&&canCrank&&(mpi||ignitionSupplied);
 const rpmInput=!!rpmProfile&&pulsePathPresent(rpmProfile,sandboxRpmState(s),'ecu',rpmSource,sandboxRpmFaulted(s));
 const spark=canCrank&&(classic?ignitionPrimaryCycle(s.ignition,ignitionFault(s),ignitionSupplied):ignitionSupplied&&(!mpi||rpmInput));
 const mpiSpec=sandboxMpiSpec(s),mpiModule=mpiModuleState(s);
 // A paired primary channel and its series secondary path are independent of MPI commands.
 const sparkAt=(cylinder:number)=>{if(!mpiSpec)return secondarySpark(secondaryState(s),secondaryFault(s),cylinder,spark);
  const index=mpiSpec.ignitionPairs.findIndex(pair=>pair.includes(cylinder)),pair=mpiSpec.ignitionPairs[index];
  return !!pair&&mpiModule.stage==='mounted'&&(mpiModule.installed==='replacement'||caseFor(s).mpiIgnitionPairOpen!==index)&&pair.every(c=>secondarySpark(secondaryState(s),secondaryFault(s),c,spark));
 };
 const deliveredFuel=(cylinder:number,fuel:number)=>!mpi||((!sandboxMpiCommands(s)||pulsePathPresent(MPI_COMMAND,dfMonitorProfile,ckpInitial(),'ecu',rpmInput,mpiCommandFaulted(s,cylinder)))&&injectorCylinderResponds(sandboxInjectorState(s),cylinder,'injectorOpen',sandboxInjectorFaulted(s),sandboxInjectorFailedCylinder(s)))?fuel:0;
 // Starter authorization and rotation are functional inputs of the safety relay.
 // No OEM timing or pinout: a failed power contact cannot energize the pump,
 // even when the crank request and TD input are both valid.
 const kePumpOutput=ke&&canPower&&keRelayState(s).stage==='mounted'&&!keRelayFailed(s)&&(commandReachesStarter||rpmInput);
 // Four independent prerequisites. The pump feeds the common carburetor in
 // this configuration; each cylinder has its own secondary and mechanical state.
 const pump=pumpState(s),fuelDelivery=canCrank&&(!ke||kePumpOutput)&&(!carb||pump.stage==='mounted'&&(!caseFor(s).pumpFailed||pump.installed==='replacement'));
 // Start/idle prerequisites are evaluated before the selected increased demand.
 // A reduced raised-mode response must not silently switch the engine to idle.
 const airFor=(regime:TimingRegime)=>intakeFlow(canCrank,regime,airFilterRestricted(s),exhaustRestricted(s));
 const idleAir=airFor('idle'),raisedAir=airFor('raised');
 const supplyFor=(regime:TimingRegime,airFraction:number)=>{
  if(carb)return carburetorSupply(canCrank,regime,fuelDelivery,!carbNeedleBlocked(s),filterRestricted(s),meteringRestricted(s),airFraction);
  const demand=(regime==='raised'?data.fuelSupply.raisedDemand:data.fuelSupply.idleDemand)*airFraction;
  const delivers=fuelDelivery&&(ke?keStartAllowed(sandboxKeState(s)):rpmInput&&(mpi||injectorResolved(sandboxInjectorState(s),'monoInjectorOpen',sandboxInjectorFaulted(s))));
  return {demand,replenished:delivers?demand:0,fraction:delivers?1:0,level:null,meteredFuel:delivers?INTAKE.nominalFuel:0};
 };
 const idleFuel=supplyFor('idle',idleAir.fraction);
 const idleCylinders=CYLINDERS.map(cylinder=>{
  const mechanics=cylinderMechanics(valveState(s),valveFault(s),cylinder);
  const mix=intakeMixture(intakeState(s),intakeFault(s),cylinder,mechanics.air*idleAir.fraction,deliveredFuel(cylinder,idleFuel.meteredFuel)*idleAir.fraction);
  const compression=canCrank?mechanics.compression:0;
  const sparkOK=sparkAt(cylinder);
  return {cylinder,...mix,spark:sparkOK,compression,active:canCrank&&mechanics.airOK&&mix.mixtureOK&&sparkOK&&(!classic||classicTimingUsable(timing))&&mechanics.compressionOK};
 });
 const compression=canCrank&&idleCylinders.every(c=>c.compression>=VALVE.compressionMinimum);
 const count=idleCylinders.filter(c=>c.active).length;
 const engine:EngineState=!s.command?'stopped':!canPower||!assembled?'blocked':!canCrank?'noCrank':count===CYLINDERS.length?'running':count?'rough':'cranking';
 const running=engine==='running'||engine==='rough',cf=chargeFault(s),charging=chargeFixture(cf??'chargeControl',!cf||chargeWorkResolved(sandboxChargeState(s),cf),running?(chargeLoaded?'load':'idle'):'off',!!chargeProfile&&'rippleDcMaintained' in chargeProfile&&chargeProfile.rippleDcMaintained===true);
 const coolingFan=coolingFanResult(coolingState(s),coolingFault(s),electricCooling,canPower,running);
 const regime:TimingRegime=running&&s.regime==='raised'?'raised':'idle';
 const oilPressure=pressureResult(oilState(s),sandboxOilPressure(s),oilPressureFault(s),running,regime,canPower&&s.command);
 const actualAngle=classicTimingAngle(timing,regime,centrifugalMoves(s));
 const raisedFuel=supplyFor('raised',raisedAir.fraction),currentFuel=regime==='raised'?raisedFuel:idleFuel,currentAir=regime==='raised'?raisedAir:idleAir;
 // Per-cylinder airflow reflects the current upstream restriction, with downstream leak independent.
 const cylinders=regime==='raised'?idleCylinders.map(c=>({...c,...intakeMixture(intakeState(s),intakeFault(s),c.cylinder,c.meteredAir*raisedAir.fraction,deliveredFuel(c.cylinder,raisedFuel.meteredFuel)*raisedAir.fraction)})):idleCylinders;
 const air=canCrank&&currentAir.fraction===1&&cylinders.every(c=>c.air>=VALVE.airMinimum&&c.air<=INTAKE.nominalAirMax);
 const chamberLevel=currentFuel.level,meteredFuel=currentFuel.meteredFuel;
 // Relative steady-state response combines timing, baseline combustion
 // prerequisites and the represented available fuel fraction under demand.
 const raisedResponse=running?Math.round((!classic?100*count/CYLINDERS.length:classicRaisedResponse(timing,centrifugalMoves(s),count,CYLINDERS.length))*raisedAir.fraction*raisedFuel.meteredFuel/INTAKE.nominalFuel):0;
 const raisedReady=engine==='running'&&(!classic||classicRaisedUsable(timing,centrifugalMoves(s)))&&raisedAir.fraction===1&&raisedFuel.meteredFuel===INTAKE.nominalFuel;
 const healthyCharge=chargeFixture('chargeControl',true,'load');
 const chargeReady=running&&chargeLoaded&&charging.battery===healthyCharge.battery&&charging.generator===healthyCharge.generator&&charging.ripple===healthyCharge.ripple;
 const startActive=startRequested&&!running;
 const controlActive=commandReachesStarter&&!running;
 const motorPowered=mainContactCloses&&!running;
 const actual=starterCircuit(fault,motorPowered,accessoryConductance);
 const supply=canPower?(running?charging.battery:actual.batteryPlus):0;
 // The same terminal voltage supplies each parallel headlamp. With the switch off the switched terminal is at the fixture ground reference.
 const switchIn=canPower?supply:0,switchOut=closed?supply/switchFactor:0;
 const modeSupply=(mode:LampBeam)=>relayCommand(mode)&&relayContact(mode)?switchOut:0;
 const lowLeft=branch('left',modeSupply('low'),'low',relayCommand('low')),lowRight=branch('right',modeSupply('low'),'low',relayCommand('low'));
 const highLeft=branch('left',dual?modeSupply('high'):0,'high',dual&&relayCommand('high')),highRight=branch('right',dual?modeSupply('high'):0,'high',dual&&relayCommand('high'));
 const lamp=beam==='high'?highRight:lowRight,leftLamp=beam==='high'?highLeft:lowLeft;
 const lightRelayVoltages:Record<string,number>=relaySpec?Object.fromEntries(BEAMS.flatMap(mode=>[[lightRelayPoint(mode,'Supply'),canPower?supply:0],[lightRelayPoint(mode,'Out'),modeSupply(mode)],[lightRelayPoint(mode,'Command'),relayCommand(mode)?supply:0],[lightRelayPoint(mode,'Ground'),0]])):{};

 const highIndicator=dual&&beam==='high'&&highRight.nodes.fuseOut>0;
 // Functional acceptance covers both beam circuits, even if the player happened to select the healthy one.
 const otherBeam=beam==='high'?'low':'high';
 const lampReady=lights&&supply>=HEADLAMP_SOURCE&&(!relaySpec||BEAMS.every(mode=>relayContact(mode)))&&[lamp,leftLamp].every(l=>Math.abs(l.terminalVoltage-supply)<1e-8)&&(!dual||LAMP_SIDES.every(side=>Math.abs(branch(side,supply,otherBeam,true).terminalVoltage-supply)<1e-8));
 // AC component of the same common charging source (only the represented output-to-ground pairs).
 const acVoltage=['batteryPlus','generatorPlus'].flatMap(positive=>['batteryMinus','engineGround'].map(ground=>({pair:[positive,ground] as const,value:charging.ripple})));
 const resistance=sandboxResistance(s);
 const mappedWork=sandboxMappedCooling(s)?sandboxMappedView(s,engine):null;
 const mappedConductance=mappedWork?mappedCurrent(mappedWork)/100/MAPPED.heaterOhms:0;
 const chargeCurrents:Record<string,number>=chargeProfile?chargeBranchCurrents({running,powered:canPower,voltage:supply,emf:actual.emf,accessoryConductance:accessoryConductance+mappedConductance,starterCurrent:actual.current,baseDemand:chargeProfile.loadCurrentBaseA,acceptanceOhms:chargeProfile.batteryAcceptanceOhms}):{};
 const dfProfile=sandboxDfMonitor(s)?dfMonitorProfile(chargeLoaded||mappedConductance>0):null;
 const dfActive=!!dfProfile&&running&&canPower&&!chargeOpen(s);
 const dfReceived=!!dfProfile&&pulsePathPresent(dfProfile,dfPathView(s),'ecu',dfActive,dfWireFaulted(s));
 const dfStatus=dfActive?dfReceived?'ok':'fault':'off';
 const oilWarningPoints:Record<string,number>=oilPressure&&'contactClosed' in oilPressure?{oilWarningSignal:canPower&&s.command&&!oilPressure.contactClosed?supply:0,oilWarningGround:0}:{};
 const fixture:LabFixture={acVoltage,points:{...oilWarningPoints,...lightRelayVoltages,...(ke?{kePumpSupply:canPower?supply:0,kePumpOut:kePumpOutput?supply:0,kePumpGround:0}:{}),...(electricCooling?{fanSupply:canPower&&!coolingOpen(coolingState(s))?supply:0,fanOutput:canPower&&coolingFan.closed?supply:0,fanGround:0}:{}),...(electricCooling?.drive==='ecu-relay'?{fanCoilSupply:canPower?supply:0,fanControl:canPower&&!coolingFan.coilEnergized?supply:0}:{}),...(resistance?Object.fromEntries(resistance.pair.map(id=>[id,0])):{}),switchIn,switchOut,leftFuseIn:lowLeft.nodes.fuseIn,leftFuseOut:lowLeft.nodes.fuseOut,rightFuseIn:lowRight.nodes.fuseIn,rightFuseOut:lowRight.nodes.fuseOut,lampPlus:lowRight.nodes.lampPlus,lampMinus:lamp.nodes.lampMinus,leftLampPlus:lowLeft.nodes.lampPlus,leftLampMinus:leftLamp.nodes.lampMinus,...(dual?{leftHighFuseIn:highLeft.nodes.fuseIn,leftHighFuseOut:highLeft.nodes.fuseOut,rightHighFuseIn:highRight.nodes.fuseIn,rightHighFuseOut:highRight.nodes.fuseOut,leftLampHighPlus:highLeft.nodes.lampPlus,lampHighPlus:highRight.nodes.lampPlus}:{}),batteryPlus:canPower?supply:actual.emf,batteryMinus:0,starterPlus:canPower?(running?supply:actual.starterPlus):0,starterMinus:canPower?actual.starterMinus:0,startRequest:startActive?supply:0,starterControl:controlActive?supply:0,starterMotor:canPower?(motorPowered?actual.starterPlus:actual.starterMinus):0,ignitionSupplyIn:startRequested?supply:0,coilFeed:ignitionSupplied?supply:0,engineGround:canPower?actual.starterMinus:0,generatorPlus:canPower?(running?charging.generator:supply):0},wires:{...chargeCurrents,...(mappedWork?{mappedHeater:mappedCurrent(mappedWork)/100*supply/MAPPED.heaterOhms}:{}),...(electricCooling?.drive==='ecu-relay'?{fanMotor:coolingFan.running?supply*electricCooling.fanConductance:0}:{}),starter:canPower?actual.current:0,lamp:lowRight.mainCurrent,leftLamp:lowLeft.mainCurrent,...(dual?{lampHigh:highRight.mainCurrent,leftLampHigh:highLeft.mainCurrent}:{})},...(resistance?{resistance}:{})};
 return {engine,dfProfile,dfActive,dfReceived,dfStatus,oilPressure,canCrank,spark,rpmSource,rpmInput,chargeLoaded,coolingFan,regime,actualAngle,lowLeft,lowRight,highLeft,highRight,raisedResponse,raisedReady,timingObservation:classicTimingObservation(timing,canCrank,!!cylinders.find(c=>c.cylinder===CLASSIC_TIMING.referenceCylinder)?.spark,actualAngle),meteredFuel,fuelDelivery,chamberLevel,replenished:currentFuel.replenished,demand:currentFuel.demand,airDelivered:currentAir.delivered,airDemand:currentAir.demand,filterDrop:currentAir.filterDrop,exhaustPressure:currentAir.exhaustPressure,filterBaseline:currentAir.filterBaseline,exhaustBaseline:currentAir.exhaustBaseline,compression,air,cylinders,lamp,leftLamp,beam,highIndicator,lampReady,fixture,chargeReady};
}
const probeFree=(s:SandboxState)=>!s.meter.red&&!s.meter.black&&!s.meter.wire&&!s.ignition.first&&!s.ignition.second&&sandboxTimingState(s).pickup===null&&!s.rpmPath?.A&&!s.rpmPath?.B&&!s.mpiCommands?.work.A&&!s.mpiCommands?.work.B&&!s.mapped?.scannerConnected&&!s.dfPath?.A&&!s.dfPath?.B;
export function sandboxReduce(s:SandboxState,a:SandboxAction):SandboxState{
 const say=(message:string)=>({...s,message}),model=sandboxSnapshot(s);
 if(a.type==='enter')return s;
 const mono=sandboxUsesMono(s),mpi=sandboxUsesMpi(s),ke=sandboxUsesKe(s),classic=sandboxClassicIgnition(s),carb=sandboxUsesCarb(s),chargeProfile=sandboxIntegratedCharge(s),electricCooling=sandboxElectricCooling(s);
 if(a.type==='ke'){
  if(!ke)return s;
  const act=a.action,w=sandboxKeView(s,model.engine);
  if(s.command&&['cool','soak','remove','replace','reinstall'].includes(act.type))return say('Останови двигатель.');
  if(act.type==='remove'&&(!probeFree(s)||oilOpen(oilState(s))||coolingOpen(coolingState(s))||chargeOpen(s)||feedOpen(s)||supplyPartOpen(s)||secondaryOpen(secondaryState(s))||s.battery.detached||solenoidOpen(s)||intakeOpen(intakeState(s))||tracerConnected(sandboxTracerState(s))))return say('Собери соседние узлы и сними приборы.');
  const r=keReduce(w,act,s.isolated);
  return r.state===w?say(r.message):{...s,ke:keComponents(r.state),message:r.message};
 }
 if(keOpen(s)&&['oil','cooling','charge','keRelay','rpmPath','start','power','battery','detachFeed','feed','solenoid','secondary','airFilter','exhaust','intake','tracer'].includes(a.type))return say('Установи снятый компонент KE.');
 if((!sandboxHasSystem(s,'cooling')||sandboxMappedCooling(s))&&a.type==='cooling'||!sandboxHasSystem(s,'charging')&&a.type==='charge'||!sandboxHasSystem(s,'oil')&&a.type==='oil')return s;
 if(!classic&&['takeFeeler','returnFeeler','valve','timing','centrifugal','ignition'].includes(a.type)||!carb&&['pump','carbNeedle','carbMetering','carbFilter','chamberLevel'].includes(a.type))return s;
 if(a.type==='meter'&&a.action.type==='probe'&&!sandboxHasSystem(s,'charging')&&a.action.point==='generatorPlus')return s;
 if(!sandboxLightSystem(s)&&a.type==='meter'&&(a.action.type==='probe'&&/^(lamp|leftLamp|leftFuse|rightFuse)/.test(a.action.point)))return s;
 if(pressureWork(oilState(s)).removed&&['rpmPath','injector','charge','cooling','battery','detachFeed','feed','solenoid','secondary','airFilter','exhaust','intake','tracer'].includes(a.type))return say('Установи снятый датчик давления.');
 if(a.type==='chargeLoad'){
  if(!chargeProfile)return s;
  if(s.isolated||s.battery.detached||chargeOpen(s))return say(text('text.sandbox.lightsPower'));
  return {...s,chargeLoad:!s.chargeLoad,message:text(s.chargeLoad?'text.sandbox.charge.integratedLoadOff':'text.sandbox.charge.integratedLoadOn')};
 }
 if(a.type==='meter'&&a.action.type==='probe'&&Object.hasOwn(KE_PUMP_POINTS,a.action.point)&&!ke)return s;
 if(mpiCommandOpen(s)&&a.type!=='mpiCommand'&&a.type!=='retry'&&a.type!=='mpiCommandSelect'&&!(a.type==='rpmPath'&&['take','return','clear'].includes(a.action.type)))return say('Установи снятый контакт форсунки.');
 if(mappedOpen(s)&&a.type!=='mapped'&&a.type!=='retry'&&a.type!=='meter'&&a.type!=='takeMeter'&&a.type!=='returnMeter'&&a.type!=='record')return say('Установи снятый узел F265.');
 if(a.type==='mapped'){
  if(!sandboxMappedCooling(s)||s.done)return s;
  const act=a.action,w=sandboxMappedView(s,model.engine);
  if(act.type==='mode'||'tool' in act&&act.tool==='meter')return s;
  if(['remove','replace','reinstall'].includes(act.type)&&(!probeFree(s)||mpiModuleOpen(s)||rpmOpen(s)||injectionOpen(s)||mpiCommandOpen(s)||feedOpen(s)||supplyPartOpen(s)||secondaryOpen(secondaryState(s))||intakeOpen(intakeState(s))||s.battery.detached||solenoidOpen(s)))return say('Собери соседние узлы и сними приборы.');
  if(act.type==='connect'&&(s.isolated||w.removed))return say('Собери контур и восстанови питание.');
  const r=mappedReduce(w,act,s.isolated);
  return {...s,mapped:mappedComponents(r.state),...(r.state.heat>=MAPPED.limit?{command:false,regime:'idle' as const}:{}),message:r.message};
 }
 if(dfOpen(s)&&a.type!=='dfPath'&&a.type!=='retry'&&!(a.type==='rpmPath'&&['take','return','clear'].includes(a.action.type)))return say('Восстанови сигнальный разъём генератора.');
 if(a.type==='dfPath'){
  if(!sandboxDfMonitor(s)||s.done||!model.dfProfile)return s;
  const act=a.action,w=dfPathView(s);
  if(act.type==='take'||act.type==='return')return s;
  if(act.type==='connect'&&(sandboxRpmState(s).A||sandboxRpmState(s).B||s.mpiCommands?.work.A||s.mpiCommands?.work.B))return say('Сними адаптеры осциллографа с другого узла.');
  if(act.type==='remove'&&(!probeFree(s)||chargeOpen(s)||mpiModuleOpen(s)||rpmOpen(s)||injectionOpen(s)||mpiCommandOpen(s)||mappedOpen(s)||feedOpen(s)||supplyPartOpen(s)||secondaryOpen(secondaryState(s))||intakeOpen(intakeState(s))||s.battery.detached||solenoidOpen(s)))return say('Собери соседние узлы и сними приборы.');
  const r=pulseWorkReduce(w,act,s.command,s.isolated,model.dfProfile);
  return {...s,dfPath:r.state,message:r.message};
 }
 if(a.type==='mpiCommandSelect'){
  if(!sandboxMpiCommands(s)||!CYLINDERS.includes(a.cylinder))return s;
  const state=mpiCommandState(s);
  if(state.work.A||state.work.B||state.work.removed)return say('Сними адаптеры и собери разъём перед сменой цилиндра.');
  return {...s,mpiCommands:{...state,selected:a.cylinder,work:ckpInitial()},message:'Выбран разъём форсунки '+a.cylinder};
 }
 if(a.type==='mpiCommand'){
  if(!sandboxMpiCommands(s))return s;
  const state=mpiCommandState(s),act=a.action;
  if(act.type==='take'||act.type==='return')return s;
  if(act.type==='connect'&&(sandboxRpmState(s).A||sandboxRpmState(s).B||s.dfPath?.A||s.dfPath?.B))return say('Сними адаптеры осциллографа с другого узла.');
  if(act.type==='remove'&&(!probeFree(s)||injectionOpen(s)||mpiModuleOpen(s)||rpmOpen(s)||feedOpen(s)||supplyPartOpen(s)||secondaryOpen(secondaryState(s))||intakeOpen(intakeState(s))||s.battery.detached||solenoidOpen(s)))return say('Собери соседние узлы и сними приборы.');
  const r=pulseWorkReduce(mpiCommandWork(s),act,s.command,s.isolated,MPI_COMMAND);
  const repaired=r.state.serviced.includes('harness')?[...new Set([...state.repaired,state.selected])]:state.repaired;
  return {...s,mpiCommands:{...state,work:{...r.state,held:r.state.held},repaired},message:r.message};
 }
 if(a.type==='rpmPath'){
  const profile=sandboxRpmProfile(s);if(!profile)return s;
  const act=a.action;
  if(act.type==='connect'&&(s.mpiCommands?.work.A||s.mpiCommands?.work.B||s.dfPath?.A||s.dfPath?.B))return say('Сними адаптеры осциллографа с другого узла.');
  if(act.type==='remove'&&(mpiModuleOpen(s)||chargeOpen(s)||injectionOpen(s)||feedOpen(s)||supplyPartOpen(s)||secondaryOpen(secondaryState(s))||intakeOpen(intakeState(s))||tracerConnected(sandboxTracerState(s))||s.battery.detached||solenoidOpen(s)||s.meter.red||s.meter.black||s.meter.wire))return say('Собери соседние узлы и сними приборы.');
  const r=pulseWorkReduce(sandboxRpmState(s),act,s.command,s.isolated,profile);
  return {...s,rpmPath:r.state,...(s.dfPath&&(act.type==='return'||act.type==='clear')?{dfPath:{...s.dfPath,A:null,B:null,held:r.state.held}}:{}),...(s.mpiCommands&&(act.type==='return'||act.type==='clear')?{mpiCommands:{...s.mpiCommands,work:{...s.mpiCommands.work,A:null,B:null,held:r.state.held}}}:{}),message:r.message};
 }
 if(a.type==='injector'){
  if(!mono&&!mpi)return s;
  const r=injectorReduce(sandboxInjectorState(s),a.action,s.isolated&&!s.command&&probeFree(s)&&!mpiModuleOpen(s)&&!rpmOpen(s)&&!coolingOpen(coolingState(s))&&!feedOpen(s)&&!supplyPartOpen(s)&&!secondaryOpen(secondaryState(s))&&!s.battery.detached&&!solenoidOpen(s)&&!intakeOpen(intakeState(s))&&!tracerConnected(sandboxTracerState(s)),sandboxInjectorKind(s),sandboxInjectorFaulted(s),sandboxInjectorFailedCylinder(s));
  return {...s,injector:r.state,message:r.message};
 }
 if(mpiModuleOpen(s)&&['power','start','battery','detachFeed','feed','solenoid','secondary','injector','rpmPath','intake','tracer','airFilter','exhaust'].includes(a.type))return say('Установи модуль зажигания.');
 if(mpi&&(rpmOpen(s)||injectionOpen(s))&&['power','start','battery','detachFeed','feed','solenoid','secondary','mpiModule','intake','tracer','airFilter','exhaust'].includes(a.type))return say('Восстанови разобранный узел.');
 if(a.type==='mpiModule'){
  if(!mpi||s.done)return s;
  if(s.command||!s.isolated||!probeFree(s)||injectionOpen(s)||rpmOpen(s)||coolingOpen(coolingState(s))||feedOpen(s)||secondaryOpen(secondaryState(s))||solenoidOpen(s)||s.battery.detached)return say(text('text.sandbox.safe'));
  const w=mpiModuleState(s),action=a.action.type==='select'&&a.action.part==='original'?{type:'select' as const,part:w.installed}:a.action;
  const r=partSwap(w,action);if(!r)return s;
  return {...s,mpiModule:r.state,message:r.event==='removed'?'Модуль снят.':r.event==='installed'?'Модуль установлен.':'Деталь выбрана.'};
 }
 if(rpmOpen(s)&&ke&&['charge','keRelay','power','start','battery','detachFeed','feed','solenoid','secondary','airFilter','exhaust','intake','tracer'].includes(a.type))return say('Восстанови сигнальный жгут.');
 if(mono){
  if(a.type==='cooling'&&!electricCooling)return s;
  if(a.type==='charge'&&!chargeProfile)return s;
  if(a.type==='oil'&&!sandboxOilPressure(s))return s;
  if(rpmOpen(s)&&['power','start','charge','battery','detachFeed','feed','solenoid','secondary','airFilter','exhaust','intake','tracer','oil'].includes(a.type))return say('Восстанови сигнальный жгут.');
  if(injectionOpen(s)&&['power','start','charge','battery','detachFeed','feed','solenoid','secondary','airFilter','exhaust','intake','tracer','oil'].includes(a.type))return say('Восстанови соединение форсунки.');
  if(a.type==='meter'&&a.action.type==='probe'&&!chargeProfile&&a.action.point==='generatorPlus')return s;
 }
 if(a.type==='meter'&&a.action.type==='probe'&&Object.hasOwn(data.oil.warningPoints,a.action.point)){const p=sandboxOilPressure(s);if(!p||!isSinglePressureSwitch(p))return s;}
 if(a.type==='meter'&&a.action.type==='probe'&&Object.hasOwn(data.lighting.relayPoints,a.action.point)&&!lampRelaySpec(s))return s;
 if(removedLightRelay(s)&&['power','start','fuseRemove','detachLampContact','battery','rpmPath','injector','mpiModule','charge','cooling','oil','detachFeed','feed','solenoid','secondary','intake','tracer','airFilter','exhaust'].includes(a.type))return say('Установи снятое реле фар.');
 if(a.type==='lightRelay'){
  if(!lampRelaySpec(s)||s.done||!BEAMS.includes(a.beam))return s;
  const removed=removedLightRelay(s);
  if(s.command||!s.isolated||removed&&removed!==a.beam)return say('Останови двигатель, отключи питание и собери соседние узлы.');
  if(a.action.type==='benchToggle')return removed===a.beam?{...s,lightRelayBench:!s.lightRelayBench,message:s.lightRelayBench?'Команда снята.':'Команда подана.'}:s;
  if(!probeFree(s)||a.action.type==='remove'&&(lampFuseState(s).removed||chargeOpen(s)||coolingOpen(coolingState(s))||oilOpen(oilState(s))||s.battery.detached||openLampContact(s)||rpmOpen(s)||injectionOpen(s)||mpiModuleOpen(s)||feedOpen(s)||secondaryOpen(secondaryState(s))||intakeOpen(intakeState(s))))return say(text('text.sandbox.safe'));
  const w=lightRelayState(s,a.beam),act=a.action.type==='select'&&a.action.part==='original'?{type:'select' as const,part:w.installed}:a.action;
  const r=partSwap(w,act);if(!r)return s;
  return {...s,lightRelays:{...s.lightRelays,[a.beam]:r.state},lightRelayBench:false,message:r.event==='removed'?'Реле снято.':r.event==='installed'?'Реле установлено.':'Деталь выбрана.'};
 }
 if(!sandboxDualBeam(s)&&a.type==='meter'&&a.action.type==='probe'&&highPoint(a.action.point))return s;
 if(!sandboxLightSystem(s)&&['lights','fuseRemove','fuseInstall','detachLampContact','lampContact','openHarness','harness','returnHarnessTool'].includes(a.type))return s;
 if(!sandboxDirectLightSwitch(s)&&(['openHarness','harness','returnHarnessTool'].includes(a.type)||a.type==='lampSwitch'||a.type==='meter'&&a.action.type==='probe'&&/^switch/.test(a.action.point)))return s;
 if(a.type==='next'){const next=caseEntry(s).index+1;return s.done&&next<data.cases.length?sandboxInitial(next):s;}
 if(a.type==='retry')return s.done?s:sandboxInitial(caseEntry(s).index);
 if(a.type==='takeMeter')return {...s,meterHeld:true,meter:{...labMeterInitial(),mode:'V'},ignition:{...s.ignition,first:null,second:null}};
 if(a.type==='returnMeter')return {...s,meterHeld:false,meter:labMeterInitial(),ignition:{...s.ignition,first:null,second:null}};
 if(a.type==='takeFeeler')return {...s,feelerHeld:true};
 if(a.type==='returnFeeler')return {...s,feelerHeld:false,valve:{...valveState(s),gauge:null,inserted:false}};
 if(a.type==='takeTracer')return {...s,tracerHeld:true};
 if(a.type==='returnTracer')return tracerConnected(sandboxTracerState(s))?say(text('text.sandbox.intake.disconnect')):{...s,tracerHeld:false,tracer:tracerInitial()};
 if(a.type==='timing'){
  const w=sandboxTimingState(s),action=a.action;
  const change=(timing:ClassicTimingState,msg:TextUid)=>({...s,timing,message:text(msg)});
  if(action.type==='take')return change({...w,held:true},'text.sandbox.timing.taken');
  if(action.type==='return'||action.type==='clear'){
   if(s.command&&w.pickup!==null)return say(text('text.sandbox.timing.stop'));
   return change({...w,held:action.type==='return'?false:w.held,pickup:null,aimed:false},action.type==='return'?'text.sandbox.timing.off':'text.sandbox.timing.clear');
  }
  if(s.done)return s;
  if(action.type==='pickup'||action.type==='aim'){
   if(!w.held)return say(text('text.sandbox.timing.needTool'));
   if(action.type==='pickup'){
    if(s.command)return say(text('text.sandbox.timing.stop'));
    if(s.isolated||s.battery.detached||centrifugalOpen(s)||w.unlocked||ignitionOpen(s.ignition)||secondaryOpen(secondaryState(s))||openFeed(s)==='ignition')return say(text('text.sandbox.assemble'));
    if(!CYLINDERS.some(c=>c===action.cylinder))return s;
    return change({...w,pickup:action.cylinder,aimed:false},'text.sandbox.timing.pickup');
   }
   if(w.pickup===null)return say(text('text.sandbox.timing.unattached'));
   const timing={...w,aimed:true},obs=classicTimingObservation(timing,model.canCrank,!!model.cylinders.find(c=>c.cylinder===CLASSIC_TIMING.referenceCylinder)?.spark,model.actualAngle);
   return {...s,timing,message:obs.kind==='angle'?classicTimingLabel(obs.angle):text(('text.sandbox.timing.'+obs.kind) as TextUid)};
  }
  if(!s.isolated||s.command||!probeFree(s))return say(text('text.sandbox.safe'));
  if(centrifugalOpen(s)||ignitionOpen(s.ignition)||secondaryOpen(secondaryState(s))||openFeed(s)==='ignition')return say(text('text.sandbox.assemble'));
  if(action.type==='unlock'&&!w.unlocked)return change({...w,unlocked:true},'text.sandbox.timing.unlock');
  if(action.type==='lock'&&w.unlocked)return change({...w,unlocked:false},'text.sandbox.timing.lock');
  if(action.type==='shift')return w.unlocked?change(classicTimingShift(w,action.direction),'text.sandbox.timing.shift'):say(text('text.sandbox.timing.unlockFirst'));
  return s;
 }
 if(s.done)return s;
 if(a.type==='regime'){
  if(model.engine!=='running'&&model.engine!=='rough')return say(text('text.sandbox.advance.needRunning'));
  if(a.regime!=='idle'&&a.regime!=='raised')return s;
  return {...s,regime:a.regime,...(sandboxMappedCooling(s)?{mapped:{...sandboxMappedState(s),stable:false}}:{}),message:text(a.regime==='raised'?'text.sandbox.advance.raised':'text.sandbox.advance.idle')};
 }
 if(a.type==='centrifugal'){
  if(!s.isolated||s.command||!probeFree(s))return say(text('text.sandbox.safe'));
  if(!s.ignition.capOpen)return say(text('text.sandbox.advance.cap'));
  if(s.ignition.stage!=='idle'||sandboxTimingState(s).unlocked||secondaryOpen(secondaryState(s))||openFeed(s)==='ignition')return say(text('text.sandbox.assemble'));
  const w=centrifugalState(s),refit=a.action.type==='select'&&a.action.part==='original';
  const r=partSwap(w,refit?{type:'select',part:w.installed}:a.action);if(!r)return s;
  return {...s,centrifugal:r.state,advanceChecked:r.event==='inspect'||r.state.stage==='removed'&&!!s.advanceChecked,message:text(refit?'text.sandbox.advance.selectedOld':r.event==='inspect'&&!centrifugalMoves(s)?'text.sandbox.advance.inspectFault':advanceMessages[r.event])};
 }
 if(a.type==='openHarness'){
  if(!LAMP_SIDES.includes(a.side))return s;
  const h=s.harness;if(h?.side===a.side&&h.work.phase!=='ready')return s;
  if(harnessOpen(s))return say('Сначала собери открытый жгут и сними приборы.');
  return {...s,harness:{side:a.side,work:newHarness(),held:false,faultAtOpen:installedWireFault(s,a.side),restored:h?.restored??[]}};
 }
 if(a.type==='returnHarnessTool'&&s.harness)return {...s,harness:{...s.harness,held:false,work:{...s.harness.work,probe:null}},message:s.harness.work.probe?'Щуп снят, инструмент убран.':'Инструмент убран.'};
 if(a.type==='harness'){
  const h=s.harness;if(!h)return s;const action=a.action;
  if(action.type==='tool'){const r=harnessReduce(h.work,h.faultAtOpen,action,true);return {...s,harness:{...h,held:true,work:r.state},message:r.message};}
  if(!sandboxHarnessSafe(s))return say(text('text.sandbox.safe'));
  if(['node','segment','joint'].includes(action.type)&&!h.held)return say('Возьми инструмент для жгута в сумке.');
  const r=harnessReduce(h.work,h.faultAtOpen,action,true);
  const restored=harnessResolved(r.state,h.faultAtOpen)?[...new Set([...h.restored,h.side])]:h.restored;
  return {...s,harness:{...h,work:r.state,restored},message:r.message};
 }
 if(a.type==='meter'){
  if(a.action.type==='probe'&&Object.hasOwn(data.cooling.ecuPoints,a.action.point)&&electricCooling?.drive!=='ecu-relay')return s;
  if(a.action.type==='probe'&&Object.hasOwn(data.cooling.electricPoints,a.action.point)&&!electricCooling)return s;
  if(!s.meterHeld)return say(text('text.sandbox.needMeter'));
  if(a.action.type==='mode'&&a.action.mode==='ohm'&&!sandboxResistancePair(s))return say(text('text.sandbox.fuse.needIsolated'));
  if(a.action.type==='probe'&&!(s.meter.mode==='ohm'?sandboxResistancePair(s)?.includes(a.action.point):Object.hasOwn(electricalPoints,a.action.point)))return s;
  if(a.action.type==='clamp'&&!sandboxWireAvailable(s,a.action.wire))return s;
  return {...s,meter:labMeterReduce(s.meter,a.action),...((a.action.type==='mode'||a.action.type==='clear')?{ignition:{...s.ignition,first:null,second:null}}:{})};
 }
 if(a.type==='record'){
  const v=labRead(s.meter,model.fixture),open=labOpenCircuit(s.meter,model.fixture);if(!s.meterHeld||!v&&!open)return s;
  const tag=s.meter.mode==='clamp'?sandboxWireLabels[s.meter.wire||'']:sandboxPointLabels[s.meter.red||'']+' → '+sandboxPointLabels[s.meter.black||''];
  return {...s,records:[...s.records,tag+' · '+(s.meter.mode==='ac'?'V~ · ':'')+(v?labValueText(v):'OL')].slice(-24)};
 }
 if(a.type==='start'&&!s.command&&lampSwitchOpen(s))return say(text('text.sandbox.switch.assemble'));
 if(a.type==='start'&&!s.command&&harnessOpen(s))return say('Сначала собери открытый жгут и сними приборы.');
 if(a.type==='start'&&!s.command&&lampFuseState(s).removed)return say(text('text.sandbox.fuse.assemble'));
 const openedContact=openLampContact(s);
 if(a.type==='start'&&!s.command&&openedContact)return say(lampAssembleMessage(openedContact.path));
 if(a.type==='start'&&!s.command&&chargeOpen(s))return say(text('text.sandbox.charge.assemble'));
 if(a.type==='start'&&!s.command&&(coolingHot(coolingState(s))||mappedHot(s)))return say(text('text.sandbox.cooling.hot'));
 if(a.type==='start'&&!s.command&&(coolingOpen(coolingState(s))||mappedOpen(s)))return say(text('text.sandbox.cooling.closed'));
 if(a.type==='start'&&!s.command&&oilOpen(oilState(s)))return say(text('text.sandbox.oil.closed'));
 if(a.type==='start'&&!s.command&&!oilLevelSafe(oilState(s)))return say(text('text.sandbox.oil.low'));
 if(a.type==='start'&&!s.command&&tracerConnected(sandboxTracerState(s)))return say(text('text.sandbox.intake.disconnect'));
 if(a.type==='start'&&!s.command&&centrifugalOpen(s))return say(text('text.sandbox.advance.assemble'));
 if(a.type==='start'&&!s.command&&sandboxTimingState(s).unlocked)return say(text('text.sandbox.timing.lockFirst'));
 if(a.type==='start'){
  if(s.command)return {...s,command:false,regime:'idle',...(sandboxMappedCooling(s)?{mapped:{...sandboxMappedState(s),stable:false}}:{}),...(ke&&(model.engine==='running'||model.engine==='rough')?{ke:{...sandboxKeState(s),soak:0,charged:true}}:{}),message:text('text.sandbox.stopped')};
  if(s.isolated||s.battery.detached||ignitionOpen(s.ignition)||supplyPartOpen(s)||feedOpen(s)||solenoidOpen(s)||secondaryOpen(secondaryState(s))||valveState(s).coverOpen||intakeOpen(intakeState(s)))return say(text('text.sandbox.assemble'));
  const next:SandboxState={...s,command:true,regime:'idle',message:text('text.sandbox.key')};
  if(ke){
   const w=sandboxKeState(s),engine=sandboxSnapshot(next).engine;
   // A successful cold/ordinary start clears the old soak. A successful hot
   // start retains the initiating soak until stop; no separate engine field.
   if(engine==='running'||engine==='rough')next.ke={...w,charged:true,soak:keHotRequest(w)?w.soak:0};
  }
  return next;
 }
 if(a.type==='beam'){if(!sandboxDualBeam(s)||!['low','high'].includes(a.beam))return s;return s.isolated||s.battery.detached?say(text('text.sandbox.lightsPower')):{...s,beam:a.beam,lights:true,message:a.beam==='high'?'Включён дальний свет.':'Включён ближний свет.'};}
 if(a.type==='lights')return s.isolated||s.battery.detached?say(text('text.sandbox.lightsPower')):{...s,lights:!s.lights,message:text(s.lights?'text.sandbox.lightsOff':'text.sandbox.lightsOn')};
 if(a.type==='power'){
  if(s.isolated&&centrifugalOpen(s))return say(text('text.sandbox.advance.assemble'));
  if(s.isolated&&sandboxTimingState(s).unlocked)return say(text('text.sandbox.timing.lockFirst'));
  if(s.isolated&&lampSwitchOpen(s))return say(text('text.sandbox.switch.assemble'));
  if(s.isolated&&harnessOpen(s))return say('Сначала собери открытый жгут и сними приборы.');
  if(s.isolated&&lampFuseState(s).removed)return say(text('text.sandbox.fuse.assemble'));
  if(s.isolated&&openedContact)return say(lampAssembleMessage(openedContact.path));
  if(s.isolated&&chargeOpen(s))return say(text('text.sandbox.charge.assemble'));
  if(s.isolated&&coolingOpen(coolingState(s)))return say(text('text.sandbox.cooling.closed'));
  if(s.isolated&&oilOpen(oilState(s)))return say(text('text.sandbox.oil.closed'));
  if(s.isolated&&tracerConnected(sandboxTracerState(s)))return say(text('text.sandbox.intake.disconnect'));
  if(s.command||!probeFree(s)||ke&&sandboxKeState(s).connected)return say(text('text.sandbox.safe'));
  if(s.isolated&&(s.battery.detached||ignitionOpen(s.ignition)||supplyPartOpen(s)||feedOpen(s)||solenoidOpen(s)||secondaryOpen(secondaryState(s))||valveState(s).coverOpen||intakeOpen(intakeState(s))))return say(text('text.sandbox.assemble'));
  return {...s,isolated:!s.isolated,lights:false,...(chargeProfile?{chargeLoad:false}:{}),message:text(!s.isolated&&s.lights?'text.sandbox.powerLightsOff':'text.sandbox.powerChanged')};
 }
 if(a.type==='fuseRemove'||a.type==='fuseInstall'){
  if(!s.isolated||s.command||!probeFree(s))return say(text('text.sandbox.safe'));
  const w=lampFuseState(s);
  if(a.type==='fuseRemove'){
   if(!lampFuseIds(s).includes(a.side))return s;
   if(w.removed||secondaryOpen(secondaryState(s))||lampSwitchOpen(s)||s.ignition.stage!=='idle')return say(text('text.sandbox.fuse.otherSpecimen'));
   return {...s,lampFuses:{...w,removed:a.side},message:text('text.sandbox.fuse.removed')};
  }
  if(!w.removed)return s;
  const replaced=a.replacement?[...new Set([...w.replaced,w.removed])]:w.replaced;
  return {...s,lampFuses:{removed:null,replaced},...(s.meter.mode==='ohm'?{meter:labMeterInitial()}:{}),message:text(a.replacement?'text.sandbox.fuse.newInstalled':'text.sandbox.fuse.installed')};
 }
 if(a.type==='detachLampContact'||a.type==='lampContact'){
  const target=a.target;if(!target||!LAMP_SIDES.includes(target.side)||!LAMP_CONTACT_PATHS.includes(target.path))return s;
  if(!s.isolated||s.command||!probeFree(s))return say(text('text.sandbox.safe'));
  const part=lampContactState(s,target),open=openedContact,repair=lampContactRepair(target.path);
  if(a.type==='detachLampContact'){
   if(open)return say(lampAssembleMessage(open.path));
   return {...writeLampContact(s,target,{...part,work:contactInitial()}),message:text(target.path==='ground'?'text.sandbox.lighting.groundOpened':'text.sandbox.lighting.supplyOpened')};
  }
  if(!part.work||!open||lampContactKey(open)!==lampContactKey(target))return s;
  const r=contactReduce(part.work,repair,a.action,true,lampContactDamaged(s,target));
  return {...writeLampContact(s,target,{restored:part.restored||!!contactResolved(r.state,repair),work:r.state}),message:r.message};
 }
 if(a.type==='detachFeed'||a.type==='feed'){
  if(!s.isolated||s.command||!probeFree(s))return say(text('text.sandbox.safe'));
  const path=a.path??'supply';if(!VEHICLE_CONTACT_PATHS.includes(path))return s;
  const feed=feedState(s,path),opened=openFeed(s),repair=feedRepair(path);
  if(a.type==='detachFeed'){
   if(opened!==undefined||solenoidOpen(s)||path==='ignition'&&(centrifugalOpen(s)||ignitionOpen(s.ignition)||sandboxTimingState(s).unlocked))return say(text('text.sandbox.assemble'));
   return {...writeFeed(s,path,{...feed,work:contactInitial()}),message:text(feedProfiles[path].opened)};
  }
  if(!feed.work||opened!==path)return s;
  const r=contactReduce(feed.work,repair,a.action,true,feedDamaged(s,path));
  return {...writeFeed(s,path,{replaced:feed.replaced||!!contactResolved(r.state,repair),work:r.state}),message:r.message};
 }
 if(a.type==='battery'){
  const r=batteryReduce(s.battery,a.action,s.isolated&&!s.command&&probeFree(s));
  return {...s,battery:r.state,message:r.message};
 }
 if(a.type==='ignition'){
  if(centrifugalOpen(s))return say(text('text.sandbox.advance.assemble'));
  if(sandboxTimingState(s).unlocked)return say(text('text.sandbox.timing.lockFirst'));
  if(openFeed(s)==='ignition')return say(text('text.sandbox.assemble'));
  if(a.action.type==='probe')return say(text('text.sandbox.needMeter'));
  if(a.action.type==='remove'&&(lampFuseState(s).removed||lampSwitchOpen(s)||secondaryOpen(secondaryState(s))))return say(text('text.sandbox.fuse.otherSpecimen'));
  // A mechanically moving isolated contact may be observed with the same ohmmeter attached.
  const camWithProbes=a.action.type==='cam'&&s.ignition.target==='breaker'&&sandboxResistancePair(s)===ignitionBenchPoints&&s.meter.mode==='ohm'&&[s.meter.red,s.meter.black].every(p=>p===null||ignitionBenchPoints.some(id=>id===p))&&!s.meter.wire;
  if(a.action.type==='fit'&&!probeFree(s))return say('Сними щупы перед установкой.');
  const r=ignitionReduce(s.ignition,a.action,ignitionFault(s),s.isolated&&!s.command&&(camWithProbes||!s.meter.red&&!s.meter.black&&!s.meter.wire));
  return {...s,ignition:r.state,...(s.ignition.stage==='removed'&&r.state.stage!=='removed'&&s.meter.mode==='ohm'?{meter:labMeterInitial()}:{}),message:r.message};
 }
 if(a.type==='observeCylinder'||a.type==='observeSpark'||a.type==='observeCompression'||a.type==='observeAir'){
  const c=model.cylinders.find(c=>c.cylinder===a.cylinder);if(!c)return s;
  if(a.type==='observeCylinder'){
   if(model.engine!=='running'&&model.engine!=='rough')return say(text('text.sandbox.secondary.needRunning'));
   return say('Цилиндр '+c.cylinder+': '+text(c.active?'text.sandbox.secondary.contributionYes':'text.sandbox.secondary.contributionNo')+'.');
  }
  if(!model.canCrank)return say(text(a.type==='observeAir'?'text.sandbox.air.needRotation':'text.sandbox.needCrank'));
  const result=a.type==='observeSpark'?text(c.spark?'text.sandbox.spark.good':'text.sandbox.spark.bad'):a.type==='observeCompression'?text('text.sandbox.compression.cylinder')+' '+c.compression+'%':text('text.sandbox.air.cylinder')+' '+c.air+'%';
  return say('Цилиндр '+c.cylinder+': '+result+'.');
 }
 if(a.type==='tracer'){
  if(!s.tracerHeld)return say(text('text.sandbox.intake.needTracer'));
  const next=tracerMove(sandboxTracerState(s),a.action,sandboxTracerSafe(s));
  return {...s,tracer:next,message:''};
 }
 if(a.type==='recordTracer'){
  const tracer=sandboxTracerState(s);
  if(!tracerCanRecord(tracer,sandboxTracerSafe(s))||!tracer.observed)return s;
  const result=tracer.observed+': '+(sandboxLeakAt(s,tracer.observed)?'виден след трассера':'выход трассера не наблюдается');
  return {...s,records:[...s.records,result].slice(-24),message:text('text.sandbox.recorded')};
 }
 if(a.type==='charge'){
  if(chargeProfile&&(rpmOpen(s)||injectionOpen(s)||feedOpen(s)||supplyPartOpen(s)||secondaryOpen(secondaryState(s))||intakeOpen(intakeState(s))||tracerConnected(sandboxTracerState(s))||s.battery.detached||solenoidOpen(s)))return say('Собери соседние узлы.');
  const r=chargeWorkReduce(sandboxChargeState(s),a.action,s.isolated&&!s.command&&probeFree(s),{opened:text(chargeProfile?'text.sandbox.charge.integratedOpened':'text.sandbox.charge.opened'),closed:text('text.sandbox.charge.closed')});
  return {...s,charge:r.state,message:r.message};
 }
 if(a.type==='cooling'){
  if(a.action.type==='remove'&&electricCooling&&(keOpen(s)||rpmOpen(s)||injectionOpen(s)||mpiModuleOpen(s)||chargeOpen(s)||feedOpen(s)||supplyPartOpen(s)||secondaryOpen(secondaryState(s))||intakeOpen(intakeState(s))||tracerConnected(sandboxTracerState(s))||s.battery.detached||solenoidOpen(s)))return say('Собери соседние узлы.');
  const r=coolingReduce(coolingState(s),a.action,coolingFault(s),!s.command,s.isolated&&!s.command&&probeFree(s),model.engine==='running'||model.engine==='rough',electricCooling,!s.isolated&&!s.battery.detached);
  return {...s,cooling:r.state,...(r.stop?{command:false,regime:'idle' as const}:{}),message:r.message};
 }
 if(a.type==='oil'){
  if(valveState(s).coverOpen)return say(text('text.sandbox.assemble'));
  const pressureSpec=sandboxOilPressure(s);
  if(a.action.type.startsWith('pressure')){
   if(!pressureSpec)return s;
   const w=oilState(s),isolated=s.isolated&&!s.command;
   if(a.action.type==='pressureRemove'&&(keOpen(s)||rpmOpen(s)||injectionOpen(s)||chargeOpen(s)||coolingOpen(coolingState(s))||feedOpen(s)||supplyPartOpen(s)||secondaryOpen(secondaryState(s))||intakeOpen(intakeState(s))||tracerConnected(sandboxTracerState(s))||s.battery.detached||solenoidOpen(s)))return say('Собери соседние узлы.');
   const benchSafe=isolated&&(!s.meter.red&&!s.meter.black&&!s.meter.wire||s.meter.mode==='ohm'&&!s.meter.wire&&[s.meter.red,s.meter.black].every(x=>x===null||pressureTestPoints.some(id=>id===x)));
   const r=pressureReduce(w,a.action,pressureSpec,!s.command,isolated&&probeFree(s),benchSafe);
   return r?{...s,oil:r.state,message:r.message}:s;
  }
  const r=oilReduce(oilState(s),a.action,oilFault(s),!s.command,s.isolated&&!s.command&&probeFree(s),model.engine==='running'||model.engine==='rough');
  return {...s,oil:r.state,...(r.stop?{command:false,regime:'idle' as const}:{}),message:r.message};
 }
 if(a.type==='intake'){
  if(airFilterOpen(s)||exhaustOpen(s))return say(text('text.sandbox.assemble'));
  const r=intakeReduce(intakeState(s),a.action,s.isolated&&!s.command&&probeFree(s),tracerConnected(sandboxTracerState(s)));
  return {...s,intake:r.state,message:r.message};
 }
 if(a.type==='valve'){
  if(oilOpen(oilState(s)))return say(text('text.sandbox.oil.closed'));
  const r=valveReduce(valveState(s),a.action,valveFault(s),s.isolated&&!s.command&&probeFree(s),!!s.feelerHeld);
  return {...s,valve:r.state,message:r.message};
 }
 if(a.type==='secondary'){
  if(centrifugalOpen(s))return say(text('text.sandbox.advance.assemble'));
  if(sandboxTimingState(s).unlocked)return say(text('text.sandbox.timing.lockFirst'));
  if(lampFuseState(s).removed||lampSwitchOpen(s)||s.ignition.stage!=='idle')return say(text('text.sandbox.fuse.otherSpecimen'));
  const w=secondaryState(s),r=secondaryReduce(w,a.action,secondaryFault(s),s.isolated&&!s.command,probeFree(s));
  return {...s,secondary:r.state,...(!secondaryOpen(r.state)&&s.meter.mode==='ohm'?{meter:labMeterInitial()}:{}),message:r.message};
 }
 if(a.type==='solenoid'){
  if(!s.isolated||s.command||!probeFree(s))return say(text('text.sandbox.safe'));
  if(a.action.type==='remove'&&feedOpen(s))return say(text('text.sandbox.assemble'));
  const w=solenoidState(s),refit=a.action.type==='select'&&a.action.part==='original',action=refit?{type:'select' as const,part:w.installed}:a.action;
  const r=partSwap(w,action);if(!r)return s;
  return {...s,solenoid:r.state,message:text(refit?'text.sandbox.solenoid.selectedOld':r.event==='inspect'&&solenoidContactFailed(s)?'text.sandbox.solenoid.inspectFault':solenoidMessages[r.event])};
 }
 if(a.type==='keRelay'&&!ke)return s;
 if(a.type==='keRelay'&&a.action.type==='remove'&&(chargeOpen(s)||sandboxKeState(s).connected||rpmOpen(s)||feedOpen(s)||secondaryOpen(secondaryState(s))||s.battery.detached||solenoidOpen(s)||intakeOpen(intakeState(s))||tracerConnected(sandboxTracerState(s))))return say('Собери соседние узлы и сними приборы.');
 if(a.type==='keRelay'||a.type==='pump'||a.type==='carbNeedle'||a.type==='carbMetering'||a.type==='carbFilter'||a.type==='airFilter'||a.type==='exhaust'){
  if((a.type==='airFilter'||a.type==='exhaust')&&tracerConnected(sandboxTracerState(s)))return say(text('text.sandbox.intake.disconnect'));
  if((a.type==='airFilter'||a.type==='exhaust')&&intakeOpen(intakeState(s)))return say(text('text.sandbox.assemble'));
  if(!s.isolated||s.command||!probeFree(s))return say(text('text.sandbox.safe'));
  const w=supplyParts[a.type](s),opened=openSupplyPart(s);
  if(opened!==undefined&&opened!==a.type)return say(text('text.sandbox.assemble'));
  // Refitting means the currently installed part, not the pre-repair part.
  const refit=a.action.type==='select'&&a.action.part==='original';
  const r=partSwap(w,refit?{type:'select',part:w.installed}:a.action);
  return r?{...s,[a.type]:r.state,message:text(a.type==='carbFilter'&&r.event==='inspect'&&filterRestricted(s)?'text.sandbox.filter.inspect':a.type==='airFilter'&&r.event==='inspect'&&airFilterRestricted(s)?'text.sandbox.airFilter.inspect':a.type==='exhaust'&&r.event==='inspect'&&exhaustRestricted(s)?'text.sandbox.exhaust.inspect':supplyPartMessages[a.type][refit?'selectedOld':r.event])}:s;
 }
 if(a.type==='lampSwitch'){
  if(!s.isolated||s.command)return say(text('text.sandbox.safe'));
  if(a.action.type==='benchToggle'){
   if(!lampSwitchOpen(s))return s;
   return {...s,switchBenchClosed:!s.switchBenchClosed,message:text(s.switchBenchClosed?'text.sandbox.switch.testOff':'text.sandbox.switch.testOn')};
  }
  if(!probeFree(s))return say(text('text.sandbox.safe'));
  if(a.action.type==='remove'&&(lampFuseState(s).removed||secondaryOpen(secondaryState(s))||s.ignition.stage!=='idle'))return say(text('text.sandbox.fuse.otherSpecimen'));
  const r=partSwap(lampSwitchState(s),a.action);if(!r)return s;
  return {...s,lampSwitch:r.state,...(r.event==='removed'||r.event==='installed'?{switchBenchClosed:false}:{}),...(r.event==='installed'&&s.meter.mode==='ohm'?{meter:labMeterInitial()}:{}),message:text(switchMessages[r.event])};
 }
 if(a.type==='fuel'&&(mono||mpi||ke))return say(!model.canCrank?'Сначала запусти стартер.':model.fuelDelivery?'Подача к узлу впрыска есть.':'Подачи к узлу впрыска нет.');
 if(a.type==='fuel')return say(text(!model.canCrank?'text.sandbox.needCrank':model.fuelDelivery?'text.sandbox.fuelYes':'text.sandbox.fuelNo'));
 if(a.type==='chamberLevel')return say(text(model.chamberLevel===null?'text.sandbox.carb.wait':model.chamberLevel==='normal'?'text.sandbox.carb.normal':model.chamberLevel==='low'?'text.sandbox.carb.low':'text.sandbox.carb.empty'));
 if(a.type==='metering')return say(!model.canCrank?text('text.sandbox.needCrank'):text('text.sandbox.metering.observation')+' '+Math.round(model.meteredFuel/INTAKE.nominalFuel*100)+'%.');
 if(a.type==='airPressure'){
  if(a.point!=='filter'&&a.point!=='exhaust')return s;
  const val=a.point==='filter'?model.filterDrop:model.exhaustPressure;
  return {...s,pressurePoint:a.point,message:val===null?text('text.sandbox.air.needRotation'):text(a.point==='filter'?'text.sandbox.airPressure.filter':'text.sandbox.airPressure.exhaust')+': '+val.toFixed(1)+' усл. ед.'};
 }
 if(a.type==='air')return say(text(!model.canCrank?'text.sandbox.air.needRotation':model.airDelivered<model.airDemand?'text.sandbox.air.commonRestricted':model.air?'text.sandbox.air.good':'text.sandbox.air.low'));
 if(a.type==='compression'){
  if(!model.canCrank)return say(text('text.sandbox.needCrank'));
  // Compare the actual modeled pressures with the strongest cylinder as
  // denominator. A common loss is invisible to this normalization.
  const peak=Math.max(...model.cylinders.map(c=>c.compression));
  if(peak<=0)return say(text('text.sandbox.compression.noReference'));
  const values=model.cylinders.map(c=>Math.round(c.compression/peak*100));
  return say(text(values.every(v=>v===100)?'text.sandbox.compressionYes':'text.sandbox.compression.low')+' '+values.join(' / ')+'%. '+text('text.sandbox.compression.relativeNote'));
 }
 if(a.type==='finish'){
  const complaint=caseFor(s).complaint;
  const ready=complaint==='lighting'?model.lampReady:model.engine==='running'&&!(complaint==='hotStart'&&(!ke||!keHotRequest(sandboxKeState(s))||!keResolved(sandboxKeState(s)))||complaint==='oilLoss'&&!oilReady(oilState(s))||(complaint==='oilPressure'||complaint==='oilGauge'||complaint==='oilWarning')&&(!pressureReady(oilState(s),sandboxOilPressure(s),oilPressureFault(s))||complaint==='oilPressure'&&model.regime!=='raised')||complaint==='overheat'&&!(sandboxMappedCooling(s)?mappedThermalReady(sandboxMappedView(s,model.engine)):coolingReady(coolingState(s)))||complaint==='charge'&&!model.chargeReady||complaint==='dfSignal'&&(!model.chargeReady||!model.dfReceived)||complaint==='weakPull'&&(!model.raisedReady||model.regime!=='raised'));
  if(!ready)return say(text(complaint==='charge'&&chargeProfile?'text.sandbox.charge.integratedNotReady':complaintFor(s).notReadyTextUid as TextUid));
  if(sandboxTimingState(s).pickup!==null)return say(text('text.sandbox.timing.clearFirst'));
  if(!probeFree(s)||ke&&sandboxKeState(s).connected)return say(text('text.sandbox.clear'));
  return {...s,done:true,command:false,regime:'idle',lights:false,...(chargeProfile?{chargeLoad:false}:{}),message:sandboxComplete(s)};
 }
 return s;
}
export function validSandbox(raw:unknown):raw is SandboxState{
 if(!raw||typeof raw!=='object')return false;
 const s=raw as SandboxState;
 if(!sandboxCaseEntry(s.caseUid))return false;
 if(s.beam!==undefined&&(!sandboxDualBeam(s)||!['low','high'].includes(s.beam)))return false;
 if(!sandboxDualBeam(s)&&[s.meter?.red,s.meter?.black].some(p=>!!p&&highPoint(p)))return false;
 if(s.ke!==undefined&&(!sandboxUsesKe(s)||!s.ke||!validKeWork({...s.ke,engine:'stopped',hotRestart:false})||s.ke.removed&&(!s.isolated||s.command)))return false;
 if(s.chargeLoad!==undefined&&(!sandboxIntegratedCharge(s)||typeof s.chargeLoad!=='boolean'||s.chargeLoad&&(s.isolated||s.battery.detached)))return false;
 if(s.keRelay!==undefined&&(!sandboxUsesKe(s)||!validPartSwap(s.keRelay)))return false;
 const rpmProfile=sandboxRpmProfile(s);
 if(s.rpmPath!==undefined&&(!rpmProfile||!validPulseWork(s.rpmPath,rpmProfile)||s.rpmPath.removed&&(!s.isolated||s.command)||s.isolated&&(s.rpmPath.A||s.rpmPath.B)))return false;
 if(s.lightRelays!==undefined&&(!lampRelaySpec(s)||!Object.entries(s.lightRelays).every(([key,w])=>BEAMS.includes(key as LampBeam)&&!!w&&validPartSwap(w))||BEAMS.filter(mode=>lightRelayState(s,mode).stage==='removed').length>1||removedLightRelay(s)&&(!s.isolated||s.command)))return false;
 if(s.lightRelayBench!==undefined&&(typeof s.lightRelayBench!=='boolean'||s.lightRelayBench&&!removedLightRelay(s)))return false;
 if(s.mpiCommands!==undefined){const c=s.mpiCommands;if(!sandboxMpiCommands(s)||!CYLINDERS.includes(c.selected)||!validPulseWork(c.work,MPI_COMMAND)||!Array.isArray(c.repaired)||!c.repaired.every(n=>CYLINDERS.includes(n))||new Set(c.repaired).size!==c.repaired.length||c.work.removed&&(!s.isolated||s.command)||s.isolated&&(c.work.A||c.work.B)||(c.work.A||c.work.B)&&(!sandboxRpmState(s).held||sandboxRpmState(s).A||sandboxRpmState(s).B))return false;}
 if(s.mapped!==undefined&&(!sandboxMappedCooling(s)||!validMappedWork(sandboxMappedView(s,'stopped'))||s.mapped.removed&&(!s.isolated||s.command)||s.mapped.scannerConnected&&s.isolated))return false;
 if(s.dfPath!==undefined&&(!sandboxDfMonitor(s)||!validPulseWork(s.dfPath,dfMonitorProfile(false))||s.dfPath.removed&&(!s.isolated||s.command)||s.isolated&&(s.dfPath.A||s.dfPath.B)||(s.dfPath.A||s.dfPath.B)&&(!sandboxRpmState(s).held||sandboxRpmState(s).A||sandboxRpmState(s).B||s.mpiCommands?.work.A||s.mpiCommands?.work.B)))return false;
 if(s.mpiModule!==undefined&&(!sandboxUsesMpi(s)||!validPartSwap(s.mpiModule)||mpiModuleOpen(s)&&(!s.isolated||s.command)))return false;
 if(s.injector!==undefined&&(!sandboxUsesMono(s)&&!sandboxUsesMpi(s)||!validInjectorWork(s.injector,sandboxInjectorKind(s))||injectorOpen(s.injector)&&(!s.isolated||s.command)))return false;
 return typeof s.caseUid==='string'&&sandboxCaseEntry(s.caseUid)?.index===s.index&&Number.isInteger(s.index)&&typeof s.done==='boolean'&&typeof s.isolated==='boolean'&&typeof s.command==='boolean'&&typeof s.meterHeld==='boolean'&&!!s.meter&&['off','V','ac','clamp','ohm'].includes(s.meter.mode)&&['red','black'].includes(s.meter.next)&&[s.meter.red,s.meter.black].every(x=>x===null||(s.meter.mode==='ohm'?!!sandboxResistancePair(s)?.includes(x):Object.hasOwn(electricalPoints,x)))&&(s.meter.wire===null||sandboxWireAvailable(s,s.meter.wire))&&(s.lights===undefined||typeof s.lights==='boolean'&&(!s.lights||!s.isolated&&!s.battery.detached))&&(s.regime===undefined||s.regime==='idle'||s.regime==='raised'&&s.command&&!s.isolated)&&(s.centrifugal===undefined||validPartSwap(s.centrifugal)&&(!centrifugalOpen(s)||s.isolated&&!s.command&&s.ignition.capOpen&&s.ignition.stage==='idle'&&!sandboxTimingState(s).unlocked&&!secondaryOpen(secondaryState(s))))&&(s.advanceChecked===undefined||typeof s.advanceChecked==='boolean'&&(!s.advanceChecked||centrifugalOpen(s)))&&validBatteryWork(s.battery)&&validIgnitionWork(s.ignition,ignitionFault(s))&&(s.timing===undefined||validClassicTiming(s.timing)&&(!s.timing.unlocked||s.isolated&&!s.command&&!ignitionOpen(s.ignition)&&!secondaryOpen(secondaryState(s)))&&(s.timing.pickup===null||!s.isolated&&!s.battery.detached&&!ignitionOpen(s.ignition)&&!secondaryOpen(secondaryState(s))))&&(s.feelerHeld===undefined||typeof s.feelerHeld==='boolean')&&(s.valve===undefined||validValve(s.valve)&&(!s.valve.coverOpen||s.isolated&&!s.command)&&(!s.valve.inserted||s.feelerHeld===true))&&(s.lampFuses===undefined||validLampFuses(s,s.lampFuses)&&(!s.lampFuses.removed||s.isolated&&!s.command&&!secondaryOpen(secondaryState(s))))&&validLampContacts(s)&&validSandboxHarness(s)&&(s.lampSwitch===undefined||validPartSwap(s.lampSwitch)&&(!lampSwitchOpen(s)||s.isolated&&!s.command&&!lampFuseState(s).removed&&!secondaryOpen(secondaryState(s))))&&(s.switchBenchClosed===undefined||typeof s.switchBenchClosed==='boolean'&&(!s.switchBenchClosed||lampSwitchOpen(s)))&&(s.charge===undefined||validChargeWork(s.charge)&&(!chargeOpen(s)||s.isolated&&!s.command))&&(s.cooling===undefined||validCooling(s.cooling,sandboxElectricCooling(s))&&(!coolingOpen(s.cooling)||s.isolated&&!s.command)&&(!coolingHot(s.cooling)||!s.command))&&(s.oil===undefined||validOil(s.oil)&&validPressure(s.oil,sandboxOilPressure(s))&&(!s.oil.pressure?.removed||s.isolated&&!s.command)&&(!oilOpen(s.oil)||!s.command)&&(!s.oil.removed||s.isolated&&!valveState(s).coverOpen))&&(s.intake===undefined||validIntake(s.intake)&&(!intakeOpen(s.intake)||s.isolated&&!s.command))&&(s.tracerHeld===undefined||typeof s.tracerHeld==='boolean')&&(s.tracer===undefined||validTracer(s.tracer)&&(!tracerConnected(s.tracer)||s.tracerHeld===true&&s.isolated&&!s.command&&!intakeOpen(intakeState(s))))&&(s.secondary===undefined||validSecondary(s.secondary)&&(!secondaryOpen(s.secondary)||s.isolated&&!s.command))&&(s.pump===undefined||!!s.pump&&validPump(s.pump))&&(s.carbNeedle===undefined||validPartSwap(s.carbNeedle))&&(s.carbMetering===undefined||validPartSwap(s.carbMetering))&&(s.carbFilter===undefined||validPartSwap(s.carbFilter))&&(s.airFilter===undefined||validPartSwap(s.airFilter)&&(!airFilterOpen(s)||!intakeOpen(intakeState(s))&&!tracerConnected(sandboxTracerState(s))))&&(s.exhaust===undefined||validPartSwap(s.exhaust)&&(!exhaustOpen(s)||!intakeOpen(intakeState(s))&&!tracerConnected(sandboxTracerState(s))))&&(s.pressurePoint===undefined||s.pressurePoint===null||s.pressurePoint==='filter'||s.pressurePoint==='exhaust')&&(!supplyPartOpen(s)||s.isolated&&!s.command&&Object.values(supplyParts).filter(get=>get(s).stage==='removed').length===1)&&validVehicleFeeds(s)&&(s.solenoid===undefined||validPartSwap(s.solenoid)&&(!solenoidOpen(s)||s.isolated&&!s.command&&!feedOpen(s)))&&Array.isArray(s.records)&&s.records.length<=24&&s.records.every(x=>typeof x==='string'&&x.length<200)&&typeof s.message==='string'&&s.message.length<400;
}
