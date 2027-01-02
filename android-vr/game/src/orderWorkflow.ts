import {orderBySeed,familyFor} from './data/orderCatalog';
// Per-order authored gameplay policy: physical attempts replace paperwork,
// not the physical safety and functional acceptance conditions. Other orders
// stay on their existing workflow until individually converted.
// Ignition, charging and body are fully physical by canonical family; new members inherit their routes.
export const WORKFLOW_POLICIES={legacy:{kind:'legacy',recordedEvidence:true,retryCurrent:false},physicalHarness:{kind:'physicalHarness',recordedEvidence:false,retryCurrent:true},physicalRelay:{kind:'physicalRelay',recordedEvidence:false,retryCurrent:true},physicalFuse:{kind:'physicalFuse',recordedEvidence:false,retryCurrent:true},physicalGround:{kind:'physicalGround',recordedEvidence:false,retryCurrent:true},physicalIgnition:{kind:'physicalIgnition',recordedEvidence:false,retryCurrent:true},physicalInjector:{kind:'physicalInjector',recordedEvidence:false,retryCurrent:true},physicalKe:{kind:'physicalKe',recordedEvidence:false,retryCurrent:true},physicalCkp:{kind:'physicalCkp',recordedEvidence:false,retryCurrent:true},physicalGdi:{kind:'physicalGdi',recordedEvidence:false,retryCurrent:true},physicalReady:{kind:'physicalReady',recordedEvidence:false,retryCurrent:true},physicalDrive:{kind:'physicalDrive',recordedEvidence:false,retryCurrent:true},physicalFan:{kind:'physicalFan',recordedEvidence:false,retryCurrent:true},physicalIdle:{kind:'physicalIdle',recordedEvidence:false,retryCurrent:true},physicalVvt:{kind:'physicalVvt',recordedEvidence:false,retryCurrent:true},physicalMapped:{kind:'physicalMapped',recordedEvidence:false,retryCurrent:true},physicalRelayUpgrade:{kind:'physicalRelayUpgrade',recordedEvidence:false,retryCurrent:true},physicalIgnitionUpgrade:{kind:'physicalIgnitionUpgrade',recordedEvidence:false,retryCurrent:true},physicalTiming:{kind:'physicalTiming',recordedEvidence:false,retryCurrent:true},physicalSignal:{kind:'physicalSignal',recordedEvidence:false,retryCurrent:true},physicalMixture:{kind:'physicalMixture',recordedEvidence:false,retryCurrent:true},physicalSleep:{kind:'physicalSleep',recordedEvidence:false,retryCurrent:true},physicalSensor:{kind:'physicalSensor',recordedEvidence:false,retryCurrent:true},physicalNtc:{kind:'physicalNtc',recordedEvidence:false,retryCurrent:true},physicalBody:{kind:'physicalBody',recordedEvidence:false,retryCurrent:true},physicalCharge:{kind:'physicalCharge',recordedEvidence:false,retryCurrent:true},physicalGeneratorUpgrade:{kind:'physicalGeneratorUpgrade',recordedEvidence:false,retryCurrent:true},physicalStarterBattery:{kind:'physicalStarterBattery',recordedEvidence:false,retryCurrent:true},physicalStarterContact:{kind:'physicalStarterContact',recordedEvidence:false,retryCurrent:true}} as const;
const ORDERS:Readonly<Record<string,keyof typeof WORKFLOW_POLICIES>>={'order.0001':'physicalGround','order.0002':'physicalHarness','order.0003':'physicalFuse','order.0004':'physicalHarness','order.0008':'physicalRelay','order.0009':'physicalRelay','order.0005':'physicalStarterBattery','order.0006':'physicalStarterContact','order.0007':'physicalStarterContact'};
export function orderWorkflow(s:{seed:number;shortWork?:unknown;trim?:unknown;trimRecords?:unknown}){const order=orderBySeed(s.seed),policy=order?(familyFor(order.fault)==='timing'?'physicalTiming':familyFor(order.fault)==='signal'?'physicalSignal':familyFor(order.fault)==='mixture'?'physicalMixture':familyFor(order.fault)==='sleep'?'physicalSleep':familyFor(order.fault)==='sensor'?'physicalSensor':familyFor(order.fault)==='ntc'?'physicalNtc':familyFor(order.fault)==='body'?'physicalBody':familyFor(order.fault)==='charge'?'physicalCharge':familyFor(order.fault)==='ignition'?'physicalIgnition':familyFor(order.fault)==='injector'?'physicalInjector':familyFor(order.fault)==='ke'?'physicalKe':(familyFor(order.fault)==='ckp'||familyFor(order.fault)==='transmission-signal'||familyFor(order.fault)==='sequential-ignition'||familyFor(order.fault)==='charging-signal')?'physicalCkp':(familyFor(order.fault)==='gdi'||familyFor(order.fault)==='dpf')?'physicalGdi':familyFor(order.fault)==='hybrid-ready'?'physicalReady':(familyFor(order.fault)==='four-drive'||familyFor(order.fault)==='transmission-position')?'physicalDrive':familyFor(order.fault)==='fan-speed'?'physicalFan':(familyFor(order.fault)==='idle'||familyFor(order.fault)==='transmission-stepper')?'physicalIdle':familyFor(order.fault)==='vvt'?'physicalVvt':familyFor(order.fault)==='mapped-cooling'?'physicalMapped':familyFor(order.fault)==='relay-upgrade'?'physicalRelayUpgrade':familyFor(order.fault)==='ignition-upgrade'?'physicalIgnitionUpgrade':familyFor(order.fault)==='generator-upgrade'?'physicalGeneratorUpgrade':ORDERS[order.uid]??'legacy'):'legacy';return WORKFLOW_POLICIES[policy==='physicalFuse'&&!s.shortWork||policy==='physicalMixture'&&!s.trim&&!s.trimRecords?'legacy':policy];}
export const physicalHarnessWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalHarness';
export const physicalRelayWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalRelay';
export const physicalGroundWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalGround';
export const physicalFuseWorkflow=(s:{seed:number;shortWork?:unknown})=>orderWorkflow(s).kind==='physicalFuse';
export const physicalIgnitionWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalIgnition';
export const physicalCkpWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalCkp';
export const physicalGdiWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalGdi';
export const physicalVvtWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalVvt';
export const physicalMappedWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalMapped';
export const physicalKeWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalKe';
export const physicalInjectorWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalInjector';
export const physicalRelayUpgradeWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalRelayUpgrade';
export const physicalIgnitionUpgradeWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalIgnitionUpgrade';
export const physicalTimingWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalTiming';
export const physicalSignalWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalSignal';
export const physicalMixtureWorkflow=(s:{seed:number;trim?:unknown;trimRecords?:unknown})=>orderWorkflow(s).kind==='physicalMixture';
export const physicalSleepWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalSleep';
export const physicalSensorWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalSensor';
export const physicalNtcWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalNtc';
export const physicalBodyWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalBody';
export const physicalDoorHarnessWorkflow=(s:{seed:number})=>physicalBodyWorkflow(s)&&orderBySeed(s.seed)?.fault==='doorHarness';
export const physicalChargeWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalCharge';
export const physicalGeneratorUpgradeWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalGeneratorUpgrade';
export const physicalStarterContactWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalStarterContact';
export const physicalStarterBatteryWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalStarterBattery';
export const physicalStarterWorkflow=(s:{seed:number})=>physicalStarterContactWorkflow(s)||physicalStarterBatteryWorkflow(s);
export const physicalContactWorkflow=(s:{seed:number})=>physicalGroundWorkflow(s)||physicalStarterContactWorkflow(s);
export const freePhysicalWorkflow=(s:{seed:number;shortWork?:unknown})=>!orderWorkflow(s).recordedEvidence;

/** The generic lamp command is a HUD control only for the classic lamp branches. */
export function headlampLoadControl(s:{seed:number;phase:string}){const order=orderBySeed(s.seed);if(!order||!['diagnose','repair','retest'].includes(s.phase))return false;const family=familyFor(order.fault);return family==='voltage-drop'||family==='open'||family==='relay';}

export const physicalReadyWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalReady';
export const physicalDriveWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalDrive';
export const physicalFanWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalFan';
export const physicalIdleWorkflow=(s:{seed:number})=>orderWorkflow(s).kind==='physicalIdle';
