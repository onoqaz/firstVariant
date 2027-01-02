import data from './diagnosticSandbox.json';
import {modelFor,type VehicleModelUid} from './vehicleCatalog';
import {text,type TextUid} from './texts';
import type {ElectricCoolingSpec} from '../coolingWork';

// Frozen W175 positional save migration. Never derive this list from the
// current order: inserting/reordering cases must not change an old save.
const legacyCaseUids:readonly string[]=[
  "sandbox.noStart.battery",
  "sandbox.noStart.coil",
  "sandbox.noStart.pump",
  "sandbox.noStart.starterSupply",
  "sandbox.rough.lead",
  "sandbox.rough.plug",
  "sandbox.rough.valve",
  "sandbox.rough.intake",
  "sandbox.oil.coverSeal",
  "sandbox.oil.valveSeal",
  "sandbox.overheat.thermostat",
  "sandbox.overheat.radiator",
  "sandbox.charge.regulator",
  "sandbox.charge.rectifier",
  "sandbox.lighting.ground",
  "sandbox.lighting.fuse",
  "sandbox.lighting.supply",
  "sandbox.lighting.wire",
  "sandbox.lighting.wireResistance",
  "sandbox.lighting.sharedSwitchOpen",
  "sandbox.lighting.sharedSwitchResistance",
  "sandbox.noStart.starterGround",
  "sandbox.noStart.starterControl",
  "sandbox.noStart.starterSolenoid",
  "sandbox.noStart.ignitionSupply",
  "sandbox.noStart.breaker",
  "sandbox.noStart.carbNeedle",
  "sandbox.noStart.carbMetering",
  "sandbox.noStart.timingOffset",
  "sandbox.weakPull.centrifugal",
  "sandbox.weakPull.carbFilter",
  "sandbox.weakPull.airFilter",
  "sandbox.weakPull.exhaust",
];
const catalog=new Map(data.cases.map((row,index)=>[row.uid,{row,index}] as const));
export const sandboxCaseEntry=(uid:string)=>catalog.get(uid);
export const sandboxCaseAt=(index:number)=>data.cases[index];
type CaseSelection={caseUid:string};
type SandboxModelUid=keyof typeof data.modelProfiles;
export function sandboxModelUid(state?:CaseSelection):SandboxModelUid{
 const row=state?sandboxCaseEntry(state.caseUid)?.row:undefined;
 return (row&&'vehicleModelUid' in row?row.vehicleModelUid:data.vehicleModelUid) as SandboxModelUid;
}
export const sandboxVehicleName=(state?:CaseSelection)=>text(modelFor(sandboxModelUid(state) as VehicleModelUid).nameTextUid);
export const sandboxVehicleTitle=(state?:CaseSelection)=>text(data.modelProfiles[sandboxModelUid(state)].labelTextUid as TextUid);
export const sandboxArchitecture=(state?:CaseSelection)=>data.architectures[data.modelProfiles[sandboxModelUid(state)].architecture as keyof typeof data.architectures];
export function resolveSandboxIdentity(raw:unknown):{caseUid:string;index:number}|null{
 if(!raw||typeof raw!=='object')return null;
 const {caseUid,index}=raw as {caseUid?:unknown;index?:unknown};
 // A present but unknown UID is not a legacy save. Never fall back to index.
 const uid=caseUid===undefined&&typeof index==='number'&&Number.isInteger(index)&&index>=0?legacyCaseUids[index]:caseUid;
 if(typeof uid!=='string')return null;
 const entry=sandboxCaseEntry(uid);
 return entry?{caseUid:entry.row.uid,index:entry.index}:null;
}

export const sandboxRpmSignal=(s?:CaseSelection)=>{const a=sandboxArchitecture(s);return 'rpmSignal' in a?a.rpmSignal:null;};
export const sandboxUsesMpi=(s?:CaseSelection)=>sandboxArchitecture(s).fuelUid==='fuel.port-injection';
export type SandboxMpiSpec={ecu:string;module:string;injectionPairs:number[][];ignitionPairs:number[][];fuelSource:string;ignitionSource:string;fuelSourceLabel?:string;ignitionSourceLabel?:string;commandHarness?:boolean};
export function sandboxMpiSpec(s?:CaseSelection):SandboxMpiSpec|null{const a=sandboxArchitecture(s);return 'mpiSpec' in a?a.mpiSpec:null;}
export const sandboxDfMonitor=(s?:CaseSelection)=>{const a=sandboxArchitecture(s);return 'dfMonitor' in a&&a.dfMonitor===true;};
export const sandboxMappedCooling=(s?:CaseSelection)=>sandboxArchitecture(s).cooling==='mapped-thermostat';
export const sandboxUsesMono=(s?:CaseSelection)=>sandboxArchitecture(s).fuelUid==='fuel.central-injection';
export const sandboxUsesCarb=(s?:CaseSelection)=>sandboxArchitecture(s).fuelUid==='fuel.carburetor';
export const sandboxUsesKe=(s?:CaseSelection)=>sandboxArchitecture(s).fuelUid==='fuel.ke-jetronic';
export const sandboxClassicIgnition=(s?:CaseSelection)=>sandboxArchitecture(s).ignitionUid==='ignition.contact-distributor';
export const sandboxHasSystem=(s:CaseSelection,key:string)=>sandboxArchitecture(s).systems.includes(key);

// The electrical load is an independent component, not the lighting switch.
export function sandboxIntegratedCharge(state?:CaseSelection){
 const a=sandboxArchitecture(state);
 return a.charging==='integrated-regulator'&&'chargeSpec' in a?a.chargeSpec:null;
}

export function sandboxElectricCooling(state?:CaseSelection):ElectricCoolingSpec|null{
 const a=sandboxArchitecture(state);
 return (a.cooling==='electric-thermoswitch'||a.cooling==='electromagnetic-clutch'||a.cooling==='ecu-relay')&&'coolingSpec' in a?a.coolingSpec:null;
}

export function sandboxOilPressure(state?:CaseSelection){
 const a=sandboxArchitecture(state);
 return 'oilPressureSpec' in a?a.oilPressureSpec:null;
}

// Compatible branch components use the same electrical model; only the
// actual direct-switch architecture allows the classic switch specimen.
export const sandboxLightSystem=(state?:CaseSelection)=>sandboxArchitecture(state).systems.includes('lighting');
export const sandboxDualBeam=(state?:CaseSelection)=>sandboxArchitecture(state).lighting==='dual-beam';
export const sandboxDirectLightSwitch=(state?:CaseSelection)=>sandboxArchitecture(state).lighting==='direct-switch';
export const sandboxLightingSpec=(state?:CaseSelection)=>{
 const a=sandboxArchitecture(state);
 return 'lightingSpec' in a?a.lightingSpec:null;
};
