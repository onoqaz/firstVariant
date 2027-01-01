import modelRows from './entities/vehicleModels.json';
import engineRows from './entities/engines.json';
import fuelRows from './entities/fuelSystems.json';
import ignitionRows from './entities/ignitionSystems.json';
import ecuRows from './entities/ecuSystems.json';
import transmissionRows from './entities/transmissions.json';
import type {BodyProfile} from './vehicleProfiles';
import {text,type TextUid} from './texts';
import type {PresentationPort} from './presentationPort';

export type VehicleModelUid=keyof typeof modelRows;
export type VehicleVisualStyle='generic'|'vaz-2101'|'vaz-21073'|'passat-b3'|'mercedes-w201'|'octavia-a4'|'vaz-2111'|'nissan-b14'|'toyota-ae111'|'mitsubishi-cs5w'|'geely-ck';
export type TransmissionKind='manual'|'automatic'|'cvt';
type EngineUid=keyof typeof engineRows;
type ModelSpec={nameTextUid:TextUid;engineUid:EngineUid;transmissionUid?:keyof typeof transmissionRows;bodyProfile:BodyProfile;visualStyle:VehicleVisualStyle;compatibleFamilyUids:string[];capabilities:{electrical:string;onboardDiagnostics:boolean;engineControlUnit:boolean;genericObd2:boolean};diagnosticsTextUid:TextUid;noteTextUid:TextUid;historySource:string};
type EngineSpec={nameTextUid:TextUid;fuelUid:keyof typeof fuelRows;ignitionUid:keyof typeof ignitionRows;ecuUid?:keyof typeof ecuRows;displacementCc:number;displacementNominal?:boolean;cylinders:number;layout:string;powerKw:number;torqueNm:number;boreMm:number;strokeMm:number;compressionRatio?:number;firingOrder?:number[];source:string;dimensionsSource?:string;serviceSource?:string;serviceSourceLabelTextUid?:TextUid};
const models=modelRows as unknown as Record<VehicleModelUid,ModelSpec>;
const engines=engineRows as unknown as Record<EngineUid,EngineSpec>;
export const modelFor=(uid:VehicleModelUid)=>models[uid];
export const transmissionKind=(uid:VehicleModelUid):TransmissionKind=>{const key=models[uid].transmissionUid;return key?transmissionRows[key].kind as TransmissionKind:'manual';};
export function vehiclePassport(uid:VehicleModelUid,presentation?:PresentationPort){
 const model=modelFor(uid),engine=engines[model.engineUid];
 return {uid,name:text(model.nameTextUid,presentation),note:text(model.noteTextUid,presentation),diagnostics:text(model.diagnosticsTextUid,presentation),engine:{...engine,name:text(engine.nameTextUid,presentation),fuel:text(fuelRows[engine.fuelUid].nameTextUid as TextUid,presentation),ignition:text(ignitionRows[engine.ignitionUid].nameTextUid as TextUid,presentation),serviceSourceLabel:engine.serviceSourceLabelTextUid?text(engine.serviceSourceLabelTextUid,presentation):'Руководство'},ecu:engine.ecuUid?{name:text(ecuRows[engine.ecuUid].nameTextUid as TextUid,presentation),source:ecuRows[engine.ecuUid].source}:undefined,transmission:model.transmissionUid?{name:text(transmissionRows[model.transmissionUid].nameTextUid as TextUid,presentation),source:transmissionRows[model.transmissionUid].source}:undefined,capabilities:model.capabilities,historySource:model.historySource};
}
