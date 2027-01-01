import data from './diagnosticSandbox.json';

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
export function resolveSandboxIdentity(raw:unknown):{caseUid:string;index:number}|null{
 if(!raw||typeof raw!=='object')return null;
 const {caseUid,index}=raw as {caseUid?:unknown;index?:unknown};
 // A present but unknown UID is not a legacy save. Never fall back to index.
 const uid=caseUid===undefined&&typeof index==='number'&&Number.isInteger(index)&&index>=0?legacyCaseUids[index]:caseUid;
 if(typeof uid!=='string')return null;
 const entry=sandboxCaseEntry(uid);
 return entry?{caseUid:entry.row.uid,index:entry.index}:null;
}
