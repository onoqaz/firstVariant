// Deterministic, fictional 12.4 V headlamp model. This is not a solver for a real
// vehicle. One branch profile supplies fixture parameters, probe pair and evidence row.
// A new resistive variant needs a fault record referencing an existing segment UID
// and a voltageDrop in its proof range. Existing order/UID records still describe
// the customer; no new equation, probe-pair switch or checklist branch is needed.
import circuits from './data/entities/circuits.json';
import segmentData from './data/entities/circuitSegments.json';
import type {TextUid} from './data/texts';
export type LampPoint=keyof typeof circuits['circuit.headlamp']['nodes'];
export type LampSegmentUid=keyof typeof segmentData;
type LampPair=readonly [LampPoint,LampPoint];
type SegmentBase={circuitUid:'circuit.headlamp';displayOrder:number;evidenceId:string;points:LampPair;labelTextUid:TextUid};
type Segment=SegmentBase&({effect:'resistive';deltaNodes:Readonly<Partial<Record<LampPoint,1|-1>>>}|{effect:'open';zeroNodes:readonly LampPoint[]});
const segments=segmentData as unknown as Readonly<Record<LampSegmentUid,Segment>>;
const circuit=circuits['circuit.headlamp'];
export type LampFaultProfile=Readonly<{segmentUid:LampSegmentUid;voltageDrop:number}>;
// The authored voltage drop calibrates a single series resistance; it is not
// a prerecorded reading. Main and auxiliary loads share the same terminal state.
// Floating points retain the fixture's ideal reference convention, not a real
// vehicle's unspecified open-circuit voltages or nonlinear filament curve.
export type LampCondition='healthy'|'faulted'|'disconnected';
export type LampCircuitState=Readonly<{loaded:boolean;repaired?:boolean;condition?:LampCondition;isolated?:boolean;auxiliary?:boolean;sourceVoltage?:number;filamentOhms?:number}>;
export const HEADLAMP_SOURCE=circuit.sourceVoltage;
export const HEADLAMP_FILAMENT=circuit.filamentOhms;
export const TEST_LAMP_OHMS=6;
export const relativeLampPower=(voltage:number)=>(voltage/HEADLAMP_SOURCE)**2;
export const headlampFaultResistance=(profile:LampFaultProfile)=>HEADLAMP_FILAMENT*profile.voltageDrop/(HEADLAMP_SOURCE-profile.voltageDrop);
export function headlampSnapshot(state:LampCircuitState,profile?:LampFaultProfile){
 const v=state.isolated?0:state.sourceVoltage??HEADLAMP_SOURCE;
 const condition=state.condition??(state.repaired?'healthy':'faulted');
 const segment=profile&&segments[profile.segmentUid];
 const defective=!!segment&&condition!=='healthy';
 const open=defective&&(condition==='disconnected'||segment.effect==='open');
 const resistance=defective&&segment.effect==='resistive'&&!open&&profile
  ?headlampFaultResistance(profile):0;
 const filament=state.filamentOhms??HEADLAMP_FILAMENT;
 const conductance=(state.loaded?1/filament:0)+(state.auxiliary?1/TEST_LAMP_OHMS:0);
 const totalCurrent=open||!v?0:v*conductance/(1+resistance*conductance);
 const drop=totalCurrent*resistance;
 const nodes=Object.fromEntries(Object.entries(circuit.nodes).map(([point,role])=>[point,role==='source'?v:0])) as Record<LampPoint,number>;
 if(defective&&segment){
  if(segment.effect==='open'){for(const p of segment.zeroNodes)nodes[p]=0;}
  else for(const [p,sign] of Object.entries(segment.deltaNodes))nodes[p as LampPoint]+=sign!*(open?v:drop);
 }
 const terminalVoltage=Math.abs(nodes.lampPlus-nodes.lampMinus);
 const mainCurrent=state.loaded?terminalVoltage/filament:0;
 const auxiliaryCurrent=state.auxiliary?terminalVoltage/TEST_LAMP_OHMS:0;
 return {nodes,terminalVoltage,mainCurrent,auxiliaryCurrent,totalCurrent,mainRelative:state.loaded?relativeLampPower(terminalVoltage):0,auxiliaryRelative:state.auxiliary?relativeLampPower(terminalVoltage):0};
}
export const headlampVoltages=(state:LampCircuitState,profile?:LampFaultProfile)=>headlampSnapshot(state,profile).nodes;
export type LampEvidenceDefinition=Readonly<{id:string;labelTextUid:TextUid;points:LampPair}>;
export type VoltageObservation=Readonly<{red:string;black:string;value:number;lights:boolean;afterRepair:boolean}>;
// Only actual recorded voltage observations: no GameState, NPC, inventory,
// XP, renderer, mutation or privileged write channel.
export interface LampEvidencePort{matching(points:LampPair,afterRepair:boolean):readonly VoltageObservation[]}
export function lampEvidencePort(readings:readonly VoltageObservation[]):LampEvidencePort{
 return {matching:([a,b],after)=>readings.filter(r=>r.lights&&r.afterRepair===after&&((r.red===a&&r.black===b)||(r.red===b&&r.black===a)))};
}
const beforeRows:readonly LampEvidenceDefinition[]=Object.values(segments).sort((a,b)=>a.displayOrder-b.displayOrder).map(s=>({id:s.evidenceId,labelTextUid:s.labelTextUid,points:s.points}));
const afterRow:LampEvidenceDefinition={id:circuit.retestId,labelTextUid:circuit.retestLabelTextUid as TextUid,points:circuit.retestPoints as unknown as LampPair};
export const lampConditionTextUid=circuit.loadedConditionTextUid as TextUid;
export const lampCompareTextUid=(after:boolean)=>(after?circuit.retestCompareTextUid:circuit.compareTextUid) as TextUid;
export function lampEvidenceRows(port:LampEvidencePort,after:boolean){
 return (after?[afterRow]:beforeRows).map(row=>({definition:row,latest:port.matching(row.points,after).at(-1)}));
}
export const requiredLampRow=(profile:LampFaultProfile)=>segments[profile.segmentUid].evidenceId;
export function lampProof(profile:LampFaultProfile,port:LampEvidencePort):boolean{
 const segment=segments[profile.segmentUid];
 return port.matching(segment.points,false).some(r=>{
  const value=Math.abs(r.value);
  return segment.effect==='open'?value>=circuit.proofOpenMin:value>=circuit.proofResistiveMin&&value<circuit.proofResistiveMaxExclusive;
 });
}
export function lampRetest(port:LampEvidencePort):boolean{
 return port.matching(afterRow.points,true).some(r=>Math.abs(r.value)>=circuit.retestMinVoltage);
}
