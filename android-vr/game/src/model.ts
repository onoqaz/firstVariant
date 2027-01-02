import {ntcWorkInitial,ntcWorkReduce,ntcWorkResolved,ntcFunctional,validNtcWork,type NtcWork,type NtcWorkAction} from './ntcWork';
import {ntcConnectorProblem,ntcScanProblem,ntcResistanceProblem,ntcVoltageProblem,ntcMeterKind} from './ntcModel';
import {mechanicalReady,observeMechanical,validMechanicalRecord,type MechanicalRequest} from './mechanicalEvidence';
import {newShortWork,reduceShort,shortOpen,shortReady,shortResolved,shortAssembled,shortInstruction,validShortWork,type ShortWork,type ShortAction} from './shortModel';
import {headlampSnapshot,relativeLampPower,lampEvidencePort,lampProof,lampRetest,type LampCondition} from './headlampModel';
import {usesHintLadder,nextHintCursor,hintMethod,validMentorHint,type MentorHintCursor} from './hintLadder';
import {STORY,storyOverview,chooseStoryEnding,validStoryEnding,type StoryEnding,type StoryEndingUid,type StoryInput} from './storyModel';
import {text,type TextUid} from './data/texts';
import {sandboxComplete,sandboxInitial,sandboxReduce,migrateSandbox,type SandboxState,type SandboxAction} from './sandboxVehicle';
import {starterCircuit} from './starterCircuit';
import {batteryInitial,batteryReduce,validBatteryWork,type BatteryWork,type BatteryAction} from './batteryWork';
import {isContactFault,contactProfile,contactInitial,contactReduce,contactReady,contactResolved,contactOpen,validContactWork,type ContactWork,type ContactAction} from './contactInspection';
import {NPC_IDS,type NpcId} from './data/worldCatalog';
export {NPC_IDS,type NpcId} from './data/worldCatalog';
import {CASES,FAULTS,CAMPAIGN_ORDER,complaint,inFamily,lampFaultFor,orderBySeed,requireOrder,prerequisitesMet,matchesCurrentOrder,matchesArchiveOrder,type Fault,type OrderUid} from './data/orderCatalog';
export {CASES,FAULTS,CAMPAIGN_ORDER,complaint,type Fault} from './data/orderCatalog';
import {timingWorkInitial,timingWorkReduce,timingWorkResolved,timingFunctional,validTimingWork,type TimingWork,type TimingWorkAction} from './timingWork';
import {isTiming,timingFixture,timingProof,timingCursorsValid,timingAngle,timingLatest,timingRecordText,validTimingRows,TIMING_MODES,trimFixture,trimProof,trimLatest,trimRecordText,initialTrim,validTrimState,validTrimRecord,TRIM_POINT_MAP,isTrimPoint,TRIM_PIDS,TRIM_MODES,type TimingRecord,type TimingMode,type TimingKind,type TimingCursor,type TrimState,type TrimMode,type TrimBank,type TrimPid,type TrimRecord} from './engineEvidenceModel';
import {isNtc,ntcFixture,ntcProof,ntcLatest,validNtcRecords,ntcRecordText,type NtcRecord,type NtcTemp} from './ntcModel';
import {newDoorWork,addDoorTrace,traceReady,traceInstruction,connectorOpen,connectorReady,connectorResolved,connectorReduce,connectorInstruction,guideReduce,guideResolved,validDoorWork,type DoorWork,type ConnectorAction,type GuideAction} from './doorWork';
import {isHarnessFault,newHarness,harnessReduce,harnessReady,harnessResolved,validHarness,type HarnessState,type HarnessAction} from './harnessModel';
import {physicalHarnessWorkflow,physicalRelayWorkflow,physicalFuseWorkflow,physicalGroundWorkflow,physicalIgnitionWorkflow,physicalInjectorWorkflow,physicalKeWorkflow,physicalCkpWorkflow,physicalGdiWorkflow,physicalReadyWorkflow,physicalDriveWorkflow,physicalFanWorkflow,physicalIdleWorkflow,physicalVvtWorkflow,physicalMappedWorkflow,physicalRelayUpgradeWorkflow,physicalIgnitionUpgradeWorkflow,physicalGeneratorUpgradeWorkflow,physicalChargeWorkflow,physicalTimingWorkflow,physicalSignalWorkflow,physicalMixtureWorkflow,physicalSleepWorkflow,physicalSensorWorkflow,physicalNtcWorkflow,physicalBodyWorkflow,physicalDoorHarnessWorkflow,physicalStarterContactWorkflow,physicalStarterBatteryWorkflow,physicalStarterWorkflow,physicalContactWorkflow,freePhysicalWorkflow} from './orderWorkflow';
import {isIgnitionCase,isElectronicIgnition,ignitionInitial,ignitionReduce,ignitionResolved,ignitionResult,ignitionResultText,ignitionOpen,validIgnitionWork,type IgnitionWork,type IgnitionAction} from './ignitionWork';
import {assemblyPhase} from './assemblyKit';
import {isGeneratorUpgradeCase,generatorUpgradeInitial,generatorUpgradeReady,generatorUpgradeOverage,generatorUpgradeResult,generatorUpgradeReduce,validGeneratorUpgrade,type GeneratorUpgradeWork,type GeneratorUpgradeAction} from './generatorUpgrade';
import {isIgnitionUpgradeCase,ignitionUpgradeInitial,ignitionUpgradeReady,ignitionUpgradeResult,ignitionUpgradeReduce,validIgnitionUpgrade,type IgnitionUpgradeWork,type IgnitionUpgradeAction} from './ignitionUpgrade';
import {isRelayUpgradeCase,relayUpgradeInitial,relayUpgradeReady,relayUpgradeVoltage,relayUpgradeReduce,validRelayUpgrade,type RelayUpgradeWork,type RelayUpgradeAction} from './relayUpgrade';
import {isGdiCase,isDpfCase,gdiInitial,gdiResolved,gdiReduce,gdiReady,validGdiWork,type GdiAction,type GdiWork} from './gdiWork';
import {isReadyCase,readyInitial,readyResolved,readyReduce,readyResult,validReadyWork,type ReadyAction,type ReadyWork} from './readyWork';
import {isDriveCase,driveProfile,driveInitial,driveResolved,driveReduce,driveReady,validDriveWork,type DriveAction,type DriveWork} from './driveWork';
import {isFanCase,fanInitial,fanResolved,fanReduce,fanReady,validFanWork,type FanAction,type FanWork} from './fanWork';
import {isIdleCase,idleProfile,idlePointExposed,isCvtCase,idleInitial,idleResolved,idleReduce,idleReady,idleResistance,validIdleWork,type IdleAction,type IdleWork} from './idleWork';
import {isVvtCase,vvtInitial,vvtResolved,vvtReduce,vvtReady,vvtResistance,vvtResult,validVvtWork,type VvtAction,type VvtWork} from './vvtWork';
import {isCkpCase,isNissanCkp,isEgsSignalCase,isIdsiSignalCase,isSmartChargeCase,isArchivePulseCase,ckpPublicStatus,ckpInitial,ckpReduce,ckpReady,ckpResolved,validCkpWork,type CkpWork,type CkpAction} from './ckpWork';
import {MAPPED,isMappedCase,mappedInitial,mappedCrank,mappedReduce,mappedReady,mappedResolved,validMappedWork,type MappedWork,type MappedAction} from './mappedCooling';
import {isKeCase,keInitial,keCrank,keReduce,keResolved,keReady,validKeWork,type KeAction,type KeWork} from './keWork';
import {isInjectorCase,isCentralInjector,injectorInitial,injectorOpen,injectorResolved,injectorReduce,injectorResult,injectorResultText,validInjectorWork,type InjectorWork,type InjectorAction} from './injectorWork';
export {isIgnitionCase} from './ignitionWork';
import {jumperAvailable,jumperPoints,jumperEffect,jumperActive,jumperAttached,jumperInHand,jumperAllowsHandheld,relayContinuity,validJumper,type JumperState} from './diagnosticJumper';
import {relayOpen,relayResolved,relayReduce,validRelayWork,relayComponentResistance,relayComponentExposed,isRelayComponentPoint,type RelayWork,type RelayAction} from './relayWork';
import {failedEvidence,failedRetest,mentorEvidence,retestCondition} from './orderEvidence';
import {EXTRA_POINTS,WIRES,meterPoints,meterModes,clampWires,isSpecialMeter,noMeter,readMeter,instrumentContext,instrumentLatest,validInstrumentRecord,pairPoints,sensorPartialValues,SENSOR_POINTS,sleepBranchPair,clampSetupFor,freshClamp,validClampSetup,type ClampSetup,type ExtraPoint,type ClampWire,type InstrumentMode,type InstrumentReading,type InstrumentUnit} from './instrument';
import {PURCHASE_JOBS,purchaseInitial,purchaseReduce,validPurchase,type PurchaseCareer,type PurchaseAction} from './purchaseCareer';
import {COMPAT_JOBS,compatInitial,compatReduce,compatReward,validCompat,type CompatCareer,type CompatAction} from './compatCareer';
import {sensorWorkInitial,sensorWorkReduce,sensorWorkResolved,sensorFunctional,validSensorWork,type SensorWork,type SensorWorkAction} from './sensorWork';
import {sensorFixture,sensorProof,validSensorRecord,type SensorRecord,type SensorMode} from './sensorModel';
import {bodyFixture,bodyProof,bodyRetest,bodyLatest,bodyDiagnosisFeedback,type BodyRecord,type DoorPosition} from './bodyModel';
import {chargeWorkInitial,chargeWorkReduce,chargeWorkResolved,validChargeWork,chargeStatus,type ChargeWork,type ChargeWorkAction} from './chargeWork';
import {chargeProof,chargeRetest,chargeLatest,chargeDiagnosisFeedback,type ChargeMode,type ChargeRecord} from './chargeModel';
import {sleepWorkInitial,sleepWorkReduce,sleepWorkResolved,sleepFunctional,validSleepWork,type SleepWork,type SleepWorkAction} from './sleepWork';
import {SLEEP_BRANCHES,sleepValue,sleepProof,sleepRetest,sleepFeedback,type SleepRecord,type SleepBranch} from './sleepModel';
import {COURSE_LAB_IDS,COURSE_MODULES,type CourseLabId} from './courseCoverage';
import {recommendMentorModule,mentorRecommendation} from './mentorStudy';
import {cafeInitial,cafeReduce,validCafe,CAFE_REWARD,type CafeAction,type CafeState} from './cafeQuest';
import {careerInitial,careerReduce,careerReward,validCareer,type CareerAction,type CareerState} from './tuningCareer';
import {freshScanner,validScanner,scannerLinked,scannerStatus,type ScannerState,type ScannerBlock} from './scannerModel';
import {acquireScope,type ScopeSettings,validScopeSettings} from './scopeDisplay';
import {compareSignalFrame,validSignalCapture} from './signalCapture';
import {mixtureWorkInitial,mixtureWorkReduce,mixtureWorkResolved,mixtureFunctional,validMixtureWork,type MixtureWork,type MixtureWorkAction} from './mixtureWork';
import {signalWorkInitial,signalWorkReduce,signalWorkResolved,signalFunctional,validSignalWork,type SignalWork,type SignalWorkAction} from './signalWork';
import {LAB_IDS,SMOKE_ZONES,signalTrace,mixtureScan,mixtureSmoke,mixtureFuel,mixtureProof,mixtureRetest,signalSummary,signalProof,signalRetest,type SignalRecord,type LabId,type MixtureRecord,type MixtureRegime,type SmokeZone} from './advancedModel';
// Pure, deterministic teaching model. All voltages refer to this fictional 12 V circuit.
export type ClassicPoint = 'batteryPlus' | 'batteryMinus' | 'lampPlus' | 'lampMinus' | 'fuseIn' | 'fuseOut' | 'starterPlus' | 'starterMinus' | 'relayIn' | 'relayOut' | 'relayCoil' | 'relayReturn';
export type Point=ClassicPoint|ExtraPoint;
export type MeterMode=InstrumentMode;
export type ControlLampMode='indicator'|'load';
export type Phase = 'intro' | 'diagnose' | 'repair' | 'retest' | 'done';
export interface Measurement { red:Point; black:Point; value:number; lights:boolean; afterRepair:boolean }
export type ScopeNode='scopeSource'|'scopeReceived'|'scopeGround';
export type ScopeLead='A'|'B'|'ref';
export type ScopeWiring={selected:ScopeLead;A:ScopeNode|null;B:ScopeNode|null;ref:ScopeNode|null};
export const SCOPE_NODES:ScopeNode[]=['scopeSource','scopeReceived','scopeGround'];
export const scopeReady=(s:GameState)=>s.scopeWiring?.ref==='scopeGround'&&((s.scopeWiring.A==='scopeSource'&&s.scopeWiring.B==='scopeReceived')||(s.scopeWiring.B==='scopeSource'&&s.scopeWiring.A==='scopeReceived'));
export interface OrderRecord{ckpWork?:CkpWork;driveWork?:DriveWork;readyWork?:ReadyWork;fanWork?:FanWork;idleWork?:IdleWork;vvtWork?:VvtWork;gdiWork?:GdiWork;seed:number;caseId:string;fault:Fault;orderUid?:OrderUid;hints:number;measurements:Measurement[];instrumentReadings?:InstrumentReading[];mixture?:MixtureRecord[];signal?:SignalRecord[];sleep?:SleepRecord[];charge?:ChargeRecord[];body?:BodyRecord[];sensor?:SensorRecord[];harness?:HarnessState;doorWork?:DoorWork;shortWork?:ShortWork;ntc?:NtcRecord[];timingRecords?:TimingRecord[];trimRecords?:TrimRecord[];ignitionWork?:IgnitionWork;injectorWork?:InjectorWork;keWork?:KeWork;mappedWork?:MappedWork;relayUpgradeWork?:RelayUpgradeWork;ignitionUpgradeWork?:IgnitionUpgradeWork;generatorUpgradeWork?:GeneratorUpgradeWork}
export interface GameState {
  version:1; seed:number; variant:Fault; orderUid?:OrderUid; phase:Phase; lights:boolean; repaired:boolean;
  isolated?:boolean; tool:boolean; mode:MeterMode; red:Point|null; black:Point|null; next:'red'|'black'; clampWire?:ClampWire|null; clampSetup?:ClampSetup; instrumentReadings?:InstrumentReading[];
  readings:Measurement[]; guess:Fault|null; hints:number; mentorHint?:MentorHintCursor; contactWork?:ContactWork; batteryWork?:BatteryWork;
  xp:number; cash:number; message:string; completed?:number[]; saveRevision?:number; recoveredIntro?:boolean;
  knownNPCs?:NpcId[]; history?:OrderRecord[]; storyEnding?:StoryEnding; practice?:boolean; debugActivity?:'compatibility'|'sandbox'; tuningCareer?:CareerState; compatCareer?:CompatCareer; purchaseCareer?:PurchaseCareer; sandbox?:SandboxState; cafeQuest?:CafeState; courseBadges?:CourseLabId[]; readCourseModules?:string[]; advancedBadges?:LabId[]; mixture?:MixtureRecord[]; mixtureWork?:MixtureWork; signal?:SignalRecord[]; signalWork?:SignalWork; mechanicalProtocol?:true; scopeWiring?:ScopeWiring; sleep?:SleepRecord[]; sleepWork?:SleepWork; sleepMinutes?:number; charge?:ChargeRecord[]; chargeMode?:ChargeMode; chargeWork?:ChargeWork; body?:BodyRecord[]; doorPosition?:DoorPosition; sensor?:SensorRecord[]; sensorWork?:SensorWork; sensorMode?:SensorMode;
  ckpWork?:CkpWork;driveWork?:DriveWork;readyWork?:ReadyWork;fanWork?:FanWork;idleWork?:IdleWork;vvtWork?:VvtWork;gdiWork?:GdiWork; ignitionWork?:IgnitionWork; injectorWork?:InjectorWork; keWork?:KeWork; mappedWork?:MappedWork; relayUpgradeWork?:RelayUpgradeWork; ignitionUpgradeWork?:IgnitionUpgradeWork; generatorUpgradeWork?:GeneratorUpgradeWork; harness?:HarnessState; relayWork?:RelayWork; doorWork?:DoorWork; shortWork?:ShortWork; ntc?:NtcRecord[];ntcWork?:NtcWork;ntcTemp?:NtcTemp;ntcUnplugged?:boolean;timingMode?:TimingMode;timingWork?:TimingWork;timingRecords?:TimingRecord[];trim?:TrimState;scanner?:ScannerState;
  shopKnown?:boolean; ownedLamp?:boolean; lampMode?:ControlLampMode; jumper?:JumperState; lastLamp?:{voltage:number;relative:number;condition:'off'|'dim'|'bright';mainLoad:boolean};
}
export const POINTS:Record<Point,string> = {
  batteryPlus:'АКБ + (30)', batteryMinus:'АКБ − (31)', lampPlus:'Питание правой фары', lampMinus:'Масса правой фары (31)', fuseIn:'Вход предохранителя F1', fuseOut:'Выход предохранителя F1', starterPlus:'Плюс стартера (30)', starterMinus:'Масса двигателя (31)',relayIn:'K1/30 · вход силового контакта',relayOut:'K1/87 · выход силового контакта',relayCoil:'K1/86 · вывод обмотки со стороны S1',relayReturn:'K1/85 · масса обмотки реле',...EXTRA_POINTS
};
export function completedSeeds(s:GameState):number[]{
 const old=s.completed??Array.from({length:Math.min(FAULTS.length,Math.max(0,s.seed+(s.phase==='done'?1:0)))},(_,i)=>i);
 return [...new Set([...old,...(s.history||[]).map(h=>h.seed),...(s.phase==='done'&&!s.practice?[s.seed]:[])])].filter(i=>Number.isInteger(i)&&i>=0&&i<FAULTS.length);
}
export function availableOrders(s:GameState):number[]{const done=new Set(completedSeeds(s));return CAMPAIGN_ORDER.filter(i=>!done.has(i)&&prerequisitesMet(requireOrder(i),done)&&(requireOrder(i).skillUid!=='skill.adaptation'||compatUnlocked(s)));}
export const isOpenCase=(fault:Fault)=>inFamily(fault,'open');
export const isStarterCase=(fault:Fault):fault is 'battery'|'starterSupply'|'starterGround'=>inFamily(fault,'starter');
export const isRelayCase=(fault:Fault):fault is 'relay'|'relayControl'=>inFamily(fault,'relay');
export const isMixtureCase=(fault:Fault):fault is 'intakeLeak'|'fuelSupply'=>inFamily(fault,'mixture');
export const isSignalCase=(fault:Fault):fault is 'signalDropout'|'cylinderWeak'=>inFamily(fault,'signal');
export const isSleepCase=(fault:Fault):fault is 'sleepLeak'|'awakeModule'=>inFamily(fault,'sleep');
export const isChargeCase=(fault:Fault):fault is 'chargeControl'|'chargeRipple'=>inFamily(fault,'charge');
export const isBodyCase=(fault:Fault):fault is 'doorHarness'|'windowJam'=>inFamily(fault,'body');
export const isSensorCase=(fault:Fault):fault is 'sensorSignal'|'sharedReference'=>inFamily(fault,'sensor');
export type Action =
 | {type:'sandboxWork';action:SandboxAction}
 | {type:'start';seed:number} | {type:'toggleLights'} | {type:'isolate'} | {type:'takeTool'}
 | {type:'returnTool'} | {type:'mode';mode:MeterMode} | {type:'probe';point:Point} | {type:'clamp';wire:ClampWire} | {type:'clampZero'} | {type:'clampReverse'}
 | {type:'timingWork';action:TimingWorkAction} | {type:'timingMode';mode:TimingMode} | {type:'timingRecord';kind:TimingKind;timeDiv?:number;channels?:boolean;cursors?:TimingCursor} | {type:'scannerPlug'} | {type:'scannerIgnition'} | {type:'scannerSelect';block:ScannerBlock} | {type:'trimMode';mode:TrimMode} | {type:'trimBank';bank:TrimBank} | {type:'trimCapture';pid:TrimPid} | {type:'trimFlow'} | {type:'trimAdapt'} | {type:'ntcTemp';temp:NtcTemp} | {type:'ntcUnplug'} | {type:'ntcWork';action:NtcWorkAction} | {type:'ntcRecord';kind:'thermometer'|'scan'} | {type:'servicePower'} | {type:'sensorServiceMode'} | {type:'ntcSnapshot'} | {type:'sensorMode';mode:SensorMode} | {type:'sensorWork';action:SensorWorkAction} | {type:'sensorRecord';kind:SensorRecord['kind']} | {type:'sensorDefer'} | {type:'bodyPosition';position:DoorPosition} | {type:'bodyCommand'} | {type:'bodyRecord';kind:BodyRecord['kind']} | {type:'chargeWork';action:ChargeWorkAction} | {type:'chargeMode';mode:ChargeMode} | {type:'chargeRecord';kind:ChargeRecord['kind']} | {type:'sleepWork';action:SleepWorkAction} | {type:'sleepWait'} | {type:'sleepWake'} | {type:'sleepRecord';kind:SleepRecord['kind'];branch?:SleepBranch} | {type:'scopeSelect';lead:ScopeLead} | {type:'scopeProbe';node:ScopeNode} | {type:'scopeClear'} | {type:'signalWork';action:SignalWorkAction} | {type:'recordSignal';kind:SignalRecord['kind'];settings?:ScopeSettings;mechanical?:MechanicalRequest} | {type:'mixtureWork';action:MixtureWorkAction} | {type:'scanMixture';regime:MixtureRegime} | {type:'smokeMixture';zone:SmokeZone} | {type:'fuelMixture'} | {type:'completeCourseLab';lab:CourseLabId} | {type:'readCourseModule';id:string} | {type:'cafeQuest';action:CafeAction} | {type:'tuningCareer';action:CareerAction} | {type:'purchaseCareer';action:PurchaseAction} | {type:'compatCareer';action:CompatAction} | {type:'completeLab';lab:LabId} | {type:'practiceSetup';seed:number;ownedLamp:boolean;shopKnown:boolean;readCourseModules?:string[]} | {type:'meetNpc';npc:NpcId} | {type:'visitShop'} | {type:'buyLamp'} | {type:'testLamp'} | {type:'takeLamp'} | {type:'returnLamp'} | {type:'lampMode';mode:ControlLampMode}
 | {type:'takeJumper'} | {type:'returnJumper'} | {type:'clearJumper'} | {type:'clearProbes'} | {type:'measure'} | {type:'diagnose';fault:Fault}
 | {type:'guideWork';action:GuideAction} | {type:'generatorUpgradeWork';action:GeneratorUpgradeAction} | {type:'ignitionUpgradeWork';action:IgnitionUpgradeAction} | {type:'ignitionUpgradeCrank'} | {type:'relayUpgradeWork';action:RelayUpgradeAction} | {type:'upgradeLight'} | {type:'gdiWork';action:GdiAction} | {type:'driveWork';action:DriveAction} | {type:'readyWork';action:ReadyAction} | {type:'fanWork';action:FanAction} | {type:'idleWork';action:IdleAction} | {type:'vvtWork';action:VvtAction} | {type:'ckpWork';action:CkpAction} | {type:'ckpCrank'} | {type:'mappedWork';action:MappedAction} | {type:'mappedCrank'} | {type:'keWork';action:KeAction} | {type:'keCrank'} | {type:'injectorWork';action:InjectorAction} | {type:'injectorCrank'} | {type:'ignitionWork';action:IgnitionAction} | {type:'ignitionCrank'} | {type:'relayWork';action:RelayAction} | {type:'relayContinue'} | {type:'batteryWork';action:BatteryAction} | {type:'groundDetach'|'contactDetach'} | {type:'contactWork';action:ContactAction} | {type:'connector';action:ConnectorAction} | {type:'harness';action:HarnessAction} | {type:'shortWork';action:ShortAction} | {type:'repair';fault:Fault} | {type:'finish'} | {type:'hint'} | {type:'storyChoose';choice:StoryEndingUid} | {type:'reset';seed:number} | {type:'retryOrder'} | {type:'nextOrder';seed?:number} | {type:'recoverIntro'};

const note = (s:GameState,message:string):GameState => ({...s,message});
export function initialState(seed=0):GameState {
  const order=requireOrder(seed);
  return {version:1,seed,variant:order.fault,orderUid:order.uid,phase:'intro',
    lights:false,repaired:false,isolated:false,tool:false,mode:'off',red:null,black:null,next:'red',clampWire:null,clampSetup:freshClamp(),instrumentReadings:[],
    readings:[],guess:null,hints:0,xp:0,cash:0,shopKnown:false,ownedLamp:false,knownNPCs:[],history:[],advancedBadges:[],courseBadges:[],readCourseModules:[],mixture:[],signal:[],...(isSignalCase(order.fault)?{mechanicalProtocol:true as const}:{}),sleep:[],sleepMinutes:0,charge:[],chargeMode:'off',body:[],doorPosition:'A',...(order.fault==='fuse'?{shortWork:newShortWork()}:{}),...(isIgnitionCase(order.fault)?{ignitionWork:ignitionInitial()}:{}),...(isInjectorCase(order.fault)?{injectorWork:injectorInitial()}:{}),...(isKeCase(order.fault)?{keWork:keInitial()}:{}),...(isCkpCase(order.fault)?{ckpWork:ckpInitial()}:{}),...(isGdiCase(order.fault)?{gdiWork:gdiInitial(order.fault)}:{}),...(isReadyCase(order.fault)?{readyWork:readyInitial()}:{}),...(isDriveCase(order.fault)?{driveWork:driveInitial()}:{}),...(isFanCase(order.fault)?{fanWork:fanInitial()}:{}),...(isIdleCase(order.fault)?{idleWork:idleInitial()}:{}),...(isVvtCase(order.fault)?{vvtWork:vvtInitial()}:{}),...(isMappedCase(order.fault)?{mappedWork:mappedInitial()}:{}),...(isRelayUpgradeCase(order.fault)?{relayUpgradeWork:relayUpgradeInitial()}:{}),...(isIgnitionUpgradeCase(order.fault)?{ignitionUpgradeWork:ignitionUpgradeInitial()}:{}),...(isGeneratorUpgradeCase(order.fault)?{generatorUpgradeWork:generatorUpgradeInitial()}:{}),...(isBodyCase(order.fault)?{doorWork:newDoorWork()}:{}),sensor:[],sensorMode:'A',...(isNtc(order.fault)?{ntc:[],ntcTemp:20 as const,ntcUnplugged:false}:{}),...(isTiming(order.fault)?{timingMode:'idle' as const,timingRecords:[]}:{}),...(isMixtureCase(order.fault)?{trim:initialTrim(),scanner:freshScanner()}:{}),message:'Первый день на СТО. Познакомься с мастером.'};
}
type ClassicCircuitState=Pick<GameState,'variant'|'lights'|'repaired'|'isolated'|'jumper'|'relayUpgradeWork'>&Partial<Pick<GameState,'contactWork'|'harness'|'shortWork'|'lampMode'|'red'|'black'>>;
function lampCondition(s:ClassicCircuitState):LampCondition{
 // Modern physical work is authoritative; the old flag is only a legacy save fallback.
 if(s.variant==='ground'&&s.contactWork)return contactOpen(s.contactWork)?'disconnected':contactResolved(s.contactWork,'ground')?'healthy':'faulted';
 if(isHarnessFault(s.variant)&&s.harness)return s.harness.ends.length?'disconnected':harnessResolved(s.harness,s.variant)?'healthy':'faulted';
 if(s.variant==='fuse'&&s.shortWork)return s.shortWork.fuse==='removed'?'disconnected':s.shortWork.fuse==='new'&&(shortResolved(s.shortWork)||!s.lights)?'healthy':'faulted';
 return s.repaired?'healthy':'faulted';
}
function classicLampSnapshot(s:ClassicCircuitState,forceAuxiliary=false){
 const auxiliary=forceAuxiliary||s.lampMode==='load'&&pairPoints(s.red??null,s.black??null,'lampPlus','lampMinus');
 const profile=lampFaultFor(s.variant);
 return headlampSnapshot({loaded:s.lights,condition:lampCondition(s),isolated:s.isolated,auxiliary},profile);
}
export function voltages(s:ClassicCircuitState):Record<ClassicPoint,number> {
  // Classic fixture dispatch; headlamp parameters/evidence share the authored circuit profile.
  if(s.isolated)return {batteryPlus:0,batteryMinus:0,fuseIn:0,fuseOut:0,lampPlus:0,lampMinus:0,starterPlus:0,starterMinus:0,relayIn:0,relayOut:0,relayCoil:0,relayReturn:0};
  if(isRelayUpgradeCase(s.variant)){const x=relayUpgradeVoltage(s);return {batteryPlus:x.source,batteryMinus:0,fuseIn:x.source,fuseOut:x.source,lampPlus:x.plus,lampMinus:x.minus,starterPlus:x.source,starterMinus:0,relayIn:x.source,relayOut:x.plus,relayCoil:s.lights?x.source:0,relayReturn:0};}
  if(isRelayCase(s.variant)){
    // Source and fuse intact; switch S1 is the explicit command source, winding returns directly to battery minus in this fictional topology; normally open power contacts.
    const v=12.4, coil=s.lights&&(s.repaired||s.variant!=='relayControl')?v:0;
    const out=(coil>0&&s.repaired)||jumperActive(s)?v:0;
    return {batteryPlus:v,batteryMinus:0,fuseIn:v,fuseOut:v,lampPlus:out,lampMinus:0,starterPlus:v,starterMinus:0,relayIn:v,relayOut:out,relayCoil:coil,relayReturn:0};
  }
  if(isStarterCase(s.variant)){
    // Fictional steady-state equivalent of a 12 V starter-load test (not actual engine speed).
    const branch=starterCircuit(s.repaired?undefined:s.variant,s.lights),terminal=branch.batteryPlus;
    return {batteryPlus:terminal,batteryMinus:0,fuseIn:terminal,fuseOut:terminal,lampPlus:terminal,lampMinus:0,
      starterPlus:branch.starterPlus,starterMinus:branch.starterMinus,relayIn:terminal,relayOut:0,relayCoil:0,relayReturn:0};
  }
  const lamp=classicLampSnapshot(s).nodes;
  return {...lamp,starterPlus:lamp.batteryPlus,starterMinus:0,relayIn:lamp.batteryPlus,relayOut:0,relayCoil:0,relayReturn:0};
}
export function voltage(s:ClassicCircuitState,red:Point,black:Point):number {
  const v=voltages(s); return Math.round(((v[red as ClassicPoint]??0)-(v[black as ClassicPoint]??0))*100)/100;
}
export function lampVoltage(s:GameState):number { return Math.abs(voltage(s,'lampPlus','lampMinus')); }
// The public functional result of the relay circuit, without fault identity.
// The same terminal voltage is used by finish and the visible retest card.
export function relayRetestStatus(s:GameState){
 if(s.jumper)return 'jumper' as const;
 if(s.isolated)return 'powerOff' as const;
 if(!s.lights)return 'commandOff' as const;
 return lampVoltage(s)>=12.3?'lit' as const:'dark' as const;
}
export const headlampBrightness=(s:GameState)=>lampFaultFor(s.variant)?classicLampSnapshot(s).mainRelative:relativeLampPower(lampVoltage(s));
export const headlampPowered=(s:GameState)=>!physicalGdiWorkflow(s)&&!physicalReadyWorkflow(s)&&!physicalDriveWorkflow(s)&&!physicalFanWorkflow(s)&&!physicalIdleWorkflow(s)&&!physicalVvtWorkflow(s)&&!physicalCkpWorkflow(s)&&!isIgnitionCase(s.variant)&&!isIgnitionUpgradeCase(s.variant)&&!isInjectorCase(s.variant)&&!isKeCase(s.variant)&&!isMappedCase(s.variant)&&!isGeneratorUpgradeCase(s.variant)&&!s.isolated&&(isRelayCase(s.variant)?lampVoltage(s)>.1:s.lights);
export function starterVoltage(s:GameState):number { return Math.abs(voltage(s,'starterPlus','starterMinus')); }
function relayResistance(s:GameState,red:Point,black:Point){return isRelayComponentPoint(red)||isRelayComponentPoint(black)?relayComponentResistance(s,red,black):relayContinuity(s,red,black);}
export function meterReading(s:GameState):{value:number;unit:InstrumentUnit}|null{
 return readMeter(s,{classicVoltage:(red,black)=>voltage(s,red,black),lampVoltage:()=>lampVoltage(s),lampCurrent:()=>lampFaultFor(s.variant)?classicLampSnapshot(s).mainCurrent:undefined,relayResistance:(red,black)=>{const v=relayResistance(s,red,black);return typeof v==='number'?v:null;}});
}
export function meterText(s:GameState){const r=meterReading(s);return r?r.value.toFixed(r.unit==='мВ'?3:r.unit==='мА'?0:2):s.tool&&s.mode==='ohm'&&s.red&&s.black&&(isRelayCase(s.variant)&&relayResistance(s,s.red,s.black)==='OL'||isIdleCase(s.variant)&&idleResistance(s,s.red,s.black)==='OL'||isVvtCase(s.variant)&&vvtResistance(s,s.red,s.black)==='OL')?'OL':'— —';}
function recordInstrument(s:GameState,r:NonNullable<ReturnType<typeof meterReading>>):GameState{
 if(s.mode==='off')return note(s,'Выбери режим и подключи прибор.');
 const entry:InstrumentReading={mode:s.mode,red:s.mode==='clamp'?null:s.red,black:s.mode==='clamp'?null:s.black,wire:s.mode==='clamp'?s.clampWire||null:null,value:r.value,unit:r.unit,context:instrumentContext(s)+(s.isolated?':isolated':'')+(s.jumper?.second?':jumper':'')+(s.red&&isRelayComponentPoint(s.red)?':component'+(s.relayWork?.benchOn?':bench-on':':bench-off'):''),afterRepair:s.repaired,...(s.mode==='clamp'?{clampDirection:clampSetupFor(s).direction}:{})};
 const instrumentReadings=instrumentLatest([...(s.instrumentReadings||[]),entry]);
 const recorded={...s,instrumentReadings,message:'Записано: '+r.value.toFixed(r.unit==='мВ'?3:r.unit==='мА'?0:2)+' '+r.unit+'.'};
 if(isMixtureCase(s.variant)&&s.trim&&s.mode==='V'&&s.lights&&!s.isolated&&TRIM_MODES.includes(s.trim.mode as 'idle'|'load')&&isTrimPoint(entry.red)&&isTrimPoint(entry.black)&&entry.red!==entry.black){const r:TrimRecord={kind:'feed',mode:s.trim.mode as 'idle'|'load',red:TRIM_POINT_MAP[entry.red],black:TRIM_POINT_MAP[entry.black],value:entry.value,afterRepair:s.repaired};return {...recorded,trim:{...s.trim,records:trimLatest(s.trim.records,r)},message:'Записано: '+trimRecordText(r)};}
 if(isNtc(s.variant)){
  const kind=ntcMeterKind(s);
  if(!kind){const condition=ntcVoltageProblem(s);return {...recorded,message:recorded.message+' Дополнительное измерение сохранено. '+(condition?condition:'Для контрольной отметки сравни источник 5 В, вход ECT и сигнальную массу ECT по отдельности с опорной массой ЭБУ. Вход ↔ сигнальная масса ECT не заменяет эти три пары.')};}
  const row:NtcRecord={kind,temp:s.ntcTemp||20,value:Math.abs(r.value),afterRepair:s.repaired};
  return {...recorded,ntc:ntcLatest(s.ntc||[],row),message:'Записано: '+ntcRecordText(row)+'.'};
 }
 if(s.isolated)return {...recorded,message:recorded.message+(s.mode==='ohm'?' Изолированный модельный путь.':' Источник отключён; это не рабочее измерение.')};
 const {red,black,wire}=entry;
 if(isChargeCase(s.variant)){
  const kind:ChargeRecord['kind']|undefined=s.mode==='V'&&pairPoints(red,black,'batteryPlus','batteryMinus')?'battery':s.mode==='V'&&pairPoints(red,black,'generatorPlus','generatorCase')?'generator':s.mode==='AC'&&(pairPoints(red,black,'generatorPlus','generatorCase')||pairPoints(red,black,'batteryPlus','batteryMinus'))?'ripple':undefined;
  return kind?{...recorded,charge:chargeLatest([...(s.charge||[]),{kind,mode:s.chargeMode||'off',value:Math.abs(r.value),afterRepair:s.repaired}])}: {...recorded,message:recorded.message+' Дополнительный замер; для контроля нужны напряжения АКБ/выхода и AC в указанном режиме.'};
 }
 if(isBodyCase(s.variant)&&s.lights){
  const kind:BodyRecord['kind']|undefined=s.mode==='V'&&pairPoints(red,black,'doorMotorPlus','doorMotorMinus')?'voltage':s.mode==='clamp'&&wire==='motorWire'?'current':undefined;
  return kind?{...recorded,body:bodyLatest([...(s.body||[]),{kind,position:s.doorPosition||'A',value:Math.abs(r.value),afterRepair:s.repaired}]),...(s.doorWork&&kind==='voltage'?{doorWork:addDoorTrace(s.doorWork,s.doorPosition||'A',Math.abs(r.value),s.repaired,s.variant)}:{})}: {...recorded,message:recorded.message+(wire==='motorPair'?' Клещи охватили оба провода: противоположные токи компенсируются. Охвати один провод.':' Это дополнительное наблюдение.')};
 }
 if(isSleepCase(s.variant)){
  const branch=s.mode==='mV'?sleepBranchPair(red,black):undefined;
  const kind:SleepRecord['kind']|undefined=s.mode==='clamp'&&wire==='batteryCable'?'clamp':branch?'fuse':undefined;
  if(kind){const minutes=s.sleepMinutes||0,record:SleepRecord={kind,branch,value:Math.abs(r.value),minutes,afterRepair:s.repaired,...(s.sleepWork?.fusesOut.length?{fusesOut:s.sleepWork.fusesOut.slice()}: {})};
   return {...recorded,sleep:[...(s.sleep||[]).filter(x=>!(x.kind===kind&&x.branch===branch&&x.minutes===minutes&&x.afterRepair===s.repaired&&String(x.fusesOut||[])===String(record.fusesOut||[]))),record].slice(-80)};}
  return {...recorded,message:recorded.message+' Для доказательства сравни общий ток и падение на каждой ветви в mV.'};
 }
 if(isSensorCase(s.variant)&&s.lights&&s.mode==='V'){
  let sensor=s.sensor||[];const mode=s.sensorMode||'A';
  for(const kind of Object.keys(SENSOR_POINTS) as (keyof typeof SENSOR_POINTS)[]){
   const values=sensorPartialValues(instrumentReadings,mode,s.repaired,kind);
   if(values.every((v):v is number=>v!==null))sensor=[...sensor.filter(x=>!(x.kind===kind&&x.mode===mode&&x.afterRepair===s.repaired)),{kind,mode,values,afterRepair:s.repaired}];
  }
  return {...recorded,sensor};
 }
 return recorded;
}
export const LAMP_PRICE=450;
// Separate momentary 6 Ω test lamp, connected only across the fictional right headlamp terminals.
// When the main 3 Ω lamp is on, both loads are in parallel. This never writes DMM evidence.
export function controlLamp(s:ClassicCircuitState):NonNullable<GameState['lastLamp']>{
 const relayVoltage=isRelayCase(s.variant)?Math.abs(voltage(s,'lampPlus','lampMinus')):null;
 const profile=lampFaultFor(s.variant);
 // Relay fixtures retain their independent commanded/jumper behavior. For a
 // classic branch the load itself participates in the same circuit as the DMM.
 const mainLoad=relayVoltage!==null?relayVoltage>.1:s.lights;
 const sample=profile?classicLampSnapshot(s,true):null;
 const v=sample?.terminalVoltage??relayVoltage??0;
 const relative=Math.round(100*relativeLampPower(v));
 return {voltage:Math.round(v*100)/100,relative,condition:relative<1?'off':relative<90?'dim':'bright',mainLoad};
}
// The bicolor probe is a high-impedance-style indicator in this fictional
// headlamp model only. It does not establish ability to carry working current.
export const supportsControlLamp=(fault:Fault)=>!!lampFaultFor(fault)||isRelayCase(fault);
export const controlLampAvailable=(s:Pick<GameState,'ownedLamp'|'variant'|'phase'>)=>!!s.ownedLamp&&supportsControlLamp(s.variant)&&(s.phase==='diagnose'||s.phase==='retest');
export function controlLampPoints(s:Pick<GameState,'variant'|'lampMode'>):Point[]{
 if(!supportsControlLamp(s.variant))return [];
 if(s.lampMode==='load')return ['lampPlus','lampMinus'];
 return meterPoints(s.variant).filter(p=>p!=='relayCoil'&&p!=='relayReturn');
}
export type ControlLampVisual={status:'unconnected'|'off'|'positive'|'negative'|'dim'|'bright';polarity:'positive'|'negative'|'none';relative:number;canRecord:boolean};
export function controlLampVisual(s:GameState):ControlLampVisual{
 const blank:ControlLampVisual={status:'unconnected',polarity:'none',relative:0,canRecord:false};
 if(!s.lampMode||!s.ownedLamp||!s.red||!s.black||!supportsControlLamp(s.variant)||!controlLampPoints(s).includes(s.red)||!controlLampPoints(s).includes(s.black))return blank;
 if(s.lampMode==='load'){
  if(!pairPoints(s.red,s.black,'lampPlus','lampMinus'))return blank;
  const sample=controlLamp(s);
  return {status:sample.condition,polarity:sample.voltage===0?'none':s.red==='lampPlus'?'positive':'negative',relative:sample.relative,canRecord:controlLampAvailable(s)};
 }
 const value=voltage(s,s.red,s.black);
 // A small dead band for the abstract two-color display; not a real probe specification.
 const status=Math.abs(value)<.5?'off':value>0?'positive':'negative';
 return {status,polarity:status==='off'?'none':status,relative:status==='off'?0:100,canRecord:false};
}
const pair = (m:Measurement,a:Point,b:Point) => (m.red===a&&m.black===b)||(m.red===b&&m.black===a);
export function hasProof(s:GameState,fault:Fault):boolean {
  if(isTiming(fault))return isTiming(s.variant)&&timingProof(s.timingRecords||[],fault);
  if(isNtc(fault))return isNtc(s.variant)&&ntcProof(s.ntc||[],fault);
  if(isSensorCase(fault))return sensorProof(s.sensor||[],fault);
  if(isBodyCase(fault))return bodyProof(s.body||[],fault)&&(!s.doorWork||traceReady(s.doorWork,false));
  if(isChargeCase(fault))return chargeProof(s.charge||[],fault);
  if(isSleepCase(fault))return sleepProof(s.sleep||[],fault);
  if(isSignalCase(fault))return signalProof(s.signal||[],fault);
  if(isMixtureCase(fault))return isMixtureCase(s.variant)&&(s.trim?trimProof(s.trim.records,fault)&&SMOKE_ZONES.every(zone=>(s.mixture||[]).some(r=>r.kind==='smoke'&&r.target===zone&&!r.afterRepair&&r.value===mixtureSmoke(fault,false,zone))):mixtureProof(s.mixture||[],fault));
  if(isRelayCase(fault)){
    const valid=s.readings.filter(m=>m.lights&&!m.afterRepair);
    const supply=valid.some(m=>pair(m,'relayIn','batteryMinus')&&Math.abs(m.value)>=12.3);
    const contacts=valid.some(m=>pair(m,'relayIn','relayOut')&&Math.abs(m.value)>=12.3);
    const coil=valid.some(m=>(pair(m,'relayCoil','batteryMinus')||pair(m,'relayCoil','relayReturn'))&&(fault==='relay'?Math.abs(m.value)>=12.3:Math.abs(m.value)<.1));
    return supply&&contacts&&coil;
  }
  if(isStarterCase(fault)){
    const battery=s.readings.filter(m=>!m.afterRepair&&pair(m,'batteryPlus','batteryMinus'));
    if(fault==='battery')return battery.some(m=>!m.lights&&Math.abs(m.value)>=11.7&&Math.abs(m.value)<=12.2)&&battery.some(m=>m.lights&&Math.abs(m.value)<9);
    const [a,b]:[Point,Point]=fault==='starterSupply'?['batteryPlus','starterPlus']:['starterMinus','batteryMinus'];
    return battery.some(m=>m.lights&&Math.abs(m.value)>10.5)&&s.readings.some(m=>m.lights&&!m.afterRepair&&pair(m,a,b)&&Math.abs(m.value)>3);
  }
  const profile=lampFaultFor(fault);
  return profile?lampProof(profile,lampEvidencePort(s.readings)):false;
}
export function hasRetest(s:GameState):boolean {
  if(physicalStarterWorkflow(s))return !!s.repaired&&s.lights&&!s.isolated&&starterVoltage(s)>=10.8;
  if(physicalBodyWorkflow(s)&&isBodyCase(s.variant))return s.repaired&&s.lights&&!s.isolated&&!!bodyFixture(s.variant,s.repaired,s.doorPosition||'A',true).motion&&(s.variant==='doorHarness'?(!s.doorWork||connectorResolved(s.doorWork.connector))&&(s.doorPosition||'A')==='B':!s.doorWork?.guide||guideResolved(s.doorWork.guide));
  if(physicalChargeWorkflow(s))return s.chargeMode==='load'&&s.lights&&!s.isolated&&chargeStatus(s)==='normal'&&!s.chargeWork?.open;
  if(physicalGeneratorUpgradeWorkflow(s)){const r=generatorUpgradeResult(s);return !!s.generatorUpgradeWork&&generatorUpgradeReady(s.generatorUpgradeWork)&&s.chargeMode==='load'&&r.net>0&&!r.lamp;}
  if(physicalIgnitionUpgradeWorkflow(s))return !!s.ignitionUpgradeWork&&ignitionUpgradeReady(s.ignitionUpgradeWork)&&ignitionUpgradeResult(s)==='running';
  if(physicalRelayUpgradeWorkflow(s))return !!s.relayUpgradeWork&&relayUpgradeReady(s.relayUpgradeWork)&&s.relayUpgradeWork.offChecked&&s.lights&&!s.isolated&&lampVoltage(s)>11;
  if(physicalGdiWorkflow(s))return gdiReady(s);
  if(physicalReadyWorkflow(s))return !!s.readyWork&&readyResult(s.readyWork,!!s.isolated).ready&&!s.red&&!s.black&&!s.clampWire;
  if(physicalDriveWorkflow(s))return driveReady(s);
  if(physicalFanWorkflow(s))return fanReady(s);
  if(physicalIdleWorkflow(s))return idleReady(s);
  if(physicalVvtWorkflow(s))return vvtReady(s);
  if(physicalCkpWorkflow(s))return ckpReady(s);
  if(physicalMappedWorkflow(s))return mappedReady(s);
  if(physicalKeWorkflow(s))return keReady(s);
  if(physicalInjectorWorkflow(s))return injectorResult(s)==='running'&&s.repaired;
  if(physicalIgnitionWorkflow(s))return ignitionResult(s)==='running'&&s.repaired;
  if(physicalRelayWorkflow(s))return !!s.repaired&&(!s.relayWork||relayResolved(s.relayWork,s.variant))&&relayRetestStatus(s)==='lit';
  if(physicalHarnessWorkflow(s))return !!s.repaired&&(!s.harness||isHarnessFault(s.variant)&&!!harnessResolved(s.harness,s.variant))&&s.lights&&!s.isolated;
  if(physicalTimingWorkflow(s)&&isTiming(s.variant))return (!s.timingWork||timingWorkResolved(s.timingWork,s.variant))&&timingFunctional(s.variant,s.repaired,s.lights&&!s.isolated);
  if(isTiming(s.variant))return timingProof(s.timingRecords||[],s.variant,true);
  if(physicalNtcWorkflow(s)&&isNtc(s.variant))return s.repaired&&(!s.ntcWork||ntcWorkResolved(s.ntcWork,s.variant))&&ntcFunctional(s.variant,s.repaired,s.lights&&!s.isolated&&!s.ntcUnplugged);
  if(isNtc(s.variant))return ntcProof(s.ntc||[],s.variant,true);
  if(physicalSensorWorkflow(s)&&isSensorCase(s.variant))return s.repaired&&(!s.sensorWork||sensorWorkResolved(s.sensorWork,s.variant))&&sensorFunctional(s.variant,s.repaired,s.lights&&!s.isolated);
  if(isSensorCase(s.variant))return sensorProof(s.sensor||[],s.variant,true);
  if(isBodyCase(s.variant))return bodyRetest(s.body||[])&&(!s.doorWork||(traceReady(s.doorWork,true)&&(s.variant!=='doorHarness'||connectorReady(s.doorWork.connector))));
  if(isChargeCase(s.variant))return chargeRetest(s.charge||[]);
  if(physicalSleepWorkflow(s)&&isSleepCase(s.variant))return sleepFunctional(s.variant,s.repaired,s.sleepMinutes||0,!s.isolated,s.sleepWork);
  if(isSleepCase(s.variant))return sleepRetest(s.sleep||[]);
  if(physicalSignalWorkflow(s)&&isSignalCase(s.variant))return (!s.signalWork||signalWorkResolved(s.signalWork,s.variant))&&signalFunctional(s.variant,s.repaired,s.lights&&!s.isolated);
  if(isSignalCase(s.variant))return signalRetest(s.signal||[]);
  if(physicalMixtureWorkflow(s)&&isMixtureCase(s.variant))return (!s.mixtureWork||mixtureWorkResolved(s.mixtureWork,s.variant))&&mixtureFunctional(s.variant,s.repaired,s.lights&&!s.isolated&&s.trim?.mode!=='warmup');
  if(isMixtureCase(s.variant))return s.trim?trimProof(s.trim.records,s.variant,true)&&SMOKE_ZONES.every(zone=>(s.mixture||[]).some(r=>r.kind==='smoke'&&r.target===zone&&r.afterRepair&&r.value===0)):mixtureRetest(s.mixture||[]);
  if(isStarterCase(s.variant))return s.readings.some(m=>m.afterRepair&&m.lights&&pair(m,'starterPlus','starterMinus')&&Math.abs(m.value)>=10.8);
  return lampRetest(lampEvidencePort(s.readings));
}
export const purchaseUnlocked=(s:GameState)=>!s.practice&&s.xp>=400&&completedSeeds(s).length>=4;
export const compatUnlocked=(s:GameState)=>(s.practice===true&&s.debugActivity==='compatibility')||(!s.practice&&s.xp>=2000&&completedSeeds(s).length>=20);
function storyInput(s:GameState):StoryInput{
 return {completed:completedSeeds(s),history:s.history||[],available:availableOrders(s),phase:s.phase,ending:s.storyEnding};
}
export const storyProgress=(s:GameState)=>storyOverview(storyInput(s));
const careerCarry=(s:GameState)=>({xp:s.xp,cash:s.cash,completed:completedSeeds(s),recoveredIntro:s.recoveredIntro,...(s.storyEnding?{storyEnding:s.storyEnding}:{}),shopKnown:!!s.shopKnown,ownedLamp:!!s.ownedLamp,knownNPCs:s.knownNPCs||[],history:s.history||[],advancedBadges:s.advancedBadges||[],tuningCareer:s.tuningCareer,compatCareer:s.compatCareer,purchaseCareer:s.purchaseCareer,cafeQuest:s.cafeQuest,sandbox:s.sandbox,courseBadges:s.courseBadges||[],readCourseModules:s.readCourseModules||[]});
export function reduce(s:GameState,a:Action):GameState {
  if(a.type==='storyChoose'){
    if(s.practice||s.storyEnding)return s;
    const ending=chooseStoryEnding(storyInput(s),a.choice);
    return ending?{...s,storyEnding:ending,message:text(STORY.completeTextUid as TextUid)}:s;
  }
  if(a.type==='reset') return orderBySeed(a.seed)?{...initialState(a.seed),completed:[],recoveredIntro:false}:s;
  if(a.type==='recoverIntro'){
    if(s.practice||s.xp!==0||completedSeeds(s).length||s.recoveredIntro)return s;
    return {...initialState(4),completed:[0,1,2,3],recoveredIntro:true,xp:400,cash:6000,readCourseModules:s.readCourseModules||[],message:'Восстановлены четыре вводных заказа по подтверждению игрока. Старые измерения не восстановлены.'};
  }
  if(a.type==='practiceSetup')return orderBySeed(a.seed)?{...initialState(a.seed),practice:true,ownedLamp:a.ownedLamp,shopKnown:a.shopKnown,readCourseModules:a.readCourseModules||[],message:'Тренировка: прогресс основной смены не изменится.'}:s;
  if(a.type==='readCourseModule'){
    const module=COURSE_MODULES.find(m=>m.id===a.id);if(!module)return s;
    if((s.readCourseModules||[]).includes(module.id))return s;
    return {...s,readCourseModules:[...(s.readCourseModules||[]),module.id],message:'М'+module.id+' отмечен как прочитанный. Это не проверка знаний. Возвращайся к мастеру.'};
  }
  if(a.type==='completeCourseLab')return {...s,courseBadges:[...new Set([...(s.courseBadges||[]),a.lab])],message:'Лабораторная исходного курса выполнена.'};
  if(a.type==='sandboxWork'){
    if(s.practice&&s.debugActivity!=='sandbox')return note(s,'Дополнительный заказ доступен в основной смене.');
    if(!s.sandbox&&a.action.type!=='enter')return s;
    const before=s.sandbox||sandboxInitial(),next=sandboxReduce(before,a.action),earned=!before.done&&next.done&&!s.practice;
    const sandbox=s.debugActivity==='sandbox'&&!before.done&&next.done?{...next,message:sandboxComplete(next,true)}:next;
    return {...s,sandbox,xp:s.xp+(earned?100:0),cash:s.cash+(earned?1500:0),message:sandbox.message};
  }
  if(a.type==='cafeQuest'){
    if(s.practice)return note(s,'Дополнительные сюжетные задачи сохраняются только в основной смене.');
    if(!s.cafeQuest&&a.action!=='discover')return note(s,'Сначала познакомься с Леной в кафе.');
    const before=s.cafeQuest||cafeInitial(),cafeQuest=cafeReduce(before,a.action),earned=before.phase!=='done'&&cafeQuest.phase==='done'?CAFE_REWARD:{xp:0,cash:0};
    return {...s,cafeQuest,xp:s.xp+earned.xp,cash:s.cash+earned.cash,message:cafeQuest.message};
  }
  if(a.type==='purchaseCareer'){
    if(!purchaseUnlocked(s))return note(s,'Осмотры доступны после 4 основных заказов и 400 XP, не в тренировке.');
    const before=s.purchaseCareer||purchaseInitial(),purchaseCareer=purchaseReduce(before,a.action);
    const job=PURCHASE_JOBS[before.index],earned=purchaseCareer.reports.length>before.reports.length?{xp:job.reward,cash:job.cash}:{xp:0,cash:0};
    return {...s,purchaseCareer,xp:s.xp+earned.xp,cash:s.cash+earned.cash,message:purchaseCareer.message};
  }
  if(a.type==='compatCareer'){
    if(!compatUnlocked(s))return note(s,'Специализация требует 20 основных заказов и 2000 XP.');
    const before=s.compatCareer||compatInitial(),next=compatReduce(before,a.action),compatCareer=s.debugActivity==='compatibility'?{...next,message:next.message.replace(/\s*\+\d+ XP\.$/,' · DEBUG: XP не начислен.')}:next;
    const reward=!s.practice&&compatCareer.reports.length>before.reports.length?compatReward(COMPAT_JOBS[before.index]):{xp:0,cash:0};
    return {...s,compatCareer,xp:s.xp+reward.xp,cash:s.cash+reward.cash,message:compatCareer.message};
  }
  if(a.type==='tuningCareer'){
    if(s.practice||s.xp<900||!s.advancedBadges?.includes('tuning'))return note(s,'Специализация требует 900 XP и лабораторного зачёта по калибровке.');
    const before=s.tuningCareer||careerInitial(),tuningCareer=careerReduce(before,a.action);
    const earned=tuningCareer.reports.length>before.reports.length?careerReward(tuningCareer.job):{xp:0,cash:0};
    return {...s,tuningCareer,xp:s.xp+earned.xp,cash:s.cash+earned.cash,message:tuningCareer.message};
  }
  if(a.type==='completeLab')return {...s,advancedBadges:[...new Set([...(s.advancedBadges||[]),a.lab])],message:'Лабораторная работа завершена.'};
  if(a.type==='meetNpc')return {...s,knownNPCs:[...new Set([...(s.knownNPCs||[]),a.npc])]};
  if(a.type==='visitShop')return {...s,shopKnown:true,knownNPCs:[...new Set<NpcId>([...(s.knownNPCs||[]),'shopkeeper'])],message:'Сергей показал каталог. Теперь можно открыть его из сумки.'};
  if(a.type==='buyLamp'){
    if(s.practice)return note(s,'В тренировке покупки не изменяют основной набор.');
    if(!s.shopKnown)return note(s,'Сначала познакомься с Сергеем в магазине «Радиатор».');
    if(s.ownedLamp)return note(s,'Контрольная лампа уже в твоём наборе.');
    if(s.cash<LAMP_PRICE)return note(s,'Не хватает игровых рублей. Заверши заказ; инструмент необязателен.');
    return {...s,cash:s.cash-LAMP_PRICE,ownedLamp:true,message:'Контрольная лампа добавлена в набор; покупка только за игровые рубли.'};
  }
  if(a.type==='retryOrder'){
    if(jumperAttached(s))return note(s,'Сначала обесточь модель и сними перемычку.');
    if(!freePhysicalWorkflow(s)||s.phase==='intro'||s.phase==='done')return s;
    return {...initialState(s.seed),...careerCarry(s),practice:s.practice,phase:'diagnose',message:'Начали эту заявку заново. Ранее заработанные деньги, опыт и другие заказы сохранены.'};
  }
  if(a.type==='nextOrder'){
    const available=availableOrders(s),target=a.seed??available[0];
    if(s.phase!=='done'||s.practice||!available.includes(target))return s;
    return {...initialState(target),...careerCarry(s),message:'Выбран следующий заказ. Прими его, когда будешь готов.'};
  }
  if(a.type==='start') {
    if(s.phase!=='intro'||!orderBySeed(a.seed)) return s;
    return {...initialState(a.seed),...careerCarry(s),practice:s.practice,phase:'diagnose',message:isGeneratorUpgradeCase(initialState(a.seed).variant)?'Клиент: под нагрузкой АКБ слабеет. Сравни токи штатного генератора и подбери согласованный комплект.':isIgnitionUpgradeCase(initialState(a.seed).variant)?'Клиент: стартер крутит, мотор не запускается. Проверь штатный распределитель и подбери согласованный комплект БСЗ.':isRelayUpgradeCase(initialState(a.seed).variant)?'Клиент: сначала восстанови исходную цепь, затем подбери релейный поджгут и проверь свет в пределах сметы.':isNissanCkp(initialState(a.seed).variant)?'Клиент: двигатель работает, но горит Check Engine.':initialState(a.seed).variant==='ckpHarnessOpen'?'Клиент: стартер крутит, но мотор не схватывает.':isMappedCase(initialState(a.seed).variant)?'Клиент: под нагрузкой мотор держит температуру выше привычной.':isKeCase(initialState(a.seed).variant)?'Клиент: на холодную заводится, после тёплой стоянки нет.':isInjectorCase(initialState(a.seed).variant)?(isCentralInjector(initialState(a.seed).variant)?'Клиент: стартер крутит, мотор не запускается.':'Клиент: двигатель работает с пропусками.'):isElectronicIgnition(initialState(a.seed).variant)?'Клиент: мотор запускается, но работает неровно. Осмотри систему зажигания.':isIgnitionCase(initialState(a.seed).variant)?'Клиент: стартер крутит, но мотор не запускается. Проверь систему зажигания у машины.':isTiming(initialState(a.seed).variant)?'Клиент: тяга и стабильность изменились. Сравни цель ЭБУ и независимое событие искры в двух записях.':isNtc(initialState(a.seed).variant)?'Клиент: показание температуры ниже ожидаемого. Сравни независимую температуру, сканер, напряжения и отдельный NTC в двух состояниях.':isSensorCase(initialState(a.seed).variant)?'Клиент: сканер сообщает о низком входе A. Проверь общий источник, две опоры, массы и сигналы в двух положениях.':isBodyCase(initialState(a.seed).variant)?'Клиент: стеклоподъёмник ненадёжен. Сравни две позиции двери, напряжение/ток и механическое состояние при остановленном и обесточенном приводе.':isChargeCase(initialState(a.seed).variant)?'Клиент: после поездки АКБ остаётся слабой. Сравни покой, холостой и нагрузочный режим, выход источника и пульсации.':isSleepCase(initialState(a.seed).variant)?'Клиент: АКБ разряжается после стоянки. Сравни ток в активном и спящем состоянии, затем локализуй ветвь.':isSignalCase(initialState(a.seed).variant)?'Клиент: двигатель работает неравномерно. Сравни форму сигнала до и после соединения, затем вклад цилиндров и независимый контроль.':isMixtureCase(initialState(a.seed).variant)?'Клиент: мотор работает неровно, сообщение о бедной смеси. Сканер показывает симптом; сравни два режима, герметичность и подачу.':isRelayCase(initialState(a.seed).variant)?'Клиент: обе фары не загораются по команде. Выключатель S1 подаёт команду; проверь напряжение между выводами обмотки K1/86 и K1/85 и силовой контакт K1/30–87 отдельно.':isStarterCase(initialState(a.seed).variant)?'Клиент: стартер крутит вяло. Сравни АКБ в покое и под пусковой нагрузкой, проверь силовые участки.':isOpenCase(initialState(a.seed).variant)?'Клиент: правая фара не горит. Лампу уже проверили. Локализуй разрыв, прежде чем менять детали.':'Клиент: правая фара тусклее левой. Лампу уже меняли. Найди причину, не меняй исправные детали.'};
  }
  if(s.phase==='intro') return note(s,'Сначала поговори с мастером и прими заказ.');
  if(s.phase==='done') return note(s,'Заказ закрыт. Можно начать следующий вариант.');
  switch(a.type) {
    case 'timingWork':{
      if(!physicalTimingWorkflow(s)||!isTiming(s.variant)||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с архивным узлом недоступна.');
      const w=s.timingWork||timingWorkInitial(s.variant,s.repaired),safe=!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire&&!s.scopeWiring?.A&&!s.scopeWiring?.B&&!s.scopeWiring?.ref;
      const result=timingWorkReduce(w,a.action,s.variant,safe);if(result.state===w)return note(s,result.message);
      return {...s,timingWork:result.state,phase:result.state.removed?'repair':'retest',guess:null,repaired:timingWorkResolved(result.state,s.variant),message:result.message};
    }
    case 'timingMode':
      if(!isTiming(s.variant)||s.phase==='repair'||!TIMING_MODES.includes(a.mode))return s;
      return {...s,timingMode:a.mode,message:'Выбран сопоставимый режим '+(a.mode==='idle'?'A':'B')+'.'};
    case 'timingRecord':{
      if(!isTiming(s.variant)||s.phase==='repair')return note(s,'Угловая запись доступна при диагностике и контроле.');
      const mode=s.timingMode||'idle',f=timingFixture(s.variant,s.repaired,mode),afterRepair=s.repaired;
      if(a.kind==='input'){
       if(s.lights||!s.isolated||s.scopeWiring?.A||s.scopeWiring?.B||s.scopeWiring?.ref||s.red||s.black||s.clampWire)return note(s,'Останови архив, сними щупы и отключи питание для независимого отчёта входа.');
      }else if(!s.lights||s.isolated)return note(s,'Включи архив и выбери нужный режим.');
      let r:TimingRecord;
      switch(a.kind){
      case 'command':r={kind:'command',mode,value:f.command,afterRepair};break;
      case 'thermometer':r={kind:'thermometer',mode,value:f.therm,afterRepair};break;
      case 'ecuTemperature':r={kind:'ecuTemperature',mode,value:f.ecuTemp,limited:f.limited,afterRepair};break;
      case 'phase':r={kind:'phase',mode,offset:f.phaseOffset,afterRepair};break;
      case 'input':r={kind:'input',mode,result:f.tempInputReport,afterRepair};break;
      case 'event':
       if(!a.channels||!a.timeDiv||a.timeDiv<2||a.timeDiv>5||!scopeReady(s))return note(s,'Подключи оба канала к независимой ВМТ и датчику искры, опору к массе, выбери A+B и 2–5 мс/дел.');
       if(!a.cursors||!timingCursorsValid(s.variant,s.repaired,mode,a.cursors))return note(s,'Курсоры должны совпасть с двумя наблюдаемыми фронтами: импульсом искры и проверенной ВМТ сжатия.');
       r={kind:'event',mode,spark:a.cursors.spark!,tdc:a.cursors.tdc!,angle:timingAngle(f.rpm,a.cursors.spark!,a.cursors.tdc!),afterRepair};break;
      default:return s;}
      return {...s,timingRecords:timingLatest(s.timingRecords||[],r),message:'Записано: '+timingRecordText(r)+'.'};
    }
    case 'scannerPlug':case 'scannerIgnition':case 'scannerSelect':{
      if(!s.scanner||!s.trim||!isMixtureCase(s.variant)||!['diagnose','retest'].includes(s.phase))return note(s,'Интерфейс DLC недоступен для этого этапа.');
      const v=s.scanner;
      if(a.type==='scannerPlug')return {...s,scanner:{...v,plugged:!v.plugged,block:null},message:v.plugged?'Адаптер отсоединён.':'Адаптер подключён к DLC этой машины.'};
      if(a.type==='scannerIgnition'){
       if(s.isolated)return note(s,'Питание цепи отключено. Зажигание недоступно.');
       if(s.lights)return note(s,'Сначала останови двигатель.');
       return {...s,scanner:{...v,ignition:!v.ignition,block:null},message:v.ignition?'Зажигание выключено.':'Зажигание включено, двигатель остановлен.'};
      }
      const status=scannerStatus(s);
      if(status==='unplugged'||status==='no-power'||status==='ignition-off')return note(s,'Сначала подключи адаптер и включи зажигание при доступном питании.');
      if(a.block!=='engine'&&a.block!=='body')return s;
      return {...s,scanner:{...v,block:a.block},message:a.block==='engine'?'Связь с блоком двигателя установлена.':'Этот блок не отвечает в данной конфигурации; это не нулевой PID.'};
    }
    case 'trimMode':case 'trimBank':case 'trimCapture':case 'trimFlow':case 'trimAdapt':{
      if(!isMixtureCase(s.variant)||!s.trim||s.phase==='repair')return note(s,'Сканер новой модели доступен при диагностике и контроле смеси.');
      const t=s.trim;
      if(a.type==='trimMode')return ['warmup','idle','load'].includes(a.mode)?{...s,trim:{...t,mode:a.mode},message:'Режим архива изменён.'}:s;
      if(a.type==='trimBank')return ['B1','B2'].includes(a.bank)?{...s,trim:{...t,bank:a.bank},message:a.bank==='B1'?'Банк 1 выбран.':'B2 не поддерживается моделью; это не нулевое значение.'}:s;
      if((a.type==='trimCapture'||a.type==='trimAdapt')&&!scannerLinked(s))return note(s,'Для записи PID нужен активный сеанс связи с ЭБУ двигателя.');
      if(!s.lights||s.isolated||t.mode==='warmup')return note(s,'Нужен активный сопоставимый режим замкнутого контура A или B.');
      const mode=t.mode,afterRepair=s.repaired,adapted=t.adaptedModes.includes(mode),f=trimFixture(s.variant,afterRepair,mode,adapted);
      if(a.type==='trimAdapt'){
       if(!afterRepair||t.bank!=='B1')return note(s,'Документированный цикл модели выполняется после ремонта в поддерживаемой ячейке.');
       return {...s,trim:{...t,adaptedModes:[...new Set([...t.adaptedModes,mode])]},message:'Цикл выбранной ячейки модели завершён; запиши новые STFT и LTFT.'};
      }
      if(a.type==='trimCapture'&&t.bank!=='B1')return note(s,'Этот банк отсутствует. Выбери поддерживаемый B1, не записывай нулевые значения.');
      if(a.type==='trimCapture'&&!TRIM_PIDS.includes(a.pid))return s;
      const r:TrimRecord=a.type==='trimFlow'?{kind:'flow',mode,request:f.request,actual:f.actual,afterRepair}:{kind:'pid',pid:a.pid,bank:'B1',mode,value:f[a.pid],rpm:f.rpm,temp:f.temp,load:f.load,afterRepair,adapted};
      return {...s,trim:{...t,records:trimLatest(t.records,r)},message:'Записано: '+trimRecordText(r)+'.'};
    }
    case 'ntcTemp':{
      if(!isNtc(s.variant)||s.phase==='repair'||![20,80].includes(a.temp)||a.temp===(s.ntcTemp||20))return s;
      return {...s,ntcTemp:a.temp,message:'Температура стабилизировалась. Сравни термометр и показание ECT.'};
    }
    case 'ntcWork':{
      if(!isNtc(s.variant)||!physicalNtcWorkflow(s)||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с узлом ECT недоступна.');
      const w=s.ntcWork||ntcWorkInitial(s.variant,s.repaired),safe=!!s.isolated&&!s.lights&&!!s.ntcUnplugged&&!s.red&&!s.black&&!s.clampWire&&(s.ntcTemp||20)===20;
      const result=ntcWorkReduce(w,a.action,safe);
      if(result.state===w)return note(s,result.message);
      return {...s,ntcWork:result.state,phase:result.state.removed?'repair':'retest',guess:null,repaired:ntcWorkResolved(result.state,s.variant),message:result.message};
    }
    case 'ntcUnplug':{
      if(s.ntcWork?.removed)return note(s,'Сначала установи снятую деталь ECT.');
      if(!isNtc(s.variant))return note(s,'Разъём ECT не относится к текущей цепи.');
      const issue=ntcConnectorProblem(s);if(issue)return note(s,issue);
      return {...s,ntcUnplugged:!s.ntcUnplugged,message:s.ntcUnplugged?'Разъём ECT соединён.':'Датчик электрически отделён от проводки. Омметр подключай только к двум выводам NTC.'};
    }
    case 'ntcRecord':{
      if(!isNtc(s.variant)||s.phase==='repair')return note(s,'Наблюдения ECT доступны при диагностике и контроле.');
      if(a.kind==='scan'){const issue=ntcScanProblem(s);if(issue)return note(s,issue);}
      const temp=s.ntcTemp||20,r:NtcRecord={kind:a.kind,temp,value:ntcFixture(s.variant,s.repaired,temp)[a.kind],afterRepair:s.repaired};
      return {...s,ntc:ntcLatest(s.ntc||[],r),message:'Записано: '+ntcRecordText(r)+'.'};
    }
    case 'sensorWork':{
      if(!isSensorCase(s.variant)||!physicalSensorWorkflow(s)||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с контактами датчиков недоступна.');
      const w=s.sensorWork||sensorWorkInitial(s.variant,s.repaired),safe=!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire;
      const result=sensorWorkReduce(w,a.action,safe);if(result.state===w)return note(s,result.message);
      return {...s,sensorWork:result.state,phase:result.state.disconnected?'repair':'retest',guess:null,repaired:sensorWorkResolved(result.state,s.variant),message:result.message};
    }
    case 'ntcSnapshot':{
      if(!isNtc(s.variant)||!physicalNtcWorkflow(s)||s.phase==='repair')return note(s,'Наблюдение ECT недоступно.');
      const measured=reduce(s,{type:'ntcRecord',kind:'thermometer'});
      return ntcScanProblem(s)?measured:reduce(measured,{type:'ntcRecord',kind:'scan'});
    }
    case 'sensorServiceMode':
    case 'servicePower':{
      const sensor=physicalSensorWorkflow(s),ntc=physicalNtcWorkflow(s),charge=physicalChargeWorkflow(s),body=physicalBodyWorkflow(s),starter=physicalStarterWorkflow(s),sleep=physicalSleepWorkflow(s),mixture=physicalMixtureWorkflow(s),ready=physicalReadyWorkflow(s),drive=physicalDriveWorkflow(s),fan=physicalFanWorkflow(s),idle=physicalIdleWorkflow(s),vvt=physicalVvtWorkflow(s),gdi=physicalGdiWorkflow(s);
      if(!(sensor||ntc||charge||body||starter||sleep||mixture||ready||drive||fan||idle||vvt||gdi)||!['diagnose','retest','repair'].includes(s.phase))return note(s,'Сервисный режим здесь недоступен.');
      if(s.sensorWork?.disconnected||s.ntcWork?.removed||s.chargeWork?.open||s.sleepWork?.disconnected||s.mixtureWork?.removed||s.readyWork?.removed||s.driveWork?.removed||s.fanWork?.removed||s.idleWork?.removed||s.vvtWork?.removed||s.gdiWork?.removed)return note(s,'Сначала собери узел.');
      if(s.isolated){
        const cleared=reduce(s,{type:'clearProbes'});
        const assembled=ready&&cleared.readyWork?.unplugged?reduce(cleared,{type:'readyWork',action:{type:'connector'}}):gdi&&cleared.gdiWork?.unplugged?reduce(cleared,{type:'gdiWork',action:{type:'connector'}}):drive&&cleared.driveWork?.unplugged?reduce(cleared,{type:'driveWork',action:{type:'connector'}}):fan&&cleared.fanWork?.unplugged?reduce(cleared,{type:'fanWork',action:{type:'connector'}}):idle&&cleared.idleWork?.unplugged?reduce(cleared,{type:'idleWork',action:{type:'connector'}}):vvt&&cleared.vvtWork?.unplugged?reduce(cleared,{type:'vvtWork',action:{type:'connector'}}):ntc&&cleared.ntcUnplugged?reduce(cleared,{type:'ntcUnplug'}):cleared;
        return reduce(assembled,{type:'isolate'});
      }
      const stopped=ready&&s.lights?reduce(s,{type:'readyWork',action:{type:'mode',mode:'off'}}):gdi&&s.lights?reduce(s,{type:'gdiWork',action:{type:'mode',mode:'off'}}):drive&&s.lights?reduce(s,{type:'driveWork',action:{type:'mode',mode:'off'}}):fan&&s.lights?reduce(s,{type:'fanWork',action:{type:'mode',mode:'off'}}):idle&&s.lights?reduce(s,{type:'idleWork',action:{type:'mode',mode:'off'}}):vvt&&s.lights?reduce(s,{type:'vvtWork',action:{type:'mode',mode:'off'}}):charge?reduce(s,{type:'chargeMode',mode:'off'}):s.lights?reduce(s,body?{type:'bodyCommand'}:{type:'toggleLights'}):s;
      const cleared=reduce(stopped,{type:'clearProbes'}),isolated=reduce(cleared,{type:'isolate'});
      if(!isolated.isolated)return isolated;
      if(ntc&&!isolated.ntcUnplugged)return reduce(isolated,{type:'ntcUnplug'});
      if(gdi&&!isolated.gdiWork?.unplugged)return reduce(isolated,{type:'gdiWork',action:{type:'connector'}});
      if(ready&&!isolated.readyWork?.unplugged)return reduce(isolated,{type:'readyWork',action:{type:'connector'}});
      if(drive&&!isolated.driveWork?.unplugged)return reduce(isolated,{type:'driveWork',action:{type:'connector'}});
      if(fan&&!isolated.fanWork?.unplugged)return reduce(isolated,{type:'fanWork',action:{type:'connector'}});
      if(idle&&!isolated.idleWork?.unplugged)return reduce(isolated,{type:'idleWork',action:{type:'connector'}});
      if(vvt&&!isolated.vvtWork?.unplugged)return reduce(isolated,{type:'vvtWork',action:{type:'connector'}});
      return {...isolated,message:'Система остановлена, щупы сняты, цепь обесточена.'};
    }
    case 'sensorMode':{
      if(!isSensorCase(s.variant))return note(s,'Эта проверка датчиков доступна в соответствующем заказе.');
      return {...s,sensorMode:a.mode,message:'Положение датчиков '+a.mode+'.'};
    }
    case 'sensorDefer':{
      if(!isSensorCase(s.variant)||s.phase!=='diagnose')return s;
      return note(s,'Мастер: разумно не менять детали без доказательства. Продолжай сравнение обеих ветвей; штрафа нет.');
    }
    case 'sensorRecord':{
      if(!isSensorCase(s.variant)||s.phase==='repair')return note(s,'Наблюдение доступно при диагностике и контроле датчиков.');
      if(!s.lights||s.isolated)return note(s,'Включи входы, чтобы сравнить значения под заданным условием.');
      if(a.kind!=='scan')return note(s,'Выбери каждый вывод красным щупом, общую опору чёрным; запиши каждое показание.');
      const mode=s.sensorMode||'A',values=sensorFixture(s.variant,s.repaired,mode).scan;
      const record:SensorRecord={kind:a.kind,mode,values,afterRepair:s.repaired};
      return {...s,sensor:[...(s.sensor||[]).filter(x=>!(x.kind===record.kind&&x.mode===mode&&x.afterRepair===s.repaired)),record].slice(-80),message:'Записано: '+values.map(v=>v.toFixed(2)).join(' / ')+' В. Сопоставь обе ветви.'};
    }
    case 'bodyPosition':case 'bodyCommand':case 'bodyRecord':{
      if(!isBodyCase(s.variant)||(s.phase==='repair'&&!(a.type==='bodyCommand'&&s.lights)&&!(a.type==='bodyPosition'&&s.isolated&&(s.doorWork?.connector.stage==='unplugged'||s.doorWork?.connector.stage==='retained'))))return note(s,'Привод доступен на этапе диагностики или контроля.');
      if(a.type==='bodyPosition')return {...s,doorPosition:a.position,...(s.doorWork&&a.position!==s.doorPosition?{doorWork:{...s.doorWork,connector:{...s.doorWork.connector,probe:null,lastReading:null}}}:{}),message:'Дверь в положении '+a.position+'.'};
      if(a.type==='bodyCommand')return s.isolated?note(s,'Подключи питание цепи.'): {...s,lights:!s.lights,message:s.lights?'Привод остановлен.':'Подана команда приводу.'};
      if(a.kind==='voltage'||a.kind==='current')return note(s,'Напряжение — двумя щупами на приводе, ток — клещами на одном проводе.');
      if(a.kind==='guide'&&(!s.isolated||s.lights))return note(s,'Для независимого механического сравнения отключи питание цепи и останови привод.');
      if(a.kind!=='guide'&&(s.isolated||!s.lights))return note(s,'Подключи источник и подай команду приводу.');
      const position=s.doorPosition||'A',value=bodyFixture(s.variant,s.repaired,position,s.lights)[a.kind];
      return {...s,body:bodyLatest([...(s.body||[]),{kind:a.kind,position,value,afterRepair:s.repaired}]),message:a.kind==='guide'?'Независимый контроль направляющей: '+value+'/100 ('+(value===100?'свободный ход':'ограниченный ход')+' в этой цепи).':physicalBodyWorkflow(s)?'Наблюдение записано.':'Наблюдение записано. Проверь список необходимых наблюдений.'};
    }
    case 'chargeWork':{
      if(!physicalChargeWorkflow(s)||!isChargeCase(s.variant)||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с генератором здесь недоступна.');
      const before=s.chargeWork??chargeWorkInitial(s.variant,s.repaired),r=chargeWorkReduce(before,a.action,!!s.isolated&&!s.lights&&(!s.chargeMode||s.chargeMode==='off')&&!s.red&&!s.black&&!s.clampWire);
      if(r.state===before)return note(s,r.message);
      return {...s,chargeMode:s.chargeMode??'off',chargeWork:r.state,...assemblyPhase(s,before,r.state,()=>chargeWorkResolved(r.state,s.variant as import('./chargeModel').ChargeFault)),message:r.message};
    }
    case 'chargeMode':{
      if(!(isChargeCase(s.variant)||physicalGeneratorUpgradeWorkflow(s))||s.isolated||(s.phase==='repair'&&a.mode!=='off'))return note(s,'Подключи источник и выбери допустимый этап.');
      return {...s,chargeMode:a.mode,lights:a.mode!=='off',message:a.mode==='off'?'Двигатель остановлен.':'Режим работы двигателя изменён.'};
    }
    case 'chargeRecord':{
      return note(s,'Выбери режим измерителя, две физические точки и запиши показание. Готовые значения не засчитываются.');
    }
    case 'sleepWork':{
      if(!physicalSleepWorkflow(s)||!isSleepCase(s.variant)||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с ветвями недоступна.');
      const w=s.sleepWork||sleepWorkInitial(s.variant,s.repaired),safe=!!s.isolated&&!s.red&&!s.black&&!s.clampWire;
      const result=sleepWorkReduce(w,a.action,safe);if(result.state===w)return note(s,result.message);
      const phase=a.action.type==='fuse'?(s.phase==='repair'?'diagnose':s.phase):result.state.disconnected?'repair':'retest';
      return {...s,sleepWork:result.state,phase,guess:null,repaired:sleepWorkResolved(result.state,s.variant),sleepMinutes:0,message:result.message};
    }
    case 'sleepWake':case 'sleepWait':case 'sleepRecord':{
      if(!isSleepCase(s.variant)||s.isolated||s.phase==='repair')return note(s,'Нужен подключённый источник и диагностический этап.');
      if(a.type==='sleepRecord'&&a.kind!=='status')return note(s,'Общий ток измеряется клещами на одном проводе АКБ, падение — двумя щупами mV на предохранителе.');
      if(a.type==='sleepWake')return {...s,sleepMinutes:0,message:'Электронные блоки пробудились, ток активного режима снова увеличился.'};
      if(a.type==='sleepWait')return {...s,sleepMinutes:Math.min(60,(s.sleepMinutes||0)+20),message:'Прошло 20 минут. Теперь проверь состояние и ток.'};
      const minutes=s.sleepMinutes||0,value=sleepValue(s.variant,s.repaired,minutes,'status',undefined,s.sleepWork?.fusesOut);
      const record:SleepRecord={kind:'status',value,minutes,afterRepair:s.repaired,...(s.sleepWork?.fusesOut.length?{fusesOut:s.sleepWork.fusesOut.slice()}: {})};
      return {...s,sleep:[...(s.sleep||[]).filter(x=>!(x.kind==='status'&&x.minutes===minutes&&x.afterRepair===s.repaired)),record].slice(-80),message:value?'Сеть спит.':'Сеть активна.'};
    }
    case 'scopeSelect': return (isSignalCase(s.variant)||isTiming(s.variant))&&s.phase!=='repair'?{...s,scopeWiring:{A:null,B:null,ref:null,...s.scopeWiring,selected:a.lead}}:s;
    case 'scopeProbe':{
      if((!isSignalCase(s.variant)&&!isTiming(s.variant))||s.phase==='repair'||!SCOPE_NODES.includes(a.node))return s;
      const w=s.scopeWiring||{A:null,B:null,ref:null,selected:'A' as const};
      const next:ScopeLead=w.selected==='A'?'B':w.selected==='B'?'ref':'A';
      return {...s,scopeWiring:{...w,[w.selected]:a.node,selected:next}};
    }
    case 'scopeClear':return {...s,scopeWiring:undefined};
    case 'signalWork':{
      if(!physicalSignalWorkflow(s)||!isSignalCase(s.variant)||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с сигнальной цепью недоступна.');
      const w=s.signalWork||signalWorkInitial(s.variant,s.repaired),safe=!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire&&!s.scopeWiring?.A&&!s.scopeWiring?.B&&!s.scopeWiring?.ref;
      const result=signalWorkReduce(w,a.action,s.variant,safe);if(result.state===w)return note(s,result.message);
      return {...s,signalWork:result.state,phase:result.state.removed?'repair':'retest',guess:null,repaired:signalWorkResolved(result.state,s.variant),message:result.message};
    }
    case 'recordSignal':{
      if(!isSignalCase(s.variant)||s.phase==='repair')return note(s,'Сигнальная запись недоступна на этом этапе.');
      if(a.kind==='mechanical'&&s.mechanicalProtocol){
       if(!mechanicalReady(s))return note(s,'Останови двигатель, сними приборы и отключи питание для отдельного механического архива.');
       const observation=observeMechanical(s.variant,s.repaired,a.mechanical);
       if(!observation.record)return note(s,observation.problem);
       const record:SignalRecord={kind:'mechanical',value:observation.value,afterRepair:s.repaired,mechanical:observation.record};
       return {...s,signal:[...(s.signal||[]).filter(row=>!(row.kind==='mechanical'&&row.afterRepair===s.repaired)),record].slice(-80),message:'Четыре независимых наблюдения сохранены. Сопоставь их со вкладом цилиндров.'};
      }
      if(s.isolated||!s.lights)return note(s,'Запусти двигатель для получения сравнительных записей.');
      if(a.kind==='scope'){
       if(!validScopeSettings(a.settings))return note(s,'Выбери настройки осциллографа.');
       const wiring=s.scopeWiring||{A:null,B:null,ref:null,selected:'A' as const},fault=s.variant;
       const frame=acquireScope(wiring,a.settings,true,'scopeGround',(node,t)=>node==='scopeGround'?0:signalTrace(fault,s.repaired,t,node==='scopeSource'?'A':'B'));
       const observation=compareSignalFrame(frame,wiring,true);
       if(!observation.capture)return note(s,observation.problem);
       const record:SignalRecord={kind:'scope',value:observation.value,afterRepair:s.repaired,capture:observation.capture};
       // One current capture per before/after state; distinct frozen settings
       // replace only the same stage, never inflate history or XP.
       return {...s,signal:[...(s.signal||[]).filter(r=>!(r.kind==='scope'&&r.afterRepair===s.repaired)),record].slice(-80),message:'Кадр сохранён. Сравни три независимых наблюдения.'};
      }
      const value=signalSummary(s.variant,s.repaired,a.kind);
      return {...s,signal:[...(s.signal||[]).filter(r=>!(r.kind===a.kind&&r.value===value&&r.afterRepair===s.repaired)),{kind:a.kind,value,afterRepair:s.repaired}].slice(-80),message:'Запись сохранена. Сравни три независимых наблюдения.'};
    }
    case 'mixtureWork':{
      if(!physicalMixtureWorkflow(s)||!isMixtureCase(s.variant)||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с впуском и цепью подачи недоступна.');
      const w=s.mixtureWork||mixtureWorkInitial(s.variant,s.repaired),safe=!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire;
      const result=mixtureWorkReduce(w,a.action,safe);if(result.state===w)return note(s,result.message);
      return {...s,mixtureWork:result.state,phase:result.state.removed?'repair':'retest',guess:null,repaired:mixtureWorkResolved(result.state,s.variant),trim:s.trim?{...s.trim,adaptedModes:[]}:s.trim,message:result.message};
    }
    case 'scanMixture':case 'smokeMixture':case 'fuelMixture':{
      if(!isMixtureCase(s.variant)||s.phase==='repair')return note(s,'Специальный тест доступен при диагностике и контроле смеси.');
      if(s.trim&&a.type!=='smokeMixture')return note(s,'Выбери актуальный PID или отдельный отчёт подачи в новой панели.');
      if(a.type==='smokeMixture'&&(s.lights||!s.isolated))return note(s,'Для теста герметичности останови мотор и отключи питание цепи.');
      if(a.type!=='smokeMixture'&&(!s.lights||s.isolated))return note(s,'Для получения параметров подключи питание цепи и запусти двигатель.');
      const kind=a.type==='scanMixture'?'scan':a.type==='smokeMixture'?'smoke':'fuel';
      const target=a.type==='scanMixture'?a.regime:a.type==='smokeMixture'?a.zone:'load';
      const value=a.type==='scanMixture'?mixtureScan(s.variant,s.repaired,a.regime):a.type==='smokeMixture'?mixtureSmoke(s.variant,s.repaired,a.zone):mixtureFuel(s.variant,s.repaired);
      const record:MixtureRecord={kind,target,value,afterRepair:s.repaired};
      return {...s,mixture:[...(s.mixture||[]).filter(r=>!(r.kind===kind&&r.target===target&&r.value===value&&r.afterRepair===s.repaired)),record].slice(-80),message:kind==='scan'?'Коррекция '+value+'%.':kind==='smoke'?(value?'Трассер виден на участке.':'Выход трассера не обнаружен.'):'Индекс подачи '+value+' из 100.'};
    }
    case 'takeJumper':{
      if(!jumperAvailable(s)||s.tool||s.lampMode)return note(s,'Сначала убери другой прибор; перемычка доступна только в этой модели реле 12 В.');
      if(s.jumper)return s;
      return {...s,jumper:{first:null,second:null},message:'Защищённая перемычка взята. Отключи питание модели, затем выбери два контакта.'};
    }
    case 'returnJumper':
      if(!s.jumper)return s;
      if(jumperAttached(s)&&!s.isolated)return note(s,'Сначала отключи питание модели.');
      return {...s,jumper:undefined,message:'Перемычка убрана.'};
    case 'takeLamp':{
      if(!jumperAllowsHandheld(s))return note(s,'Подключи оба зажима или убери перемычку перед сменой прибора.');
      if(!controlLampAvailable(s))return note(s,'Контрольная лампа доступна из личного набора только на силовой цепи фар этой модели.');
      if(s.tool&&(s.red||s.black||s.clampWire))return note(s,'Сними щупы или клещи мультиметра перед сменой прибора.');
      if(s.lampMode)return s;
      return {...s,lampMode:'indicator',tool:false,mode:'off',red:null,black:null,clampWire:null,next:'red',message:'Контрольная лампа взята. Выбери две точки силовой цепи фары.'};
    }
    case 'returnLamp':
      return s.lampMode?{...s,lampMode:undefined,red:null,black:null,next:'red',message:'Контрольная лампа убрана, щупы сняты.'}:s;
    case 'lampMode':
      if(!s.lampMode||!controlLampAvailable(s))return note(s,'Возьми контрольную лампу в допустимом заказе.');
      if(s.lampMode===a.mode)return s;
      return {...s,lampMode:a.mode,red:null,black:null,next:'red',message:a.mode==='indicator'?'Индикатор полярности: выбери две точки.':'Нагрузочная проба 6 Ом: только между питанием и массой правой фары в этой модели.'};
    case 'testLamp':{
      if(!s.ownedLamp)return note(s,'Контрольная лампа отсутствует в наборе.');
      if(!controlLampAvailable(s))return note(s,'Контрольная лампа в этом посту разрешена только на клеммах фары при диагностике или контроле.');
      if(s.tool&&(s.red||s.black||s.clampWire))return note(s,'Сними щупы мультиметра перед отдельным опытом.');
      if(s.lampMode!=='load'||!controlLampVisual(s).canRecord)return note(s,'Для отдельной нагрузочной пробы выбери режим 6 Ом и подключи оба щупа к питанию и массе правой фары.');
      const lastLamp=controlLamp(s);
      const description=lastLamp.condition==='bright'?'ярко':lastLamp.condition==='dim'?'тускло':'не горит';
      return {...s,lastLamp,message:'Контрольная лампа: '+description+'. Это отдельная нагрузочная проверка, а не доказательство места дефекта.'};
    }
    case 'generatorUpgradeWork':{
      if(!physicalGeneratorUpgradeWorkflow(s)||!s.generatorUpgradeWork)return note(s,'Доработка недоступна.');
      const result=generatorUpgradeReduce(s.generatorUpgradeWork,a.action,!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire);
      if(result.state===s.generatorUpgradeWork)return note(s,result.message);
      return {...s,generatorUpgradeWork:result.state,...assemblyPhase(s,s.generatorUpgradeWork,result.state,()=>generatorUpgradeReady(result.state)),message:result.message};
    }
    case 'ignitionUpgradeCrank':{
      if(!physicalIgnitionUpgradeWorkflow(s)||!s.ignitionUpgradeWork||s.isolated||s.ignitionUpgradeWork.open)return note(s,'Собери узел и подключи питание.');
      const next={...s,lights:!s.lights};return {...next,message:ignitionResultText[ignitionUpgradeResult(next)]+'.'};
    }
    case 'ignitionUpgradeWork':{
      if(!physicalIgnitionUpgradeWorkflow(s)||!s.ignitionUpgradeWork)return note(s,'Доработка недоступна.');
      const result=ignitionUpgradeReduce(s.ignitionUpgradeWork,a.action,!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire);
      if(result.state===s.ignitionUpgradeWork)return note(s,result.message);
      return {...s,ignitionUpgradeWork:result.state,...assemblyPhase(s,s.ignitionUpgradeWork,result.state,()=>ignitionUpgradeReady(result.state)),message:result.message};
    }
    case 'upgradeLight':{
      if(!physicalRelayUpgradeWorkflow(s)||!s.relayUpgradeWork||s.isolated||s.relayUpgradeWork.open)return note(s,'Собери узел и подключи питание.');
      const relayUpgradeWork=s.relayUpgradeWork.installed&&s.lights?{...s.relayUpgradeWork,offChecked:true}:s.relayUpgradeWork;
      return {...s,relayUpgradeWork,lights:!s.lights,message:s.lights?'Штатная команда выключена.':'Штатная команда включена.'};
    }
    case 'relayUpgradeWork':{
      if(!physicalRelayUpgradeWorkflow(s)||!s.relayUpgradeWork)return note(s,'Доработка недоступна.');
      const result=relayUpgradeReduce(s.relayUpgradeWork,a.action,!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire);
      if(result.state===s.relayUpgradeWork)return note(s,result.message);
      return {...s,relayUpgradeWork:result.state,...assemblyPhase(s,s.relayUpgradeWork,result.state,()=>relayUpgradeReady(result.state)),message:result.message};
    }
    case 'gdiWork':{
      if(!physicalGdiWorkflow(s)||!s.gdiWork||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с узлом недоступна.');
      const a0=a.action,w=s.gdiWork,r=gdiReduce(w,a0,!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire,!!s.isolated);
      if(r.state===w)return note(s,r.message);
      const closed=!!w.removed&&!r.state.removed;
      return {...s,gdiWork:r.state,lights:r.state.mode!=='off',phase:r.state.removed?'repair':closed?'retest':s.phase,repaired:gdiResolved(r.state),message:r.message};
    }
    case 'readyWork':{
      if(!physicalReadyWorkflow(s)||!s.readyWork||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Учебный архив READY недоступен.');
      const w=s.readyWork,r=readyReduce(w,a.action,!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire,!!s.isolated);
      if(r.state===w)return note(s,r.message);
      const closed=!!w.removed&&!r.state.removed;
      return {...s,readyWork:r.state,lights:r.state.mode!=='off',phase:r.state.removed?'repair':closed?'retest':s.phase,repaired:readyResolved(r.state),message:r.message};
    }
    case 'driveWork':{
      if(!physicalDriveWorkflow(s)||!s.driveWork||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с этим узлом недоступна.');
      const a0=a.action,w=s.driveWork,r=driveReduce(w,a0,!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire,!!s.isolated,s.variant);
      if(r.state===w)return note(s,r.message);
      const closed=!!w.removed&&!r.state.removed;
      return {...s,driveWork:r.state,lights:r.state.mode!=='off',phase:r.state.removed?'repair':closed?'retest':s.phase,repaired:driveResolved(r.state),message:r.message};
    }
    case 'fanWork':{
      if(!physicalFanWorkflow(s)||!s.fanWork||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с вентилятором недоступна.');
      const a0=a.action,w=s.fanWork,r=fanReduce(w,a0,!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire,!!s.isolated);
      if(r.state===w)return note(s,r.message);
      const closed=!!w.removed&&!r.state.removed;
      return {...s,fanWork:r.state,lights:r.state.mode!=='off',phase:r.state.removed?'repair':closed?'retest':s.phase,repaired:fanResolved(r.state),message:r.message};
    }
    case 'idleWork':{
      if(!physicalIdleWorkflow(s)||!s.idleWork||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с этим узлом недоступна.');
      const a0=a.action,w=s.idleWork,r=idleReduce(w,a0,!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire,!!s.isolated,s.variant);
      if(r.state===w)return note(s,r.message);
      const closed=!!w.removed&&!r.state.removed;
      return {...s,idleWork:r.state,lights:r.state.mode!=='off',phase:r.state.removed?'repair':closed?'retest':s.phase,repaired:idleResolved(r.state),message:r.message};
    }
    case 'vvtWork':{
      if(!physicalVvtWorkflow(s)||!s.vvtWork||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с VVT недоступна.');
      const a0=a.action,w=s.vvtWork,r=vvtReduce(w,a0,!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire,!!s.isolated,s.variant);
      if(r.state===w)return note(s,r.message);
      const closed=!!w.removed&&!r.state.removed;
      return {...s,vvtWork:r.state,lights:r.state.mode!=='off',phase:r.state.removed?'repair':closed?'retest':s.phase,repaired:vvtResolved(r.state,s.variant),message:r.message};
    }
    case 'ckpCrank':{
      if(!physicalCkpWorkflow(s)||!s.ckpWork||s.isolated||s.ckpWork.removed)return note(s,'Собери цепь и подключи питание.');
      const next={...s,lights:!s.lights};
      return {...next,message:ckpPublicStatus(next)};
    }
    case 'ckpWork':{
      if(!physicalCkpWorkflow(s)||!s.ckpWork||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с сигнальным узлом недоступна.');
      const w=s.ckpWork,out=ckpReduce(w,a.action,s.lights,!!s.isolated,s.variant);
      if(out.state===w)return note(s,out.message);
      const closed=!!w.removed&&!out.state.removed;
      return {...s,ckpWork:out.state,phase:out.state.removed?'repair':closed?'retest':s.phase,repaired:out.state.removed?false:closed?ckpResolved(out.state,s.variant):s.repaired,message:out.message};
    }
    case 'mappedCrank':{
      if(!physicalMappedWorkflow(s)||!s.mappedWork)return note(s,'Управляемое охлаждение здесь недоступно.');
      const r=mappedCrank(s.mappedWork,!!s.isolated);
      return {...s,mappedWork:r.state,lights:r.state.engine,message:r.message};
    }
    case 'mappedWork':{
      if(!physicalMappedWorkflow(s)||!s.mappedWork)return note(s,'Управляемое охлаждение здесь недоступно.');
      const r=mappedReduce(s.mappedWork,a.action,!!s.isolated);
      if(r.state===s.mappedWork)return note(s,r.message);
      const closed=!!s.mappedWork.removed&&!r.state.removed;
      return {...s,mappedWork:r.state,phase:closed?'retest':r.state.removed?'repair':s.phase,repaired:closed?mappedResolved(r.state):r.state.removed?false:s.repaired,lights:r.state.engine,message:r.message};
    }
    case 'keCrank':{
      if(!physicalKeWorkflow(s)||!s.keWork)return note(s,'Система KE здесь недоступна.');
      const r=keCrank(s.keWork,!!s.isolated);
      return {...s,keWork:r.state,lights:r.state.engine==='running',message:r.message};
    }
    case 'keWork':{
      if(!physicalKeWorkflow(s)||!s.keWork)return note(s,'Система KE здесь недоступна.');
      const r=keReduce(s.keWork,a.action,!!s.isolated);
      if(r.state===s.keWork)return note(s,r.message);
      const closed=!!s.keWork.removed&&!r.state.removed;
      return {...s,keWork:r.state,phase:closed?'retest':r.state.removed?'repair':s.phase,repaired:closed?keResolved(r.state):r.state.removed?false:s.repaired,lights:r.state.engine==='running',message:r.message};
    }
    case 'injectorCrank':{
      if(!physicalInjectorWorkflow(s)||!s.injectorWork||s.isolated||injectorOpen(s.injectorWork))return note(s,'Сначала восстанови соединения и питание.');
      const next={...s,lights:!s.lights};return {...next,message:injectorResultText[injectorResult(next)]+'.'};
    }
    case 'injectorWork':{
      if(!physicalInjectorWorkflow(s)||!s.injectorWork)return note(s,'Тестер здесь недоступен.');
      const result=injectorReduce(s.injectorWork,a.action,!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire,s.variant);
      if(result.state===s.injectorWork)return note(s,result.message);
      const closed=injectorOpen(s.injectorWork)&&!injectorOpen(result.state);
      return {...s,injectorWork:result.state,phase:closed?'retest':injectorOpen(result.state)?'repair':s.phase,repaired:closed?injectorResolved(result.state,s.variant):injectorOpen(result.state)?false:s.repaired,message:result.message};
    }
    case 'ignitionCrank':{
      if(!physicalIgnitionWorkflow(s)||!s.ignitionWork||s.isolated||ignitionOpen(s.ignitionWork))return note(s,'Сначала собери узел зажигания и подключи питание.');
      const next={...s,lights:!s.lights};return {...next,message:ignitionResultText[ignitionResult(next)]+'.'};
    }
    case 'ignitionWork':{
      if(!physicalIgnitionWorkflow(s)||!s.ignitionWork)return note(s,'Этот узел зажигания недоступен.');
      const result=ignitionReduce(s.ignitionWork,a.action,s.variant,!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire);
      if(result.state===s.ignitionWork)return note(s,result.message);
      const closed=ignitionOpen(s.ignitionWork)&&!ignitionOpen(result.state);
      return {...s,ignitionWork:result.state,phase:closed?'retest':ignitionOpen(result.state)?'repair':s.phase,repaired:closed&&ignitionResolved(result.state,s.variant),message:result.message};
    }
    case 'toggleLights': if(physicalReadyWorkflow(s))return note(s,'Запросы учебного архива выбираются в HUD.'); if(physicalGdiWorkflow(s))return note(s,'Режим двигателя выбирается в HUD.'); if(physicalDriveWorkflow(s))return note(s,'Режим привода выбирается в HUD.'); if(physicalFanWorkflow(s))return note(s,'Скорость вентилятора выбирается в HUD.'); if(physicalIdleWorkflow(s))return note(s,'Режим двигателя выбирается в HUD.'); if(physicalVvtWorkflow(s))return note(s,'Режим VVT выбирается в HUD.'); if(physicalCkpWorkflow(s))return note(s,isSmartChargeCase(s.variant)?'Архив доступен в HUD или у адаптера Smart Charge.':isIdsiSignalCase(s.variant)?'Архив доступен в HUD или у учебного адаптера.':isEgsSignalCase(s.variant)?'Архив доступен в HUD или у разъёма АКПП.':'Пуск доступен в HUD или у ДПКВ.'); if(physicalGeneratorUpgradeWorkflow(s))return note(s,'Режим двигателя выбирается у генератора.'); if(physicalIgnitionUpgradeWorkflow(s))return note(s,'Запуск выполняется у узла зажигания.'); if(physicalRelayUpgradeWorkflow(s))return note(s,'Штатная команда доступна у релейного поджгута.'); if(physicalMappedWorkflow(s))return note(s,'Пуск доступен в HUD или у F265.'); if(physicalKeWorkflow(s))return note(s,'Пуск доступен в HUD или у стенда KE.'); if(physicalInjectorWorkflow(s))return note(s,'Запуск доступен в HUD или у узла впрыска.'); if(physicalIgnitionWorkflow(s))return note(s,'Запуск выполняется у узла зажигания.'); if(physicalFuseWorkflow(s)&&s.shortWork?.fuse==='new'&&!s.repaired&&!s.isolated&&!s.lights)return {...s,lights:true,shortWork:{...s.shortWork,fuse:'tripped'},message:'F1 снова сработал. Свет не восстановлен. Отключи питание и продолжай поиск.'};if(isNtc(s.variant)&&s.ntcUnplugged)return note(s,'Сначала соедини разъём ECT.');if(isBodyCase(s.variant))return note(s,'Для кузовного заказа используй кнопку привода.');if(isChargeCase(s.variant))return note(s,'Выбери режим двигателя в HUD.');if(isSleepCase(s.variant))return note(s,'В этом заказе двигатель выключен; используй пробуждение и ожидание сети.');return s.isolated?note(s,'Питание цепи отключено. Сначала восстанови питание.'):{...s,lights:!s.lights,...(s.scanner&&!s.lights?{scanner:{...s.scanner,ignition:true}}:{}),message:isTiming(s.variant)?(!s.lights?'Просмотр архива включён.':'Архив остановлен.'):isNtc(s.variant)?(!s.lights?'Цепь ECT включена.':'Цепь ECT выключена; для омметра отключи питание и разъём.'):isSensorCase(s.variant)?(!s.lights?'Датчики включены.':'Датчики остановлены.'):(isMixtureCase(s.variant)||isSignalCase(s.variant)||isTiming(s.variant))?(!s.lights?'Двигатель запущен.':'Двигатель остановлен.'):isStarterCase(s.variant)?(!s.lights?'Пусковая нагрузка включена. Сравни напряжение.':'Пусковая нагрузка остановлена; питание ещё присутствует.'):(!s.lights?'Фары включены. Сравни яркость.':'Фары выключены, но питание F1 ещё присутствует.')};
    case 'isolate':
      if(s.isolated&&s.gdiWork&&(s.gdiWork.removed||s.gdiWork.unplugged))return note(s,isDpfCase(s.variant)?'Собери адаптер G450.':'Собери цепь насоса подачи.');
      if(s.isolated&&s.readyWork&&(s.readyWork.removed||s.readyWork.unplugged))return note(s,'Собери учебный адаптер.');
      if(s.isolated&&s.driveWork&&(s.driveWork.removed||s.driveWork.unplugged))return note(s,'Собери узел.');
      if(s.isolated&&s.fanWork&&(s.fanWork.removed||s.fanWork.unplugged))return note(s,'Собери блок реле.');
      if(s.isolated&&s.idleWork&&(s.idleWork.removed||s.idleWork.unplugged))return note(s,'Собери дроссельный узел.');
      if(s.isolated&&s.vvtWork&&(s.vvtWork.removed||s.vvtWork.unplugged))return note(s,'Собери узел VVT и соедини разъём.');
      if(physicalCkpWorkflow(s)&&s.ckpWork){
        if(s.lights||s.ckpWork.removed)return note(s,isArchivePulseCase(s.variant)?'Останови архив и собери узел.':'Останови двигатель и собери узел.');
        return {...s,isolated:!s.isolated,ckpWork:{...s.ckpWork,A:null,B:null},message:s.isolated?'Питание подключено.':'Адаптеры сняты, питание отключено.'};
      }
      if(s.isolated&&s.timingWork?.removed)return note(s,'Установи снятый входной модуль перед подключением питания.');
      if(s.isolated&&s.signalWork?.removed)return note(s,'Установи снятую клемму перед восстановлением питания.');
      if(s.isolated&&s.mixtureWork?.removed)return note(s,'Установи снятую деталь перед подключением питания.');
      if(s.isolated&&s.sleepWork?.disconnected)return note(s,'Восстанови соединение модуля перед включением питания.');
      if(s.isolated&&s.sensorWork?.disconnected)return note(s,'Соедини разъединённый контакт датчиков перед подключением питания.');
      if(s.isolated&&s.doorWork?.guide?.open)return note(s,'Установи внутреннюю панель двери перед подключением питания.');
      if(s.isolated&&s.chargeWork?.open)return note(s,'Собери генератор перед восстановлением питания.');
      if(s.isolated&&s.batteryWork?.detached)return note(s,'Сначала сними зажимы ЗУ и подключи АКБ к бортовой цепи.');
      if(s.isolated&&s.generatorUpgradeWork?.open)return note(s,'Восстанови привод и соединения перед включением питания.');
      if(s.isolated&&s.ignitionUpgradeWork?.open)return note(s,'Собери комплект и восстанови соединения перед включением питания.');
      if(s.isolated&&s.relayUpgradeWork?.open)return note(s,'Собери защищённый комплект перед восстановлением питания.');
      if(s.mappedWork&&physicalMappedWorkflow(s)){
        const w=s.mappedWork;
        if(w.engine||w.removed)return note(s,'Останови двигатель и собери сухой макет.');
        if(!s.isolated){
          if(w.heat!==MAPPED.ambient)return note(s,'Дай модели остыть до сервисного состояния.');
          // In the dry simulator, one deliberate service transition stows
          // both attached adapters before isolation; no live-fluid procedure.
          return {...s,isolated:true,mappedWork:{...w,meterPoint:null,scannerConnected:false},message:'Приборы сняты, сухой макет переведён в сервисный режим.'};
        }
        if(w.meterPoint||w.scannerConnected)return note(s,'Сними приборы с макета перед восстановлением питания.');
        return {...s,isolated:false,message:'Рабочий режим восстановлен.'};
      }
      if(s.keWork&&(s.keWork.engine==='running'||s.keWork.connected||s.keWork.removed))return note(s,'Останови двигатель, сними манометр и собери сухой стенд.');
      if(s.isolated&&s.injectorWork&&injectorOpen(s.injectorWork))return note(s,'Отсоедини тестер и восстанови штатный разъём.');
      if(s.isolated&&s.ignitionWork&&ignitionOpen(s.ignitionWork))return note(s,'Установи снятые детали и восстанови соединения.');
      if(s.isolated&&physicalContactWorkflow(s)&&contactOpen(s.contactWork))return note(s,'Собери силовое соединение перед подключением питания.');
      if(s.isolated&&s.jumper?.first&&!s.jumper.second)return note(s,'Подключи второй зажим или сними первый.');
      if(s.isolated&&relayOpen(s.relayWork))return note(s,'Узел разъединён. Собери его перед восстановлением питания.');
      if(s.isolated&&s.shortWork&&shortOpen(s.shortWork))return note(s,'Ветви или F1 разъединены. Заверши работу, сними щупы и восстанови соединения перед подключением питания.');
      if(s.isolated&&isNtc(s.variant)&&s.ntcUnplugged)return note(s,'Сначала соедини разъём ECT.');
      if(s.isolated&&s.doorWork&&connectorOpen(s.doorWork.connector))return note(s,'X2 разъединён. Закончи работу и соедини корпуса перед подключением питания.');
      if(s.isolated&&isHarnessFault(s.variant)&&s.harness&&s.harness.ends.length)return note(s,'Жгут разъединён. Закончи проверку и восстанови разъёмы перед подключением питания.');
      if(s.lights||s.red||s.black||s.clampWire||s.scopeWiring?.A||s.scopeWiring?.B||s.scopeWiring?.ref)return note(s,isBodyCase(s.variant)?'Останови привод и сними щупы/клещи перед изменением питания.':isChargeCase(s.variant)?'Останови двигатель и сними щупы/клещи перед изменением питания.':isSleepCase(s.variant)?'Сними щупы и клещи перед изменением питания.':(isSensorCase(s.variant)||isNtc(s.variant))?'Останови датчики и сними щупы.':(isMixtureCase(s.variant)||isSignalCase(s.variant)||isTiming(s.variant))?'Останови двигатель и сними сигнальные щупы.':isStarterCase(s.variant)?'Останови пусковую нагрузку и сними щупы.':'Выключи фары и сними щупы перед изменением питания.');
      return {...s,isolated:!s.isolated,...(s.scanner?{scanner:{...s.scanner,ignition:false,block:null}}:{}),...(isSleepCase(s.variant)?{sleepMinutes:0}:{}),message:!s.isolated?'Источник отключён. Все точки этой цепи обесточены.':'Источник подключён.'};
    case 'takeTool': if(!jumperAllowsHandheld(s))return note(s,'Установи оба зажима или убери перемычку перед сменой прибора.');if(s.lampMode&&(s.red||s.black))return note(s,'Сними щупы контрольной лампы перед сменой прибора.');if(isIgnitionUpgradeCase(s.variant))return note(s,'Работа с изолированным комплектом выполняется у распределителя.');if(isMappedCase(s.variant))return note(s,'Мультиметр для F265 доступен в сумке.');if(isKeCase(s.variant))return note(s,'Манометр KE доступен в сумке.');if(isInjectorCase(s.variant))return note(s,'Тестер форсунок доступен в сумке; работа у узла впрыска.');if(isIgnitionCase(s.variant))return note(s,'Отдельные щупы снятой детали находятся у узла зажигания.');if(noMeter(s.variant))return note(s,'Для этой задачи используй предусмотренный сканер, осциллограф или мотортестер.');return {...s,lampMode:undefined,tool:true,mode:isIdleCase(s.variant)&&isCvtCase(s.variant)?'ohm':'V',red:null,black:null,clampWire:null,clampSetup:freshClamp(),next:'red',message:'Мультиметр взят. Выбери режим и подключи точки.'};
    case 'returnTool': return {...s,...(s.shortWork?{shortWork:{...s.shortWork,red:null,black:null,next:'red' as const}}:{}),tool:false,mode:'off',red:null,black:null,clampWire:null,clampSetup:freshClamp(),next:'red',message:'Прибор возвращён.'};
    case 'mode': if(a.mode==='ohm'&&(isRelayCase(s.variant)||physicalFuseWorkflow(s))&&!s.isolated)return note(s,'Режим Ω доступен только на отключённом модельном пути.');return s.tool&&meterModes(s.variant).includes(a.mode)?{...s,mode:a.mode,red:null,black:null,clampWire:null,...(s.shortWork?{shortWork:{...s.shortWork,red:null,black:null,next:'red' as const}}:{}),clampSetup:a.mode==='off'?freshClamp():clampSetupFor(s),next:'red',message:a.mode==='clamp'?(clampSetupFor(s).zeroed?'Токовые клещи DC. Выбери один проводник.':'Токовые клещи DC. Сначала ZERO на сомкнутых губках без проводника.'):a.mode==='AC'?'Переменное напряжение. Выбери две точки.':a.mode==='mV'?'Милливольты. Выбери обе стороны участка.':a.mode==='V'?'Измерение постоянного напряжения.':a.mode==='ohm'?(isRelayCase(s.variant)?'Ω: только изолированный модельный путь реле.':physicalFuseWorkflow(s)?'Ω: только снятый F1 или отделённая ветвь.':isIdleCase(s.variant)?'Ω: только отделённые, обесточенные обмотки.':'Омметр: только на обесточенном, разъединённом NTC.'):'Прибор выключен.'}:note(s,'Возьми мультиметр и выбери допустимый режим.');
    case 'probe': {
      if(jumperInHand(s)&&s.jumper){
        if(!jumperAvailable(s)||!jumperPoints().includes(a.point))return note(s,'Эта точка недоступна защищённой перемычке.');
        if(!s.isolated)return note(s,'Отключи питание модели перед подключением зажимов.');
        if(s.jumper.second)return note(s,'Сначала сними оба зажима.');
        if(!s.jumper.first)return {...s,jumper:{first:a.point,second:null},message:'Первый зажим: '+POINTS[a.point]+'. Выбери второй.'};
        const j={first:s.jumper.first,second:a.point};
        if(!jumperEffect(j))return note(s,'Защита модели: соединение не разрешено. Первый зажим остаётся на месте.');
        return {...s,jumper:j,message:'Перемычка подключена. Включи питание модели и посмотри на фары.'};
      }
      if(s.lampMode){
        if(!controlLampAvailable(s)||!controlLampPoints(s).includes(a.point))return note(s,'Эта точка недоступна контрольной лампе в выбранном режиме.');
        if(s.lampMode==='load'&&s.next==='black'&&s.red===a.point)return note(s,'Для нагрузки 6 Ом выбери вторую клемму правой фары.');
        return s.next==='red'?{...s,red:a.point,black:null,next:'black',message:'Красный щуп контрольной лампы: '+POINTS[a.point]+'. Выбери чёрный.'}:{...s,black:a.point,next:'red',message:'Чёрный щуп контрольной лампы: '+POINTS[a.point]+'. Смотри индикатор.'};
      }
      if(physicalFuseWorkflow(s)&&s.mode==='ohm')return note(s,'Омметр подключается к снятому F1 или отделённой ветви у блока.');
      const component=isRelayComponentPoint(a.point);
      if(component&&(!relayComponentExposed(s,a.point)||s.mode!=='ohm'))return note(s,'Выбери Ω и точки снятого компонента.');
      if(!s.tool||!['V','AC','mV','ohm'].includes(s.mode)||s.phase==='repair'&&!component)return note(s,'Возьми прибор и выбери режим измерения.');
      if(!meterPoints(s.variant).includes(a.point))return note(s,'Эта точка не входит в текущую цепь.');
      if(s.mode==='ohm'&&isRelayCase(s.variant)&&!s.isolated)return note(s,'Омметр не подключается к запитанной модели.');
      if((isSensorCase(s.variant)||isSleepCase(s.variant))&&s.next==='black'&&s.red===a.point)return note(s,'Выбери вторую точку. Первый щуп остаётся на месте.');
      if(isGdiCase(s.variant)&&s.next==='black'&&s.red===a.point)return note(s,'Выбери вторую точку. Первый щуп остаётся на месте.');
      if(isReadyCase(s.variant)&&(s.isolated||s.readyWork?.unplugged||s.readyWork?.removed||s.next==='black'&&s.red===a.point))return note(s,'Выбери отдельную точку сухого адаптера.');
      if(isDriveCase(s.variant)&&(s.isolated||s.driveWork?.unplugged||s.readyWork?.removed||s.driveWork?.removed||s.next==='black'&&s.red===a.point))return note(s,'Выбери отдельную точку подключённой модели.');
      if(isFanCase(s.variant)&&(s.isolated||s.fanWork?.unplugged||s.fanWork?.removed||s.next==='black'&&s.red===a.point))return note(s,'Выбери отдельную точку подключённой модели.');
      if(isIdleCase(s.variant)){
        if(!idlePointExposed(s,a.point))return note(s,s.mode==='ohm'?'Ω: обесточь и отдели разъём, выбери выводы обмотки.':'V: выбери питание и массу подключённого драйвера.');
        if(s.next==='black'&&s.red===a.point)return note(s,'Выбери вторую точку. Первый щуп остаётся на месте.');
      }
      if(isVvtCase(s.variant)){
        const pin=a.point==='vvtCoil1'||a.point==='vvtCoil2';
        if(pin&&(!s.isolated||!s.vvtWork?.unplugged||s.mode!=='ohm'))return note(s,'Выводы обмотки доступны в Ω при отделённом клапане.');
        if(s.mode==='ohm'&&(!pin||!s.isolated||s.lights))return note(s,'Ω: выбери два вывода отделённой обмотки.');
        if(s.next==='black'&&s.red===a.point)return note(s,'Выбери вторую точку. Первый щуп остаётся на месте.');
      }
      if(isNtc(s.variant)){
        const pin=a.point==='ntcPin1'||a.point==='ntcPin2';
        if(pin&&!s.ntcUnplugged)return note(s,'Сначала разъедини X3.');
        if(s.mode==='ohm'&&(!pin||!s.isolated||s.lights||!s.ntcUnplugged))return note(s,'Ω: обесточь, разъедини X3 и выбери выводы NTC.');
        if(s.mode==='ohm'&&s.next==='black'&&s.red===a.point)return note(s,'Выбери второй вывод NTC. Первый щуп остаётся на месте.');
      }
      return s.next==='red'?{...s,red:a.point,...(isIdleCase(s.variant)?{black:null}:{}),next:'black',message:'Красный щуп: '+POINTS[a.point]+'. Теперь чёрный.'}:
        {...s,black:a.point,next:'red',message:'Чёрный щуп: '+POINTS[a.point]+'. Сними показание.'};
    }
    case 'clamp':{
      if(!s.tool||s.mode!=='clamp'||s.phase==='repair')return note(s,'Возьми прибор и выбери токовые клещи.');
      if(!clampWires(s.variant).includes(a.wire))return note(s,'Этот проводник не относится к текущей цепи.');
      return {...s,clampWire:a.wire,message:'Клещи: '+WIRES[a.wire]+(clampSetupFor(s).zeroed?'. Запиши показание.':'. Нуль не установлен: сними клещи и выполни ZERO.')};
    }
    case 'clampZero':{
      if(!s.tool||s.mode!=='clamp'||s.phase==='repair')return note(s,'Выбери токовые клещи DC.');
      if(s.clampWire)return note(s,'Сними клещи с проводника: ZERO выполняется с сомкнутыми пустыми губками.');
      return {...s,clampSetup:{...clampSetupFor(s),zeroed:true},message:'ZERO: нуль установлен вне проводника.'};
    }
    case 'clampReverse':{
      if(!s.tool||s.mode!=='clamp'||s.phase==='repair')return note(s,'Выбери токовые клещи DC.');
      const setup=clampSetupFor(s);return {...s,clampSetup:{...setup,direction:setup.direction===1?-1:1},message:'Клещи развёрнуты. Проверь знак тока относительно стрелки.'};
    }
    case 'clearJumper':if(!s.jumper)return s;if(jumperAttached(s)&&!s.isolated)return note(s,'Сначала отключи питание модели.');return {...s,jumper:s.tool||s.lampMode?undefined:{first:null,second:null},message:'Оба зажима перемычки сняты.'};
    case 'clearProbes':if(jumperInHand(s))return reduce(s,{type:'clearJumper'});return {...s,...(s.shortWork?{shortWork:{...s.shortWork,red:null,black:null,next:'red' as const}}:{}),red:null,black:null,clampWire:null,next:'red',message:'Щупы и клещи сняты.'};
    case 'measure':{
      const r=meterReading(s),component=relayComponentExposed(s,s.red)&&relayComponentExposed(s,s.black)&&s.mode==='ohm';
      if(!r&&isRelayCase(s.variant)&&s.mode==='ohm')return note(s,!s.isolated?'Ω только при отключённой модели.':s.red&&s.black&&relayResistance(s,s.red,s.black)==='OL'?'OL — разрыв модельного пути; числовое сопротивление не записано.':'Выбери две точки изолированного модельного пути.');
      if(!r&&isNtc(s.variant)&&s.mode==='ohm'){const issue=ntcResistanceProblem(s);if(issue)return note(s,issue);}
      if(!r||s.phase==='repair'&&!component)return note(s,s.mode==='clamp'&&!clampSetupFor(s).zeroed?'Сними клещи с проводника и выполни ZERO перед записью.':'Выбери режим и две точки напряжения либо один проводник для клещей.');
      if(isSpecialMeter(s.variant)||s.mode==='clamp'||s.mode==='ohm'||!!s.jumper?.second)return recordInstrument(s,r);
      if(s.mode!=='V'||!s.red||!s.black)return note(s,'Нужен режим V⎓ и две точки.');
      const entry:Measurement={red:s.red,black:s.black,value:r.value,lights:s.lights,afterRepair:s.repaired};
      // The numerical observation is valid in the journal, but the lamp/relay
      // checklist measures a loaded circuit, not an unloaded voltage coincidence.
      const unloadedLamp=!s.lights&&(!!lampFaultFor(s.variant)||isRelayCase(s.variant));
      const context=unloadedLamp&&!freePhysicalWorkflow(s)?' Замер сохранён в журнале, но для контрольной отметки '+(s.isolated?'подключи питание цепи, ':'')+'включи фары и повтори измерение.':'';
      return {...s,readings:[...s.readings.filter(r=>!(r.red===entry.red&&r.black===entry.black&&r.value===entry.value&&r.lights===entry.lights&&r.afterRepair===entry.afterRepair)),entry].slice(-80),message:'Записано: '+r.value.toFixed(2)+' В.'+context};
    }
    case 'diagnose':
      if(freePhysicalWorkflow(s))return note(s,'Выбери узел у машины и выполни работу. Отдельный диагноз не нужен.');
      if(s.phase!=='diagnose') return note(s,'Диагноз уже принят либо заказ не готов.');
      if(isBodyCase(a.fault)&&s.doorWork&&bodyProof(s.body||[],a.fault)&&!traceReady(s.doorWork,false))return note(s,traceInstruction(s.doorWork,false));
      if(!hasProof(s,a.fault)) return note(s,isBodyCase(s.variant)&&isBodyCase(a.fault)?bodyDiagnosisFeedback(s.body||[],a.fault):isChargeCase(s.variant)&&isChargeCase(a.fault)?chargeDiagnosisFeedback(s.charge||[],a.fault):isSleepCase(s.variant)&&isSleepCase(a.fault)?sleepFeedback(s.sleep||[],a.fault):failedEvidence(s,a.fault));
      if(a.fault!==s.variant) return note(s,'Данные не подтверждают эту гипотезу.');
      return {...s,phase:'repair',guess:a.fault,...(isContactFault(s.variant)?{contactWork:contactInitial()}:{}),message:s.shortWork?'Разрыв F1 подтверждён. Причина срабатывания ещё неизвестна: останови свет, сними щупы, отключи питание и проследи ответвления по листам.':isBodyCase(s.variant)?'Мастер согласовал ремонт. Останови привод, отключи питание цепи и устрани доказанную причину.':isChargeCase(s.variant)?'Мастер согласовал ремонт. Останови двигатель, отключи питание цепи, затем выполни согласованный ремонт.':'Мастер согласовал ремонт. Останови нагрузку, сними щупы и отключи питание. Устрани доказанную неисправность.'};
    case 'shortWork':{
      if(!s.shortWork||s.variant!=='fuse'||(!physicalFuseWorkflow(s)&&s.phase!=='diagnose'&&s.phase!=='repair'))return note(s,'Ответвления недоступны.');
      const safe=!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire;
      const free=physicalFuseWorkflow(s),working=free||s.phase==='repair'&&s.guess==='fuse'&&hasProof(s,'fuse');
       if(free&&(a.action.type==='probe'||a.action.type==='record')&&(!s.tool||s.mode!=='ohm'))return note(s,'Возьми мультиметр в сумке и выбери Ω.');
      const result=reduceShort(s.shortWork,a.action,safe,working,free);
      if(free&&result.state.fuse==='new')return {...s,shortWork:result.state,phase:'retest',repaired:shortResolved(result.state),message:result.message};
      return {...s,shortWork:result.state,...(free&&result.state.fuse==='removed'?{phase:'repair' as const,guess:null,repaired:false}:{}),message:result.message};
    }
    case 'batteryWork':{
      if(!physicalStarterBatteryWorkflow(s)||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с АКБ здесь недоступна.');
      const before=s.batteryWork??{...batteryInitial(),charged:s.repaired},r=batteryReduce(before,a.action,!!s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire);
      if(r.state===before)return note(s,r.message);
      return {...s,batteryWork:r.state,phase:r.state.detached?'repair':before.detached?'retest':s.phase,repaired:!r.state.detached&&r.state.charged,message:r.message};
    }
    case 'groundDetach':case 'contactDetach':{
      if(!physicalContactWorkflow(s)||!isContactFault(s.variant)||contactOpen(s.contactWork))return note(s,'Контакт уже открыт или недоступен.');
      if(!s.isolated||s.lights||s.red||s.black||s.clampWire)return note(s,physicalStarterContactWorkflow(s)?'Останови пуск, сними приборы и отключи питание.':'Выключи фары, сними приборы и отключи питание.');
      const prior=s.contactWork?contactResolved(s.contactWork,s.variant):s.repaired;
      return {...s,contactWork:contactInitial(prior),phase:'repair',guess:null,repaired:false,message:contactProfile(s.variant).opened};
    }
    case 'contactWork':{
      const free=physicalContactWorkflow(s);
      if(!s.contactWork||!isContactFault(s.variant)||(free?!contactOpen(s.contactWork):s.phase!=='repair'||s.guess!==s.variant||!hasProof(s,s.variant)))return note(s,free?'Сначала разъедини контакт.':'Сначала докажи причину и согласуй осмотр контакта.');
      if(!s.isolated||s.lights||s.red||s.black||s.clampWire||s.scopeWiring?.A||s.scopeWiring?.B||s.scopeWiring?.ref)return note(s,'Останови нагрузку, сними приборы и отключи питание цепи.');
      const result=contactReduce(s.contactWork,s.variant,a.action,free);if(free&&contactReady(result.state))return {...s,contactWork:result.state,phase:'retest',repaired:contactResolved(result.state,s.variant),message:result.message};return {...s,contactWork:result.state,message:result.message};
    }
    case 'guideWork':{
      if(s.variant!=='windowJam'||!physicalBodyWorkflow(s)||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с направляющей недоступна.');
      if(!s.isolated||s.lights||s.red||s.black||s.clampWire)return note(s,'Останови привод, сними щупы и отключи питание.');
      const work=s.doorWork||newDoorWork(),result=guideReduce(work.guide,a.action);
      if(!result.state)return note(s,result.message);
      return {...s,doorWork:{...work,guide:result.state},phase:result.state.open?'repair':'retest',guess:null,repaired:guideResolved(result.state),message:result.message};
    }
    case 'connector':{
      const free=physicalDoorHarnessWorkflow(s);
      if(s.variant!=='doorHarness'||!(free?['diagnose','repair','retest'].includes(s.phase):s.phase==='repair'&&s.guess===s.variant&&hasProof(s,s.variant)))return note(s,'Работа с X2 недоступна на этом этапе.');
      if(!(free&&['tool','returnTool','clearProbe'].includes(a.action.type))&&(!s.isolated||s.lights||s.red||s.black||s.clampWire||s.scopeWiring?.A||s.scopeWiring?.B||s.scopeWiring?.ref))return note(s,'Останови привод, сними приборы и отключи питание цепи.');
      const work=s.doorWork||newDoorWork(),result=connectorReduce(work.connector,a.action,s.doorPosition||'A',free);
      const state={...s,doorWork:{...work,connector:result.state},message:result.message};
      if(free&&connectorReady(result.state))return {...state,phase:'retest',repaired:connectorResolved(result.state)};
      return free&&connectorOpen(result.state)?{...state,phase:'repair',guess:null,repaired:false}:state;
    }
    case 'harness':{
      if(!physicalHarnessWorkflow(s)||!isHarnessFault(s.variant)||!['diagnose','repair','retest'].includes(s.phase))return note(s,'Работа с жгутом недоступна.');
      if(!['tool','returnTool'].includes(a.action.type)&&(!s.isolated||s.lights||s.red||s.black||s.clampWire||s.scopeWiring?.A||s.scopeWiring?.B||s.scopeWiring?.ref))return note(s,'Выключи фары, сними приборы и отключи питание цепи.');
      const result=harnessReduce(s.harness||newHarness(),s.variant,a.action,true,true);
      if(harnessReady(result.state))return {...s,harness:result.state,repaired:!!harnessResolved(result.state,s.variant),phase:'retest',message:result.message};
      const cut=result.state.phase==='removed';
      return {...s,harness:result.state,...(cut||s.phase==='retest'?{phase:'repair' as const,repaired:false}:{}),message:result.message};
    }
    case 'relayContinue':{
      if(!physicalRelayWorkflow(s)||s.phase!=='retest'||relayOpen(s.relayWork)||relayRetestStatus(s)!=='dark'||s.repaired)return note(s,'Продолжай поиск после проверки собранной цепи, если фары не загорелись.');
      return {...s,phase:'diagnose',relayWork:undefined,guess:null,message:'Фары не заработали. Продолжай диагностику; предыдущие измерения сохранены.'};
    }
    case 'relayWork':{
      if(s.jumper)return note(s,'Убери перемычку перед работой с узлом.');
      if(!physicalRelayWorkflow(s)||!isRelayCase(s.variant))return note(s,'Работа с этим узлом недоступна в данном заказе.');
      const bench=a.action.type==='bench',contactLeads=[s.red,s.black].every(p=>p===null||p==='relayPart30'||p==='relayPart87');
      if(!s.isolated||s.lights||s.clampWire||((s.red||s.black)&&!(bench&&contactLeads)))return note(s,'Выключи фары, сними приборы и отключи питание цепи.');
      if(!bench&&s.relayWork?.benchOn)return note(s,'Сними команду стенда перед сборкой.');
      const result=relayReduce(s.relayWork,a.action);
      if(result.state?.stage==='ready')return {...s,relayWork:result.state,repaired:!!relayResolved(result.state,s.variant),phase:'retest',message:result.message};
      return {...s,relayWork:result.state,...(result.state?{phase:'repair' as const,guess:null}:{}),message:result.message};
    }
    case 'repair':
      if(physicalTimingWorkflow(s))return note(s,'Работа выполняется у входного адаптера или профильного поста.');
      if(physicalSignalWorkflow(s))return note(s,'Работа выполняется у сигнального узла или профильного поста.');
      if(physicalMixtureWorkflow(s))return note(s,'Работа выполняется у впуска и цепи питания подачи.');
      if(physicalSleepWorkflow(s))return note(s,'Работа выполняется у блока предохранителей и модулей.');
      if(physicalSensorWorkflow(s))return note(s,'Работа выполняется у контактов датчиков.');
      if(physicalNtcWorkflow(s))return note(s,'Работа выполняется у датчика ECT.');
      if(physicalBodyWorkflow(s))return note(s,'Работа выполняется непосредственно у двери.');
      if(physicalGeneratorUpgradeWorkflow(s)||physicalChargeWorkflow(s))return note(s,'Работа выполняется у генератора.');
      if(physicalIgnitionUpgradeWorkflow(s))return note(s,'Работа выполняется у распределителя.');
      if(physicalRelayUpgradeWorkflow(s))return note(s,'Работа выполняется у релейного поджгута.');
      if(physicalGdiWorkflow(s))return note(s,isDpfCase(s.variant)?'Работа выполняется у адаптера G450.':'Работа выполняется у цепи насоса подачи.');
      if(physicalReadyWorkflow(s))return note(s,'Работа выполняется у учебного адаптера.');
      if(physicalDriveWorkflow(s))return note(s,'Работа выполняется у привода оси.');
      if(physicalFanWorkflow(s))return note(s,'Работа выполняется у блока реле.');
      if(physicalIdleWorkflow(s))return note(s,'Работа выполняется у дроссельного узла.');
      if(physicalVvtWorkflow(s))return note(s,'Работа выполняется у клапана VVT.');
      if(physicalCkpWorkflow(s))return note(s,isSmartChargeCase(s.variant)?'Работа выполняется у сухого адаптера Smart Charge.':isIdsiSignalCase(s.variant)?'Работа выполняется у сухого адаптера i-DSI.':isEgsSignalCase(s.variant)?'Работа выполняется у разъёма АКПП.':'Работа выполняется у ДПКВ.');
      if(physicalMappedWorkflow(s))return note(s,'Работа выполняется у F265.');
      if(physicalKeWorkflow(s))return note(s,'Работа выполняется у сухого стенда KE.');
      if(physicalInjectorWorkflow(s))return note(s,'Работа выполняется у узла впрыска.');
      if(physicalIgnitionWorkflow(s))return note(s,'Работа выполняется у узла зажигания.');
      if(physicalStarterBatteryWorkflow(s))return note(s,'Работа выполняется у АКБ и зарядного устройства.');
      if(physicalStarterContactWorkflow(s))return note(s,'Работа выполняется у силового соединения стартера.');
      if(physicalGroundWorkflow(s))return note(s,'Работа выполняется у контакта массы.');
      if(physicalFuseWorkflow(s))return note(s,'Работа выполняется у F1 и разъёмов ветвей.');
      if(physicalRelayWorkflow(s))return note(s,'Работа выполняется у реле K1 или разъёма S1.');
      if(physicalHarnessWorkflow(s)){if(isHarnessFault(s.variant)&&s.phase==='repair'&&harnessReady(s.harness)&&s.isolated&&!s.lights&&!s.red&&!s.black&&!s.clampWire)return {...s,phase:'retest',repaired:!!harnessResolved(s.harness,s.variant),message:'Жгут собран. Восстанови питание и проверь свет.'};return note(s,'Работа выполняется на жгуте. После сборки включи свет.');}
      if(s.phase!=='repair'||s.guess!==a.fault) return note(s,'Сначала докажи причину и согласуй ремонт.');
      if(s.lights||s.red||s.black||s.clampWire||s.scopeWiring?.A||s.scopeWiring?.B||s.scopeWiring?.ref) return note(s,isBodyCase(s.variant)?'Останови привод и сними щупы/клещи перед ремонтом.':isChargeCase(s.variant)?'Останови двигатель и сними щупы/клещи перед ремонтом.':isSleepCase(s.variant)?'Сними щупы и клещи перед ремонтом.':(isSensorCase(s.variant)||isNtc(s.variant))?'Останови датчики перед ремонтом.':(isMixtureCase(s.variant)||isSignalCase(s.variant)||isTiming(s.variant))?'Останови двигатель и сними сигнальные щупы перед ремонтом.':isStarterCase(s.variant)?'Останови пусковую нагрузку и сними щупы.':'Выключи фары и сними оба щупа перед ремонтом.');
      if(!s.isolated)return note(s,isBodyCase(s.variant)?'Отключи питание привода перед ремонтом.':isChargeCase(s.variant)?'Отключи питание системы зарядки перед ремонтом.':(isSensorCase(s.variant)||isNtc(s.variant))?'Отключи питание цепи.':(isSleepCase(s.variant)||isMixtureCase(s.variant)||isSignalCase(s.variant)||isTiming(s.variant))?'Отключи питание цепи.':isStarterCase(s.variant)?'Отключи питание цепи. Остановка нагрузки не обесточивает силовую цепь.':'Отключи питание цепи. Выключатель фар не обесточивает F1.');
      if(isContactFault(s.variant)&&s.contactWork&&!contactReady(s.contactWork))return note(s,'Закончи осмотр и согласованное восстановление контакта, затем внешний контроль.');
      if(s.variant==='doorHarness'&&s.doorWork&&!connectorReady(s.doorWork.connector))return note(s,connectorInstruction(s.doorWork.connector));
      if(s.shortWork&&!shortReady(s.shortWork))return note(s,shortInstruction(s.shortWork));
      if(isHarnessFault(s.variant)&&!harnessReady(s.harness))return note(s,'Закончи поиск секции и восстановление жгута: оба стыка, манжеты, контроль и разъёмы.');
      return {...s,repaired:true,phase:'retest',message:isTiming(s.variant)?'Повтори угловые записи и независимые отчёты в обоих режимах.':isNtc(s.variant)?'Повтори независимую температуру, сканер, напряжения и сопротивление NTC в двух точках.':isSensorCase(s.variant)?'Повтори все группы наблюдений в обеих позициях.':isBodyCase(s.variant)?'Повтори независимую проверку и электрические наблюдения в обеих позициях.':isChargeCase(s.variant)?'Причина устранена. Повтори покой, холостой ход, нагрузку, выход и пульсации.':isSleepCase(s.variant)?'Причина устранена. Подключи источник, дождись нового засыпания, повтори ток и падения.':isSignalCase(s.variant)?'Причина устранена. Повтори три сравнительные записи.':isMixtureCase(s.variant)?'Причина устранена. Повтори герметичность, данные обоих режимов и независимую подачу.':isStarterCase(s.variant)?'Причина устранена. Подключи питание, включи пусковую нагрузку и измерь напряжение на стартере.':'Цепь восстановлена. Подключи питание цепи, включи свет, измерь напряжение непосредственно на фаре, сравни с исправной.'};
    case 'finish':
      if(s.jumper)return note(s,'Перед выдачей убери перемычку и проверь штатную работу.');
      if(!freePhysicalWorkflow(s)&&s.phase!=='retest')return note(s,'Заверши прежний маршрут этой сохранённой заявки.');
      if(physicalRelayWorkflow(s)&&relayOpen(s.relayWork))return note(s,'Сначала собери разъединённый узел.');
      if(physicalStarterWorkflow(s)){
        if(!hasRetest(s))return note(s,physicalStarterBatteryWorkflow(s)?'Пусковая цепь не восстановлена или не проверена под нагрузкой. Проверь заряд АКБ.':'Пусковая цепь не восстановлена или не проверена под нагрузкой. Проверь силовое соединение стартера.');
      }else if(physicalTimingWorkflow(s)){
        if(!hasRetest(s))return note(s,'Архив не прошёл функциональный контроль цели, события искры, температуры и фазовой опоры. Можно начать заявку заново.');
      }else if(physicalSignalWorkflow(s)){
        if(s.signalWork?.removed||s.isolated||!s.lights)return note(s,'Собери сигнальный узел и запусти двигатель.');
        if(s.scopeWiring?.A||s.scopeWiring?.B||s.scopeWiring?.ref||s.red||s.black||s.clampWire)return note(s,'Сними щупы перед выдачей автомобиля.');
        if(!hasRetest(s))return note(s,'Двигатель не работает в штатном режиме. Продолжай поиск.');
      }else if(physicalMixtureWorkflow(s)){
        if(!hasRetest(s))return note(s,'Двигатель не прошёл функциональный контроль: проверь герметичность и подачу в рабочих режимах. Можно начать заявку заново.');
      }else if(physicalSleepWorkflow(s)){
        if(s.red||s.black||s.clampWire)return note(s,'Сними щупы и клещи перед выдачей.');
        if(!hasRetest(s))return note(s,s.sleepWork?.fusesOut.length?'Установи все предохранители, проверь штатную работу и дождись сна.':s.isolated?'Подключи питание и дождись сна.':(s.sleepMinutes||0)<20?'Подожди 20 минут после пробуждения.':'Сеть не перешла в нормальный сон или ток остаётся высоким. Продолжай поиск.');
      }else if(physicalSensorWorkflow(s)){
        if(s.sensorWork?.disconnected||s.isolated||!s.lights)return note(s,'Собери контакты и включи питание датчиков.');
        if(s.red||s.black||s.clampWire)return note(s,'Сними щупы перед выдачей.');
        if(!hasRetest(s))return note(s,'Входы датчиков не работают в штатном диапазоне. Продолжай поиск.');
      }else if(physicalNtcWorkflow(s)){
        if(s.ntcWork?.removed||s.ntcUnplugged||s.isolated||!s.lights)return note(s,'Собери ECT, соедини X3 и включи цепь.');
        if(s.red||s.black||s.clampWire)return note(s,'Сними щупы перед выдачей.');
        if(!hasRetest(s))return note(s,'Показание ECT не соответствует температуре. Продолжай поиск.');
      }else if(physicalBodyWorkflow(s)){
        if(!hasRetest(s))return note(s,physicalDoorHarnessWorkflow(s)?'Проверь привод при открытой двери B под питанием. Если движения нет, продолжай поиск.':'Стекло не движется или привод остановлен. Проверь направляющую под отключённым питанием.');
      }else if(physicalChargeWorkflow(s)){
        if(!hasRetest(s))return note(s,'Зарядка не восстановлена или не проверена под нагрузкой. Проверь работу генератора.');
      }else if(physicalGeneratorUpgradeWorkflow(s)){
        const r=generatorUpgradeResult(s),over=s.generatorUpgradeWork?generatorUpgradeOverage(s.generatorUpgradeWork):0;
        if(over&&s.chargeMode==='load'&&r.net>0&&!r.lamp)return note(s,'Зарядка под нагрузкой работает, но смета превышена на +'+over+' ₽. Выбери более дешёвый совместимый компонент и пересобери комплект.');
        if(!hasRetest(s))return note(s,'Машина не готова: проверь согласованность комплекта, смету и положительный баланс АКБ под нагрузкой.');
      }else if(physicalIgnitionUpgradeWorkflow(s)){
        if(!hasRetest(s))return note(s,'Комплект не прошёл функциональный контроль или не укладывается в смету. Проверь совместимость и запуск.');
      }else if(physicalRelayUpgradeWorkflow(s)){
        if(!hasRetest(s))return note(s,'Проверь исходный контакт, совместимость и смету комплекта, включение и выключение штатной команды. Машина не готова к выдаче.');
      }else if(physicalGdiWorkflow(s)){
        if(!gdiReady(s))return note(s,'Тяга под нагрузкой не восстановлена. Собери узел, сними щупы и продолжай поиск.');
      }else if(physicalReadyWorkflow(s)){
        if(!s.readyWork||!readyResult(s.readyWork,!!s.isolated).ready||s.red||s.black||s.clampWire)return note(s,'READY в архиве не подтверждён. Собери адаптер, сними щупы и проверь запрос POWER.');
      }else if(physicalDriveWorkflow(s)){
        if(!driveReady(s))return note(s,driveProfile(s.variant).failure+'. Собери узел, сними щупы и продолжай поиск.');
      }else if(physicalFanWorkflow(s)){
        if(!fanReady(s))return note(s,'Охлаждение не восстановлено. Собери узел, сними щупы и продолжай поиск.');
      }else if(physicalIdleWorkflow(s)){
        if(!idleReady(s))return note(s,idleProfile(s.variant).failure);
      }else if(physicalVvtWorkflow(s)){
        if(!vvtReady(s))return note(s,'Фазы и тяга не восстановлены. Собери узел, сними щупы и проверь рабочую точку.');
      }else if(physicalCkpWorkflow(s)){
        if(s.ckpWork?.A||s.ckpWork?.B||s.ckpWork?.removed)return note(s,'Сними адаптеры и собери узел.');
        if(!ckpReady(s))return note(s,isSmartChargeCase(s.variant)?'Зарядка осталась в резервном режиме. Продолжай поиск.':isIdsiSignalCase(s.variant)?'Второй отклик в архиве не подтверждён. Продолжай поиск.':isEgsSignalCase(s.variant)?'Переключение коробки в модели ограничено. Продолжай поиск.':isNissanCkp(s.variant)?'Диагностический монитор не прошёл проверку. Продолжай поиск.':'Двигатель не запускается. Продолжай поиск.');
      }else if(physicalMappedWorkflow(s)){
        if(s.mappedWork?.meterPoint||s.mappedWork?.scannerConnected||s.mappedWork?.removed)return note(s,'Сними приборы и собери контур.');
        if(!mappedReady(s))return note(s,'Температурный режим под нагрузкой не восстановлен. Продолжай поиск.');
      }else if(physicalKeWorkflow(s)){
        if(s.keWork?.connected||s.keWork?.removed)return note(s,'Сними манометр и собери сухой стенд.');
        if(!keReady(s))return note(s,'Горячий повторный пуск не подтверждён работой двигателя. Продолжай поиск.');
      }else if(physicalInjectorWorkflow(s)){
        if(s.injectorWork?.connected||s.injectorWork&&injectorOpen(s.injectorWork))return note(s,'Отсоедини тестер и восстанови разъём.');
        if(injectorResult(s)!=='running'||!s.repaired)return note(s,isCentralInjector(s.variant)?'Двигатель не запускается. Продолжай поиск.':'Двигатель всё ещё работает с пропусками или остановлен. Продолжай поиск.');
      }else if(physicalIgnitionWorkflow(s)){
        if(ignitionResult(s)!=='running'||!s.repaired)return note(s,'Двигатель не работает ровно или не запустился. Проверь узел; при необходимости начни заявку заново.');
      }else if(freePhysicalWorkflow(s)){
        if(s.isolated||!s.lights)return note(s,'Восстанови питание и включи фары, чтобы проверить работу.');
        if(physicalGroundWorkflow(s)&&(!s.repaired||lampVoltage(s)<12.3))return note(s,'Правая фара всё ещё тусклее левой. Продолжай поиск.');
        if(physicalFuseWorkflow(s)&&(!s.shortWork||!shortReady(s.shortWork,true)||!s.repaired))return note(s,'F1 не выдержал проверку: свет всё ещё не работает. Продолжай поиск.');
        if(physicalRelayWorkflow(s)&&(!s.repaired||lampVoltage(s)<12.3||s.relayWork&&!relayResolved(s.relayWork,s.variant)))return note(s,'Обе фары всё ещё не горят. Продолжай поиск неисправности.');
        if(!s.repaired||lampVoltage(s)<12.3||isHarnessFault(s.variant)&&s.harness&&!harnessResolved(s.harness,s.variant))return note(s,lampVoltage(s)<.1?'Правая фара всё ещё не горит. Продолжай поиск.':'Правая фара всё ещё тусклее левой. Продолжай поиск.');
      }else if(!hasRetest(s)||retestCondition(s))return note(s,failedRetest(s));
      return {...s,phase:'done',completed:s.practice?s.completed:[...new Set([...completedSeeds(s),s.seed])],history:[...(s.history||[]),{seed:s.seed,caseId:requireOrder(s.seed).legacyCaseId,fault:s.variant,orderUid:requireOrder(s.seed).uid,hints:s.hints,measurements:s.readings.slice(),...(s.instrumentReadings?.length?{instrumentReadings:s.instrumentReadings.slice()}:{}),...(s.mixture?.length?{mixture:s.mixture.slice()}:{}),...(s.signal?.length?{signal:s.signal.slice()}:{}),...(s.sleep?.length?{sleep:s.sleep.slice()}:{}),...(s.charge?.length?{charge:s.charge.slice()}:{}),...(s.body?.length?{body:s.body.slice()}:{}),...(s.sensor?.length?{sensor:s.sensor.slice()}:{}),...(s.harness&&harnessReady(s.harness)?{harness:s.harness}:{}),...(s.doorWork?{doorWork:s.doorWork}:{}),...(s.shortWork&&shortReady(s.shortWork,physicalFuseWorkflow(s))?{shortWork:s.shortWork}:{}),...(s.ntc?.length?{ntc:s.ntc.slice()}:{} ),...(s.timingRecords?.length?{timingRecords:s.timingRecords.slice()}:{}),...(s.trim?{trimRecords:s.trim.records.slice()}:{} ),...(s.ignitionWork?{ignitionWork:s.ignitionWork}:{}),...(s.injectorWork?{injectorWork:s.injectorWork}:{}),...(s.keWork?{keWork:s.keWork}:{}),...(s.ckpWork?{ckpWork:s.ckpWork}:{}),...(s.gdiWork?{gdiWork:s.gdiWork}:{}),...(s.readyWork?{readyWork:s.readyWork}:{}),...(s.driveWork?{driveWork:s.driveWork}:{}),...(s.fanWork?{fanWork:s.fanWork}:{}),...(s.idleWork?{idleWork:s.idleWork}:{}),...(s.vvtWork?{vvtWork:s.vvtWork}:{}),...(s.mappedWork?{mappedWork:s.mappedWork}:{}),...(s.relayUpgradeWork?{relayUpgradeWork:s.relayUpgradeWork}:{}),...(s.ignitionUpgradeWork?{ignitionUpgradeWork:s.ignitionUpgradeWork}:{}),...(s.generatorUpgradeWork?{generatorUpgradeWork:s.generatorUpgradeWork}:{})}].slice(-128),...((isChargeCase(s.variant)||isGeneratorUpgradeCase(s.variant))?{chargeMode:'off' as const}:{}),lights:false,...(s.gdiWork?{gdiWork:{...s.gdiWork,mode:'off' as const,gaugeVisible:false}}:{}),...(s.driveWork?{driveWork:{...s.driveWork,mode:'off' as const}}:{}),...(s.fanWork?{fanWork:{...s.fanWork,mode:'off' as const}}:{}),...(s.idleWork?{idleWork:{...s.idleWork,mode:'off' as const}}:{}),...(s.vvtWork?{vvtWork:{...s.vvtWork,mode:'off' as const}}:{}),...(s.ckpWork?{ckpWork:{...s.ckpWork,held:false,A:null,B:null}}:{}),...(s.mappedWork?{mappedWork:{...s.mappedWork,engine:false,scannerHeld:false,scannerConnected:false,meterHeld:false,meterPoint:null}}:{}),...(s.keWork?{keWork:{...s.keWork,engine:'stopped' as const,held:false,connected:false}}:{}),tool:false,lampMode:undefined,mode:'off',red:null,black:null,clampWire:null,scopeWiring:undefined,...(s.scanner?{scanner:freshScanner()}:{} ),next:'red',xp:s.xp+(s.practice?0:100),cash:s.cash+(s.practice?0:1500),message:s.practice?'Тренировочный заказ закрыт. Основной прогресс не изменился.':physicalTimingWorkflow(s)?'Заказ закрыт: угловой режим и входы восстановлены. +100 XP · 1500 ₽ (игровые).':physicalSignalWorkflow(s)?'Заказ закрыт: сигналы и работа двигателя восстановлены. +100 XP · 1500 ₽ (игровые).':physicalMixtureWorkflow(s)?'Заказ закрыт: герметичность и подача восстановлены. +100 XP · 1500 ₽ (игровые).':physicalSleepWorkflow(s)?'Заказ закрыт: ток покоя нормальный, все ветви работают. +100 XP · 1500 ₽ (игровые).':physicalSensorWorkflow(s)?'Заказ закрыт: сигналы обоих датчиков восстановлены. +100 XP · 1500 ₽ (игровые).':physicalNtcWorkflow(s)?'Заказ закрыт: ECT показывает температуру правильно. +100 XP · 1500 ₽ (игровые).':physicalCkpWorkflow(s)?(isSmartChargeCase(s.variant)?'Заказ закрыт: управление зарядкой восстановлено. +100 XP · 1500 ₽ (игровые).':isIdsiSignalCase(s.variant)?'Заказ закрыт: оба события i-DSI подтверждены в архиве. +100 XP · 1500 ₽ (игровые).':isEgsSignalCase(s.variant)?'Заказ закрыт: сигналы EGS и виртуальное переключение восстановлены. +100 XP · 1500 ₽ (игровые).':isNissanCkp(s.variant)?'Заказ закрыт: диагностический монитор восстановлен. +100 XP · 1500 ₽ (игровые).':'Заказ закрыт: двигатель запускается. +100 XP · 1500 ₽ (игровые).'):physicalMappedWorkflow(s)?'Заказ закрыт: температурный режим восстановлен. +100 XP · 1500 ₽ (игровые).':physicalBodyWorkflow(s)?'Заказ закрыт: стеклоподъёмник работает. +100 XP · 1500 ₽ (игровые).':physicalStarterWorkflow(s)?'Заказ закрыт: пусковая цепь работает. +100 XP · 1500 ₽ (игровые).':(physicalGeneratorUpgradeWorkflow(s)||physicalChargeWorkflow(s))?'Заказ закрыт: зарядка под нагрузкой восстановлена. +100 XP · 1500 ₽ (игровые).':(physicalIgnitionWorkflow(s)||physicalInjectorWorkflow(s)||physicalKeWorkflow(s)||physicalIgnitionUpgradeWorkflow(s))?'Заказ закрыт: двигатель работает. +100 XP · 1500 ₽ (игровые).':freePhysicalWorkflow(s)?'Заказ закрыт: фары работают. +100 XP · 1500 ₽ (игровые).':'Заказ закрыт: причина доказана, цепь восстановлена, повторная проверка выполнена. +100 XP · 1500 ₽ (игровые).'};
    case 'hint': {
      const module=recommendMentorModule(s.seed);
      if(!module)return note(s,'Мастер: Материал пока не загружен. Самостоятельную работу можно продолжить.');
      if(!(s.readCourseModules||[]).includes(module.id))return note(s,mentorRecommendation(module));
      if(physicalTimingWorkflow(s))return {...s,hints:s.hints+1,message:'Мастер: Сравни цель ЭБУ с событием искры и независимой ВМТ. Температуру и фазовую опору оцени по отдельности; угол не калибруй.'};
      if(physicalSignalWorkflow(s))return {...s,hints:s.hints+1,message:'Мастер: Сравни сигнал до и после соединения и вклад цилиндров. Механическое отклонение проверяет независимый профильный пост. Записи по желанию.'};
      if(physicalMixtureWorkflow(s))return {...s,hints:s.hints+1,message:'Мастер: Сравни коррекции на ХХ и под нагрузкой, отдельно герметичность и питание нагрузки подачи. Записи по желанию.'};
      if(physicalSleepWorkflow(s))return {...s,hints:s.hints+1,message:'Мастер: Сравни ток до и после ожидания, статус сна и падение на каждом предохранителе. Не оставляй отключённую ветвь вместо ремонта.'};
      if(physicalSensorWorkflow(s))return {...s,hints:s.hints+1,message:'Мастер: Сравни общую опору и сигналы A/B до и после соединений. При отключённом питании можно разъединить выбранный контакт.'};
      if(physicalNtcWorkflow(s))return {...s,hints:s.hints+1,message:'Мастер: Сравни независимую температуру и ECT, падение на линии сигнальной массы и сопротивление отключённого датчика. Записи по желанию.'};
      if(physicalBodyWorkflow(s)&&s.variant==='windowJam')return {...s,hints:s.hints+1,message:'Мастер: Сравни напряжение, ток и движение стекла. При остановленном приводе и отключённом питании осмотри направляющие.'};
      if(physicalDoorHarnessWorkflow(s))return {...s,hints:s.hints+1,message:'Мастер: '+(s.phase==='repair'&&s.doorWork?connectorInstruction(s.doorWork.connector,true):'Сравни работу привода при разном положении двери. Для работы с разъёмом отключи питание; записи по желанию.')};
      if(physicalChargeWorkflow(s)){
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const advice=cursor?hintMethod(s.variant,cursor):undefined;return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+(advice||'Сравни DC и пульсации в разных режимах, затем проверь работу под нагрузкой.')};
      }
      if(physicalGeneratorUpgradeWorkflow(s)){
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const advice=cursor?hintMethod(s.variant,cursor):undefined;return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+(advice||'Сравни токи, сверь согласованный привод и электрические интерфейсы, затем проверь нагрузку.')};
      }
      if(physicalIgnitionUpgradeWorkflow(s)){
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const advice=cursor?hintMethod(s.variant,cursor):undefined;return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+(advice||'Сверь посадку и согласованный комплект, восстанови соединения и проверь запуск.')};
      }
      if(physicalRelayUpgradeWorkflow(s)){
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const advice=cursor?hintMethod(s.variant,cursor):undefined;return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+(advice||'Проверь исходную массу, подбери совместимый защищённый комплект и проверь штатную команду.')};
      }
      if(physicalGdiWorkflow(s))return {...s,hints:s.hints+1,message:isDpfCase(s.variant)?'Мастер: Сопоставь независимый перепад и показание G450 при одинаковом потоке.':'Мастер: Сравни две ступени подачи в одном режиме. Низкий результат второй не доказывает её неисправность.'};
      if(physicalReadyWorkflow(s))return {...s,hints:s.hints+1,message:'Мастер: Лампа и вход блока — разные каналы. Сравни оба на сухом адаптере.'};
      if(physicalDriveWorkflow(s))return {...s,hints:s.hints+1,message:'Мастер: Запрос, движение муфты и подтверждение положения — разные вещи.'};
      if(physicalFanWorkflow(s))return {...s,hints:s.hints+1,message:'Мастер: Запрос скорости не равен потоку воздуха. Сравни две ветви под нагрузкой.'};
      if(physicalIdleWorkflow(s))return {...s,hints:s.hints+1,message:'Мастер: Движение штока и целостность обмоток — разные вещи. Сравни работу с педалью и без неё.'};
      if(physicalVvtWorkflow(s))return {...s,hints:s.hints+1,message:'Мастер: Сравни команду и фактическое переключение фаз. Напряжение в цепи ещё не доказывает ток через обмотку.'};
      if(physicalCkpWorkflow(s))return {...s,hints:s.hints+1,message:isSmartChargeCase(s.variant)?'Мастер: Сравни GENCOM на выходе PCM и входе регулятора. GENMON — отдельная обратная связь.':isIdsiSignalCase(s.variant)?'Мастер: Сравни команду и отклик второго канала. Первый импульс не доказывает второй.':isEgsSignalCase(s.variant)?'Мастер: Сопоставь один и тот же канал у источника и на входе блока.':isNissanCkp(s.variant)?'Мастер: Посмотри схему. Сравни опору, по которой ЭБУ управляет мотором, и отдельный сигнал диагностического монитора. Горящая лампа не обязательно означает потерю синхронизации.':'Мастер: Сравни сигнал датчика и входа ЭБУ при одинаковой прокрутке. Наличие сигнала у датчика не означает, что он дошёл до контроллера.'};
      if(physicalMappedWorkflow(s)){
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const advice=cursor?hintMethod(s.variant,cursor):undefined;
        return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+(advice||'Сравни целевую температуру, команду и фактический ток, затем повтори нагрузку.')};
      }
      if(physicalKeWorkflow(s)){
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const advice=cursor?hintMethod(s.variant,cursor):undefined;
        return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+(advice||'Сравни работу и удержание давления, затем повтори горячий пуск.')};
      }
      if(physicalInjectorWorkflow(s)){
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const advice=cursor?hintMethod(s.variant,cursor):undefined;
        return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+(advice||'Проверь отклик форсунки или форсунок, восстанови соединения и проверь двигатель.')};
      }
      if(physicalIgnitionWorkflow(s)){
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const advice=s.phase==='repair'?'На обесточенном узле сними выбранную деталь, используй подходящую отдельную проверку и подбери замену.':cursor?.level===3?(s.phase==='retest'?'Если после сборки мотор не запустился или работает неровно, проверь другой элемент.':isElectronicIgnition(s.variant)?'Сравни каналы снятого модуля и целостность провода, не подменяй измерение угадыванием.':'Сравни отдельно первичную цепь, прерыватель, конденсатор и распределение искры; одно отсутствие пуска не доказывает причину.'):cursor?hintMethod(s.variant,cursor):undefined;
        return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+(advice||'Проверь штатную работу собранного распределителя.')};
      }
      if(physicalStarterWorkflow(s)){
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const advice=cursor?hintMethod(s.variant,cursor):undefined;return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+(advice||(physicalStarterBatteryWorkflow(s)?'Сравни состояние АКБ в покое и под нагрузкой.':'Сравни пуск под нагрузкой и состояние силового соединения.'))};
      }
      if(physicalGroundWorkflow(s)){
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const advice=s.phase==='repair'?'Сними питание и осмотри обе контактные поверхности. Одна посадка обратно не обязательно убирает окисление.':cursor?.level===3?(s.phase==='retest'?'Сравни свет; если он не восстановился, начни заявку заново.':'Измерь падение на питании и массе при включённых фарах, затем осмотри выбранный контакт.'):cursor?hintMethod(s.variant,cursor):undefined;
        return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+(advice||'Сравни свет в том же режиме.')};
      }
      if(physicalFuseWorkflow(s)){
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const level=s.phase==='repair'?3:cursor?.level??3;
        const advice=s.phase==='retest'?['Проверь свет в том же режиме.','Включи фары после сборки.','Если F1 сработал снова, начни заявку заново.'][level-1]:['Не путай сработавшую защиту с причиной.','По схеме раздели ветви и сравни сопротивление относительно массы.','Сними щупы, отключи питание, разъедини фишки ветви и работай только на изолированном участке.'][level-1];
        return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+advice};
      }
      if(physicalRelayWorkflow(s)){
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const level=s.phase==='repair'?3:cursor?.level??3;
        const advice=s.phase==='retest'?['Сравни работу обеих фар в том же режиме.','Включи фары и проверь свет после сборки.','Если свет не появился, вернись к узлам K1 и S1 или начни заявку заново.'][level-1]:['Раздели командную и силовую ветви по схеме.','Сравни K1/30 с K1/87, затем измерь 86 относительно 85 при включённой команде.','Перед заменой реле или работой с разъёмом S1 сними щупы и отключи питание.'][level-1];
        return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+advice};
      }
      if(physicalHarnessWorkflow(s)){
        // The free physical repair has optional observations, not the old
        // mandatory evidence checklist. Consultation still has three levels.
        const cursor=s.phase==='diagnose'||s.phase==='retest'?nextHintCursor(s.mentorHint,s.phase):s.mentorHint;
        const level=s.phase==='repair'?3:cursor?.level??3;
        const advice=s.phase==='retest'?
          (['Сравни работу обеих фар в том же режиме.','Подключи питание, включи фары и оцени их свет.','Если причина осталась, не выдавай машину: вернись к жгуту, можно начать заявку заново.'][level-1]):
          (['Не меняй детали наугад. Осмотри жгут и сравни питание и массу.','Проверь цепь мультиметром или трассировщиком, найди подозрительный участок.','Отключи питание, разъедини фишки (разъёмы), сними приборы и работай на выбранном участке.'][level-1]);
        return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+advice};
      }
      if(usesHintLadder(s.variant)&&(s.phase==='diagnose'||s.phase==='retest')){
        const after=s.phase==='retest',cursor=nextHintCursor(s.mentorHint,s.phase);
        // A completed retest should be clear immediately, without forcing more clicks.
        const advice=after&&hasRetest(s)?mentorEvidence(s,true,true):hintMethod(s.variant,cursor)||mentorEvidence(s,after,false);
        return {...s,mentorHint:cursor,hints:s.hints+1,message:'Мастер: '+advice};
      }
      const advice=s.phase==='diagnose'?mentorEvidence(s,false,false):s.phase==='repair'?(s.shortWork?shortInstruction(s.shortWork):s.variant==='doorHarness'&&s.doorWork?connectorInstruction(s.doorWork.connector):isHarnessFault(s.variant)?'После отключения и разъединения обоих концов сравни тон по трассе. Сними передатчик, проверь два вывода секции и подтверди её до резки. Затем подготовь оба стыка, манжеты, обжим, усадку и контроль.':'Останови активную нагрузку, сними все подключения приборов и отключи питание. Устрани только согласованную причину.'):mentorEvidence(s,true,hasRetest(s));
      return {...s,hints:s.hints+1,message:'Мастер: '+advice};
    }
    default: return s;
  }
}
export function loadSave(raw:string|null):GameState|null {
  if(!raw)return null;
  try {
    const d=JSON.parse(raw) as Partial<GameState>;
    if(d.sandbox!==undefined){const migrated=migrateSandbox(d.sandbox);if(!migrated)return null;d.sandbox=migrated;}
    const isPoint=(x:unknown):x is Point=>typeof x==='string'&&Object.hasOwn(POINTS,x);
    const sleepRecordValid=(x:SleepRecord)=>!!x&&['clamp','status','fuse'].includes(x.kind)&&Number.isFinite(x.value)&&Number.isFinite(x.minutes)&&typeof x.afterRepair==='boolean'&&(x.fusesOut===undefined||Array.isArray(x.fusesOut)&&x.fusesOut.length<=3&&x.fusesOut.every(b=>SLEEP_BRANCHES.includes(b)))&&(x.kind!=='fuse'||!!x.branch&&SLEEP_BRANCHES.includes(x.branch));
    if(d.version!==1||d.debugActivity!==undefined||!matchesCurrentOrder(d.seed,d.variant,d.orderUid)||
      (d.completed!==undefined&&(!Array.isArray(d.completed)||d.completed.length>FAULTS.length||d.completed.some(i=>!Number.isInteger(i)||i<0||i>=FAULTS.length)))||
      (d.saveRevision!==undefined&&(!Number.isSafeInteger(d.saveRevision)||d.saveRevision<0))||(d.recoveredIntro!==undefined&&typeof d.recoveredIntro!=='boolean')||
      !['intro','diagnose','repair','retest','done'].includes(d.phase||'')||
      typeof d.repaired!=='boolean'||(d.isolated!==undefined&&typeof d.isolated!=='boolean')||typeof d.lights!=='boolean'||typeof d.tool!=='boolean'||
      !['V','AC','mV','clamp','ohm','off'].includes(d.mode||'')||!['red','black'].includes(d.next||'')||
      (d.red!==null&&!isPoint(d.red))||(d.black!==null&&!isPoint(d.black))||([d.red,d.black].some(isRelayComponentPoint)&&(!d.tool||d.mode!=='ohm'||[d.red,d.black].some(p=>p!==null&&!relayComponentExposed(d as GameState,p))))||
      (d.clampWire!==undefined&&d.clampWire!==null&&!Object.hasOwn(WIRES,d.clampWire))||(d.clampSetup!==undefined&&!validClampSetup(d.clampSetup))||(d.instrumentReadings!==undefined&&(!Array.isArray(d.instrumentReadings)||d.instrumentReadings.length>160||!d.instrumentReadings.every(x=>validInstrumentRecord(x)&&(x.mode==='clamp'||isPoint(x.red)&&isPoint(x.black)))))||
      (d.guess!==null&&!FAULTS.includes(d.guess as Fault))||
      !Array.isArray(d.readings)||d.readings.length>80||!d.readings.every(m=>m&&isPoint(m.red)&&isPoint(m.black)&&Number.isFinite(m.value)&&typeof m.lights==='boolean'&&typeof m.afterRepair==='boolean')||
      (d.doorWork!==undefined&&(!isBodyCase(d.variant as Fault)||!validDoorWork(d.doorWork,d.variant as import('./bodyModel').BodyFault,physicalBodyWorkflow(d as GameState))||(d.doorWork.guide!==undefined&&(d.doorWork.guide.open?(d.phase!=='repair'||!d.isolated||d.lights):!['retest','done'].includes(d.phase||'')||d.repaired!==guideResolved(d.doorWork.guide)||d.phase==='done'&&!d.repaired))||(connectorOpen(d.doorWork.connector)&&(!d.isolated||d.lights||d.phase!=='repair'))||(d.variant==='doorHarness'&&(d.phase==='retest'||d.phase==='done')&&!connectorReady(d.doorWork.connector))||((d.phase==='intro'||d.phase==='diagnose')&&d.doorWork.connector.stage!=='closed')||(!physicalBodyWorkflow(d as GameState)&&(((d.phase==='repair'||d.phase==='retest'||d.phase==='done')&&!traceReady(d.doorWork,false))||(d.phase==='done'&&!traceReady(d.doorWork,true))))))||
      (isGeneratorUpgradeCase(d.variant!)?(!validGeneratorUpgrade(d.generatorUpgradeWork)||d.generatorUpgradeWork.open!==(d.phase==='repair')||d.generatorUpgradeWork.open&&(!d.isolated||d.lights)||d.phase==='retest'&&d.repaired!==generatorUpgradeReady(d.generatorUpgradeWork)||d.phase==='done'&&(!d.repaired||!generatorUpgradeReady(d.generatorUpgradeWork))):d.generatorUpgradeWork!==undefined)||
      (isIgnitionUpgradeCase(d.variant!)?(!validIgnitionUpgrade(d.ignitionUpgradeWork)||d.ignitionUpgradeWork.open!==(d.phase==='repair')||d.ignitionUpgradeWork.open&&(!d.isolated||d.lights)||d.phase==='retest'&&d.repaired!==ignitionUpgradeReady(d.ignitionUpgradeWork)||d.phase==='done'&&(!d.repaired||!ignitionUpgradeReady(d.ignitionUpgradeWork))):d.ignitionUpgradeWork!==undefined)||
      (isRelayUpgradeCase(d.variant!)?(!validRelayUpgrade(d.relayUpgradeWork)||d.relayUpgradeWork.open!==(d.phase==='repair')||d.relayUpgradeWork.open&&(!d.isolated||d.lights)||d.phase==='retest'&&d.repaired!==relayUpgradeReady(d.relayUpgradeWork)||d.phase==='done'&&(!d.repaired||!relayUpgradeReady(d.relayUpgradeWork)||!d.relayUpgradeWork.offChecked)):d.relayUpgradeWork!==undefined)||
      (isGdiCase(d.variant)?(!validGdiWork(d.gdiWork,d.variant)||!!d.gdiWork.removed!==(d.phase==='repair')||d.gdiWork.unplugged&&!d.isolated||d.lights!==(d.gdiWork.mode!=='off')||d.repaired!==gdiResolved(d.gdiWork)||d.phase==='done'&&!d.repaired):d.gdiWork!==undefined)||
      (isReadyCase(d.variant)?(!validReadyWork(d.readyWork)||!!d.readyWork.removed!==(d.phase==='repair')||d.readyWork.unplugged&&!d.isolated||d.lights!==(d.readyWork.mode!=='off')||d.repaired!==readyResolved(d.readyWork)||d.phase==='done'&&!d.repaired):d.readyWork!==undefined)||
      (isDriveCase(d.variant)?(!validDriveWork(d.driveWork,d.variant)||!!d.driveWork.removed!==(d.phase==='repair')||d.driveWork.unplugged&&!d.isolated||d.lights!==(d.driveWork.mode!=='off')||d.repaired!==driveResolved(d.driveWork)||d.phase==='done'&&!d.repaired):d.driveWork!==undefined)||
      (isFanCase(d.variant)?(!validFanWork(d.fanWork)||!!d.fanWork.removed!==(d.phase==='repair')||d.fanWork.unplugged&&!d.isolated||d.lights!==(d.fanWork.mode!=='off')||d.repaired!==fanResolved(d.fanWork)||d.phase==='done'&&!d.repaired):d.fanWork!==undefined)||
      (isIdleCase(d.variant)?(!validIdleWork(d.idleWork,d.variant)||!!d.idleWork.removed!==(d.phase==='repair')||d.idleWork.unplugged&&!d.isolated||d.lights!==(d.idleWork.mode!=='off')||d.repaired!==idleResolved(d.idleWork)||d.phase==='done'&&!d.repaired):d.idleWork!==undefined)||
      (isVvtCase(d.variant)?(!validVvtWork(d.vvtWork)||!!d.vvtWork.removed!==(d.phase==='repair')||d.vvtWork.unplugged&&!d.isolated||d.lights!==(d.vvtWork.mode!=='off')||d.repaired!==vvtResolved(d.vvtWork,d.variant)||d.phase==='done'&&!d.repaired):d.vvtWork!==undefined)||
      (isCkpCase(d.variant)?(!validCkpWork(d.ckpWork,d.variant)||!!d.ckpWork.removed!==(d.phase==='repair')||!!d.ckpWork.removed&&(!d.isolated||d.lights)||d.phase==='retest'&&d.repaired!==ckpResolved(d.ckpWork,d.variant)||d.phase==='done'&&(!d.repaired||!ckpResolved(d.ckpWork,d.variant))):d.ckpWork!==undefined)||
      (isMappedCase(d.variant!)?(!validMappedWork(d.mappedWork)||!!d.mappedWork.removed!==(d.phase==='repair')||!!d.mappedWork.removed&&!d.isolated||d.lights!==d.mappedWork.engine||d.phase==='retest'&&d.repaired!==mappedResolved(d.mappedWork)||d.phase==='done'&&(!d.repaired||!mappedResolved(d.mappedWork))):d.mappedWork!==undefined)||
      (isKeCase(d.variant!)?(!validKeWork(d.keWork)||!!d.keWork.removed!==(d.phase==='repair')||!!d.keWork.removed&&!d.isolated||d.lights!==(d.keWork.engine==='running')||d.phase==='retest'&&d.repaired!==keResolved(d.keWork)||d.phase==='done'&&(!d.repaired||!d.keWork.hotRestart||!keResolved(d.keWork))):d.keWork!==undefined)||
      (isInjectorCase(d.variant!)?(!validInjectorWork(d.injectorWork,d.variant!)||injectorOpen(d.injectorWork)!==(d.phase==='repair')||injectorOpen(d.injectorWork)&&(!d.isolated||d.lights)||d.phase==='retest'&&d.repaired!==injectorResolved(d.injectorWork,d.variant!)||d.phase==='done'&&(!d.repaired||!injectorResolved(d.injectorWork,d.variant!))):d.injectorWork!==undefined)||
      (isIgnitionCase(d.variant!)?(!validIgnitionWork(d.ignitionWork,d.variant!)||ignitionOpen(d.ignitionWork)!==(d.phase==='repair')||ignitionOpen(d.ignitionWork)&&(!d.isolated||d.lights)||d.phase==='retest'&&d.repaired!==ignitionResolved(d.ignitionWork,d.variant!)||d.phase==='done'&&(!d.repaired||!ignitionResolved(d.ignitionWork,d.variant!))):d.ignitionWork!==undefined)||
      (d.shortWork!==undefined&&(d.variant!=='fuse'||!validShortWork(d.shortWork,physicalFuseWorkflow(d as GameState))||((d.phase==='intro'||d.phase==='diagnose')&&d.shortWork.fuse!=='blown')||(shortOpen(d.shortWork)&&(!d.isolated||d.lights||d.phase!=='repair'))||(d.phase==='retest'&&(physicalFuseWorkflow(d as GameState)?!shortAssembled(d.shortWork)||d.repaired!==shortResolved(d.shortWork):!shortReady(d.shortWork)))||(d.phase==='done'&&!shortReady(d.shortWork,physicalFuseWorkflow(d as GameState)))))||
      (d.relayWork!==undefined&&(!isRelayCase(d.variant!)||!validRelayWork(d.relayWork)||!['repair','retest','done'].includes(d.phase||'')||(relayOpen(d.relayWork)&&(!d.isolated||d.lights||d.phase!=='repair'))||((d.phase==='retest'||d.phase==='done')&&(d.relayWork.stage!=='ready'||d.repaired!==!!relayResolved(d.relayWork,d.variant!)))||(d.phase==='done'&&!d.repaired)))||
      (d.harness!==undefined&&(!isHarnessFault(d.variant as Fault)||!validHarness(d.harness,d.variant as import('./harnessModel').HarnessFault)||d.phase==='intro'||(d.phase==='diagnose'&&d.harness.phase!=='locate')||((d.phase==='retest'||d.phase==='done')&&(!harnessReady(d.harness)||d.repaired!==!!harnessResolved(d.harness,d.variant as import('./harnessModel').HarnessFault)))||(d.phase==='done'&&!d.repaired)||(d.harness.ends.length>0&&(!d.isolated||d.lights))))||
      (isNtc(d.variant)&&(!validNtcRecords(d.ntc,d.variant)||![20,80].includes(d.ntcTemp||0)||typeof d.ntcUnplugged!=='boolean'||(d.ntcUnplugged&&(!d.isolated||d.lights))||(!physicalNtcWorkflow(d as GameState)&&((d.phase==='repair'&&!ntcProof(d.ntc!,d.variant))||(d.phase==='retest'||d.phase==='done')&&!ntcProof(d.ntc!,d.variant,false)||d.phase==='done'&&!ntcProof(d.ntc!,d.variant,true)))))||
      (d.ntcWork!==undefined&&(!physicalNtcWorkflow(d as GameState)||!isNtc(d.variant)||!validNtcWork(d.ntcWork)||!['repair','retest','done'].includes(d.phase||'')||(d.ntcWork.removed?(d.phase!=='repair'||!d.isolated||!d.ntcUnplugged||d.lights):d.phase==='repair'||d.repaired!==ntcWorkResolved(d.ntcWork,d.variant))||d.phase==='done'&&!d.repaired))||
      (d.ntc!==undefined&&!isNtc(d.variant))||
      (d.timingWork!==undefined&&(!physicalTimingWorkflow(d as GameState)||!isTiming(d.variant)||!validTimingWork(d.timingWork)||!['repair','retest','done'].includes(d.phase||'')||(d.timingWork.removed?(d.phase!=='repair'||!d.isolated||d.lights):d.phase==='repair'||d.repaired!==timingWorkResolved(d.timingWork,d.variant))||d.phase==='done'&&!d.repaired))||
      (isTiming(d.variant)?(!validTimingRows(d.timingRecords,d.variant)||!TIMING_MODES.includes(d.timingMode as TimingMode)||(!physicalTimingWorkflow(d as GameState)&&((['repair','retest','done'].includes(d.phase||'')&&!timingProof(d.timingRecords!,d.variant))||(d.phase==='done'&&!timingProof(d.timingRecords!,d.variant,true))))):d.timingRecords!==undefined||d.timingMode!==undefined)||
      (d.mixtureWork!==undefined&&(!physicalMixtureWorkflow(d as GameState)||!isMixtureCase(d.variant!)||!validMixtureWork(d.mixtureWork)||!['repair','retest','done'].includes(d.phase||'')||(d.mixtureWork.removed?(d.phase!=='repair'||!d.isolated||d.lights):d.phase==='repair'||d.repaired!==mixtureWorkResolved(d.mixtureWork,d.variant!))||d.phase==='done'&&!d.repaired))||
      (d.trim!==undefined&&(!isMixtureCase(d.variant as Fault)||!validTrimState(d.trim,d.variant as import('./engineEvidenceModel').TrimFault)||(!d.repaired&&d.trim.adaptedModes.length>0)||(!physicalMixtureWorkflow(d as GameState)&&((['repair','retest','done'].includes(d.phase||'')&&!trimProof(d.trim.records,d.variant as import('./engineEvidenceModel').TrimFault))||(d.phase==='done'&&!trimProof(d.trim.records,d.variant as import('./engineEvidenceModel').TrimFault,true))))))||
      (d.sensorWork!==undefined&&(!physicalSensorWorkflow(d as GameState)||!isSensorCase(d.variant!)||!validSensorWork(d.sensorWork)||!['repair','retest','done'].includes(d.phase||'')||(d.sensorWork.disconnected?(d.phase!=='repair'||!d.isolated||d.lights):d.phase==='repair'||d.repaired!==sensorWorkResolved(d.sensorWork,d.variant!))||d.phase==='done'&&!d.repaired))||
      (d.sensorMode!==undefined&&!['A','B'].includes(d.sensorMode))||(d.sensor!==undefined&&(!Array.isArray(d.sensor)||d.sensor.length>80||!d.sensor.every(validSensorRecord)))||
      (d.doorPosition!==undefined&&!['A','B'].includes(d.doorPosition))||(d.body!==undefined&&(!Array.isArray(d.body)||d.body.length>80||!d.body.every(x=>x&&['voltage','current','motion','guide'].includes(x.kind)&&['A','B'].includes(x.position)&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))||
      (d.chargeWork!==undefined&&(!physicalChargeWorkflow(d as GameState)||!isChargeCase(d.variant!)||!validChargeWork(d.chargeWork)||!['repair','retest','done'].includes(d.phase||'')||d.chargeWork.open!==(d.phase==='repair')||d.chargeWork.open&&(!d.isolated||d.lights||(d.chargeMode??'off')!=='off')||!d.chargeWork.open&&d.repaired!==chargeWorkResolved(d.chargeWork,d.variant as import('./chargeModel').ChargeFault)))||
      (d.chargeMode!==undefined&&!['off','idle','load'].includes(d.chargeMode))||(d.charge!==undefined&&(!Array.isArray(d.charge)||d.charge.length>80||!d.charge.every(x=>x&&['battery','generator','ripple'].includes(x.kind)&&['off','idle','load'].includes(x.mode)&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))||
      (d.sleepWork!==undefined&&(!physicalSleepWorkflow(d as GameState)||!isSleepCase(d.variant!)||!validSleepWork(d.sleepWork)||!['diagnose','repair','retest','done'].includes(d.phase||'')||(d.sleepWork.disconnected?(d.phase!=='repair'||!d.isolated):d.phase==='repair'||d.repaired!==sleepWorkResolved(d.sleepWork,d.variant!))||d.phase==='done'&&(!d.repaired||d.sleepWork.fusesOut.length>0)))||
      (d.sleepMinutes!==undefined&&(!Number.isSafeInteger(d.sleepMinutes)||d.sleepMinutes<0||d.sleepMinutes>60))||(d.sleep!==undefined&&(!Array.isArray(d.sleep)||d.sleep.length>80||!d.sleep.every(sleepRecordValid)))||
      (d.batteryWork!==undefined&&(!physicalStarterBatteryWorkflow(d as GameState)||!validBatteryWork(d.batteryWork)||!['repair','retest','done'].includes(d.phase||'')||(d.batteryWork.detached&&(!d.isolated||d.lights||d.phase!=='repair'))||(!d.batteryWork.detached&&(d.phase==='repair'||d.repaired!==d.batteryWork.charged))))||
      (d.contactWork!==undefined&&(!isContactFault(d.variant!)||!validContactWork(d.contactWork,d.variant as import('./contactInspection').ContactFault,physicalContactWorkflow(d as GameState))||!['repair','retest','done'].includes(d.phase||'')||((d.phase==='retest'||d.phase==='done')&&!contactReady(d.contactWork))||((physicalContactWorkflow(d as GameState))&&(d.phase==='repair'&&d.guess!==d.variant&&contactOpen(d.contactWork)&&(!d.isolated||d.lights)||d.phase==='retest'&&d.repaired!==contactResolved(d.contactWork,d.variant as import('./contactInspection').ContactFault)||d.phase==='done'&&!contactResolved(d.contactWork,d.variant as import('./contactInspection').ContactFault)))))||
      (d.scanner!==undefined&&(!d.trim||!isMixtureCase(d.variant!)||!validScanner(d.scanner)||(d.isolated&&(d.scanner.ignition||d.scanner.block!==null))||(d.lights&&!d.scanner.ignition)))||
      (d.scopeWiring!==undefined&&(!d.scopeWiring||!['A','B','ref'].includes(d.scopeWiring.selected)||!['A','B','ref'].every(k=>{const x=d.scopeWiring![k as ScopeLead];return x===null||SCOPE_NODES.includes(x);})))||
      (d.signalWork!==undefined&&(!physicalSignalWorkflow(d as GameState)||!isSignalCase(d.variant!)||!validSignalWork(d.signalWork)||!['repair','retest','done'].includes(d.phase||'')||(d.signalWork.removed?(d.phase!=='repair'||!d.isolated||d.lights):d.phase==='repair'||d.repaired!==signalWorkResolved(d.signalWork,d.variant!))||d.phase==='done'&&!d.repaired))||
      (d.mechanicalProtocol!==undefined&&(d.mechanicalProtocol!==true||!isSignalCase(d.variant!)))||
      (d.signal!==undefined&&(!Array.isArray(d.signal)||d.signal.length>80||!d.signal.every(x=>x&&['scope','motor','mechanical'].includes(x.kind)&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean'&&(x.capture===undefined||x.kind==='scope'&&validSignalCapture(x.capture,x.value))&&(x.mechanical===undefined||x.kind==='mechanical'&&validMechanicalRecord(x.mechanical,x.value)))))||
      (d.mixture!==undefined&&(!Array.isArray(d.mixture)||d.mixture.length>80||!d.mixture.every(x=>x&&['scan','smoke','fuel'].includes(x.kind)&&typeof x.target==='string'&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))||
      (d.advancedBadges!==undefined&&(!Array.isArray(d.advancedBadges)||d.advancedBadges.length>LAB_IDS.length||!d.advancedBadges.every(k=>LAB_IDS.includes(k))))||
      (d.readCourseModules!==undefined&&(!Array.isArray(d.readCourseModules)||d.readCourseModules.length>COURSE_MODULES.length||new Set(d.readCourseModules).size!==d.readCourseModules.length||!d.readCourseModules.every(id=>COURSE_MODULES.some(m=>m.id===id))))||
      (d.courseBadges!==undefined&&(!Array.isArray(d.courseBadges)||d.courseBadges.length>COURSE_LAB_IDS.length||!d.courseBadges.every(k=>COURSE_LAB_IDS.includes(k))))||
      (d.cafeQuest!==undefined&&!validCafe(d.cafeQuest))||
      (d.compatCareer!==undefined&&!validCompat(d.compatCareer))||
      (d.purchaseCareer!==undefined&&!validPurchase(d.purchaseCareer))||
      (d.tuningCareer!==undefined&&!validCareer(d.tuningCareer))||
      (d.practice!==undefined&&typeof d.practice!=='boolean')||
      (d.knownNPCs!==undefined&&(!Array.isArray(d.knownNPCs)||d.knownNPCs.length>NPC_IDS.length||!d.knownNPCs.every(n=>NPC_IDS.includes(n))))||
      (d.history!==undefined&&(!Array.isArray(d.history)||d.history.length>128||!d.history.every(h=>h&&matchesArchiveOrder(h.seed,h.fault,h.caseId,h.orderUid)&&(h.doorWork===undefined||isBodyCase(h.fault)&&validDoorWork(h.doorWork,h.fault,physicalBodyWorkflow(h))&&(h.fault!=='doorHarness'||connectorReady(h.doorWork.connector))&&(physicalDoorHarnessWorkflow(h)?connectorResolved(h.doorWork.connector):physicalBodyWorkflow(h)?!h.doorWork.guide||guideResolved(h.doorWork.guide):traceReady(h.doorWork,false)&&traceReady(h.doorWork,true)))&&(h.generatorUpgradeWork===undefined||isGeneratorUpgradeCase(h.fault)&&validGeneratorUpgrade(h.generatorUpgradeWork)&&generatorUpgradeReady(h.generatorUpgradeWork))&&(h.ignitionUpgradeWork===undefined||isIgnitionUpgradeCase(h.fault)&&validIgnitionUpgrade(h.ignitionUpgradeWork)&&ignitionUpgradeReady(h.ignitionUpgradeWork))&&(h.relayUpgradeWork===undefined||isRelayUpgradeCase(h.fault)&&validRelayUpgrade(h.relayUpgradeWork)&&relayUpgradeReady(h.relayUpgradeWork)&&h.relayUpgradeWork.offChecked)&&(h.gdiWork===undefined||isGdiCase(h.fault)&&validGdiWork(h.gdiWork,h.fault)&&gdiResolved(h.gdiWork))&&(h.readyWork===undefined||isReadyCase(h.fault)&&validReadyWork(h.readyWork)&&readyResolved(h.readyWork))&&(h.driveWork===undefined||isDriveCase(h.fault)&&validDriveWork(h.driveWork,h.fault)&&driveResolved(h.driveWork))&&(h.fanWork===undefined||isFanCase(h.fault)&&validFanWork(h.fanWork)&&fanResolved(h.fanWork))&&(h.idleWork===undefined||isIdleCase(h.fault)&&validIdleWork(h.idleWork,h.fault)&&idleResolved(h.idleWork))&&(h.vvtWork===undefined||isVvtCase(h.fault)&&validVvtWork(h.vvtWork)&&vvtResolved(h.vvtWork,h.fault))&&(h.ckpWork===undefined||isCkpCase(h.fault)&&validCkpWork(h.ckpWork,h.fault)&&ckpResolved(h.ckpWork,h.fault))&&(h.mappedWork===undefined||isMappedCase(h.fault)&&validMappedWork(h.mappedWork)&&mappedResolved(h.mappedWork))&&(h.keWork===undefined||isKeCase(h.fault)&&validKeWork(h.keWork)&&!h.keWork.removed&&h.keWork.hotRestart&&keResolved(h.keWork))&&(h.injectorWork===undefined||isInjectorCase(h.fault)&&validInjectorWork(h.injectorWork,h.fault)&&!injectorOpen(h.injectorWork)&&injectorResolved(h.injectorWork,h.fault))&&(h.ignitionWork===undefined||isIgnitionCase(h.fault)&&validIgnitionWork(h.ignitionWork,h.fault)&&!ignitionOpen(h.ignitionWork)&&ignitionResolved(h.ignitionWork,h.fault))&&(h.shortWork===undefined||h.fault==='fuse'&&validShortWork(h.shortWork,physicalFuseWorkflow(h))&&shortReady(h.shortWork,physicalFuseWorkflow(h)))&&(h.harness===undefined||isHarnessFault(h.fault)&&validHarness(h.harness,h.fault)&&harnessResolved(h.harness,h.fault))&&(h.instrumentReadings===undefined||(Array.isArray(h.instrumentReadings)&&h.instrumentReadings.length<=160&&h.instrumentReadings.every(x=>validInstrumentRecord(x)&&(x.mode==='clamp'||isPoint(x.red)&&isPoint(x.black)))))&&(h.sensor===undefined||(Array.isArray(h.sensor)&&h.sensor.length<=80&&h.sensor.every(validSensorRecord)))&&(h.body===undefined||(Array.isArray(h.body)&&h.body.length<=80&&h.body.every(x=>x&&['voltage','current','motion','guide'].includes(x.kind)&&['A','B'].includes(x.position)&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))&&(h.charge===undefined||(Array.isArray(h.charge)&&h.charge.length<=80&&h.charge.every(x=>x&&['battery','generator','ripple'].includes(x.kind)&&['off','idle','load'].includes(x.mode)&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))&&(h.sleep===undefined||(Array.isArray(h.sleep)&&h.sleep.length<=80&&h.sleep.every(sleepRecordValid)))&&(h.signal===undefined||(Array.isArray(h.signal)&&h.signal.length<=80&&h.signal.every(x=>x&&['scope','motor','mechanical'].includes(x.kind)&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean'&&(x.capture===undefined||x.kind==='scope'&&validSignalCapture(x.capture,x.value))&&(x.mechanical===undefined||x.kind==='mechanical'&&validMechanicalRecord(x.mechanical,x.value)))))&&(h.mixture===undefined||(Array.isArray(h.mixture)&&h.mixture.length<=80&&h.mixture.every(x=>x&&['scan','smoke','fuel'].includes(x.kind)&&typeof x.target==='string'&&Number.isFinite(x.value)&&typeof x.afterRepair==='boolean')))&&(isTiming(h.fault)?physicalTimingWorkflow(h)?validTimingRows(h.timingRecords??[],h.fault):validTimingRows(h.timingRecords,h.fault)&&timingProof(h.timingRecords!,h.fault)&&timingProof(h.timingRecords!,h.fault,true):h.timingRecords===undefined)&&(h.trimRecords===undefined||isMixtureCase(h.fault)&&Array.isArray(h.trimRecords)&&h.trimRecords.length<=48&&h.trimRecords.every(r=>validTrimRecord(r,h.fault as import('./engineEvidenceModel').TrimFault))&&(physicalMixtureWorkflow(h)||trimProof(h.trimRecords,h.fault)&&trimProof(h.trimRecords,h.fault,true)))&&(isNtc(h.fault)?physicalNtcWorkflow(h)?validNtcRecords(h.ntc??[],h.fault):validNtcRecords(h.ntc,h.fault)&&ntcProof(h.ntc!,h.fault)&&ntcProof(h.ntc!,h.fault,true):h.ntc===undefined)&&FAULTS.includes(h.fault)&&Number.isFinite(h.hints)&&Array.isArray(h.measurements)&&h.measurements.length<=80&&h.measurements.every(m=>m&&isPoint(m.red)&&isPoint(m.black)&&Number.isFinite(m.value)&&typeof m.lights==='boolean'&&typeof m.afterRepair==='boolean'))))||
      (d.jumper!==undefined&&!validJumper(d as GameState))||
      (d.shopKnown!==undefined&&typeof d.shopKnown!=='boolean')||(d.ownedLamp!==undefined&&typeof d.ownedLamp!=='boolean')||(d.lampMode!==undefined&&(!['indicator','load'].includes(d.lampMode)||!d.ownedLamp||d.tool||d.mode!=='off'||d.phase==='intro'||d.phase==='done'||!supportsControlLamp(d.variant!)||[d.red,d.black].some(p=>p!==null&&!controlLampPoints(d as GameState).includes(p!))))||(d.lastLamp!==undefined&&(!d.lastLamp||!Number.isFinite(d.lastLamp.voltage)||!Number.isFinite(d.lastLamp.relative)||d.lastLamp.relative<0||d.lastLamp.relative>100||!['off','dim','bright'].includes(d.lastLamp.condition)||typeof d.lastLamp.mainLoad!=='boolean'))||
      !Number.isFinite(d.xp)||d.xp!<0||!Number.isFinite(d.cash)||d.cash!<0||!Number.isFinite(d.hints)||typeof d.message!=='string')return null;
    if(d.mentorHint!==undefined&&!validMentorHint(d.mentorHint))return null;
    if(d.storyEnding!==undefined&&!validStoryEnding(d.storyEnding,completedSeeds(d as GameState),d.history||[]))return null;
    // Old saves could stop after reconnecting but before the now-removed confirmation.
    if(d.phase==='repair'&&d.harness&&isHarnessFault(d.variant!)&&harnessReady(d.harness))return {...d,phase:'retest',repaired:!!harnessResolved(d.harness,d.variant),message:'Жгут собран. Восстанови питание и проверь свет.'} as GameState;
    return d as GameState;
  }catch{return null}
}
