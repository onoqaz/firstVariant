/// <reference types="vite/client" />
import type {LampFaultProfile,LampSegmentUid} from '../headlampModel';
import type {PresentationPort} from './presentationPort';
// Authoring uses small UID-keyed records and explicit legacy alias tables.
// Public compatibility API retains W41's Fault/seed/caseId and save shape.
import legacyV1 from './entities/legacy/orderAliasesV1.json';
import faultAliases from './entities/legacy/faultAliases.json';
import familyRows from './entities/families.json';
import skillRows from './entities/skills.json';
import campaignOrder from './entities/campaign.json';
import {entityRecords} from './entityTables';
import {text,type TextUid} from './texts';
import {DEFAULT_BODY_PROFILE,type BodyProfile} from './vehicleProfiles';
import {modelFor,transmissionKind,type TransmissionKind,type VehicleModelUid,type VehicleVisualStyle} from './vehicleCatalog';
export type Fault=keyof typeof faultAliases;
export type OrderUid=keyof typeof legacyV1;
type FamilyUid=keyof typeof familyRows;
type FamilySlug<U>=U extends `family.${infer F}`?F:never;
export type FamilyId=FamilySlug<FamilyUid>;
export type CustomerUid=`customer.${string}`;
export type VehicleUid=`vehicle.${string}`;
export type SkillUid=keyof typeof skillRows;
type FaultSpec={familyUid:FamilyUid;titleTextUid:TextUid;voltageDrop?:number;lampSegmentUid?:LampSegmentUid};
type OrderSpec={faultUid:string;customerUid:CustomerUid;vehicleUid:VehicleUid;skillUid:SkillUid;complaintTextUid:TextUid;quoteTextUid:TextUid;requiresCompleted:OrderUid[]};
type CustomerSpec={nameTextUid:TextUid};
type VehicleSpec={nameTextUid:TextUid;color:string;bodyProfile?:BodyProfile;modelUid?:VehicleModelUid};
type SkillSpec={nameTextUid:TextUid;descriptionTextUid:TextUid};
type LegacyAlias={seed:number;caseId:string;fault:Fault};
export type OrderDefinition=OrderSpec&{uid:OrderUid;legacySeed:number;legacyCaseId:string;fault:Fault;complaint:string;quote:string};
const faultSpecs=entityRecords<FaultSpec>(import.meta.glob('./entities/faults/*.json',{eager:true,import:'default'}));
const authoredOrders=entityRecords<OrderSpec>(import.meta.glob('./entities/orders/*.json',{eager:true,import:'default'})) as Record<OrderUid,OrderSpec>;
const customers=entityRecords<CustomerSpec>(import.meta.glob('./entities/customers/*.json',{eager:true,import:'default'}));
const vehicles=entityRecords<VehicleSpec>(import.meta.glob('./entities/vehicles/*.json',{eager:true,import:'default'}));
const skills=skillRows as unknown as Record<SkillUid,SkillSpec>;
const legacyAliases=legacyV1 as unknown as Record<OrderUid,LegacyAlias>;
const faultByUid=new Map(Object.entries(faultAliases).map(([key,uid])=>[uid,key as Fault]));
export const ORDER_CATALOG:readonly OrderDefinition[]=Object.keys(authoredOrders).map(key=>{
 const uid=key as OrderUid,order=authoredOrders[uid],legacy=legacyAliases[uid];
 return {uid,...order,legacySeed:legacy.seed,legacyCaseId:legacy.caseId,fault:faultByUid.get(order.faultUid)!,
  get complaint(){return text(order.complaintTextUid);},get quote(){return text(order.quoteTextUid);}};
});
const byUid=new Map(ORDER_CATALOG.map(o=>[o.uid,o]));
const bySeed=new Map(ORDER_CATALOG.map(o=>[o.legacySeed,o]));
const byFault=new Map(ORDER_CATALOG.map(o=>[o.fault,o]));
const byCaseId=new Map(ORDER_CATALOG.map(o=>[o.legacyCaseId,o]));
export const orderByUid=(uid:unknown)=>typeof uid==='string'?byUid.get(uid as OrderUid):undefined;
export const orderBySeed=(seed:unknown)=>typeof seed==='number'&&Number.isSafeInteger(seed)?bySeed.get(seed):undefined;
export const orderByCaseId=(caseId:unknown)=>typeof caseId==='string'?byCaseId.get(caseId):undefined;
export function requireOrder(seed:number):OrderDefinition {
 const o=orderBySeed(seed);if(!o)throw new RangeError('Unknown legacy order seed');return o;
}
export function lampFaultFor(fault:Fault):LampFaultProfile|undefined{
 const spec=faultSpecs[faultAliases[fault]];
 return spec?.lampSegmentUid!==undefined&&spec.voltageDrop!==undefined?{segmentUid:spec.lampSegmentUid,voltageDrop:spec.voltageDrop}:undefined;
}
const familyUidFor=(fault:Fault)=>faultSpecs[faultAliases[fault]].familyUid;
export const familyFor=(fault:Fault):FamilyId=>familyUidFor(fault).slice(7) as FamilyId;
export const inFamily=(fault:Fault,family:FamilyId)=>faultSpecs[faultAliases[fault]]?.familyUid==='family.'+family;
export const presentationFor=(fault:Fault)=>familyRows[familyUidFor(fault)].presentationId;
export function matchesCurrentOrder(seed:unknown,fault:unknown,uid:unknown=undefined){
 const row=orderBySeed(seed);
 return !!row&&row.fault===fault&&(uid===undefined||row.uid===uid);
}
export function matchesArchiveOrder(seed:unknown,fault:unknown,caseId:unknown,uid:unknown=undefined){
 const row=orderBySeed(seed);
 return !!row&&row.fault===fault&&row.legacyCaseId===caseId&&(uid===undefined||row.uid===uid);
}
const legacyOrdered=[...ORDER_CATALOG].sort((a,b)=>a.legacySeed-b.legacySeed);
export const FAULTS:Fault[]=legacyOrdered.map(o=>o.fault);
export const CASES=Object.fromEntries(legacyOrdered.map(o=>{const spec=faultSpecs[o.faultUid];return [o.fault,{id:o.legacyCaseId,get name(){return text(spec.titleTextUid);},...(spec.voltageDrop===undefined?{}:{voltageDrop:spec.voltageDrop})}];})) as Record<Fault,{id:string;name:string;voltageDrop?:number}>;
export const CAMPAIGN_ORDER=campaignOrder.map(uid=>byUid.get(uid as OrderUid)!.legacySeed);
export const complaint=(fault:Fault,presentation?:PresentationPort)=>text(byFault.get(fault)!.complaintTextUid,presentation);
export function customerFor(seed:number,presentation?:PresentationPort):readonly [string,string,string,string]{
 const o=requireOrder(seed),customer=customers[o.customerUid],vehicle=vehicles[o.vehicleUid];
 return [text(customer.nameTextUid,presentation),text(vehicle.nameTextUid,presentation),presentation?presentation.vehicleColor(o.vehicleUid,vehicle.color):vehicle.color,text(o.quoteTextUid,presentation)];
}
/** Visual body type is canonical vehicle metadata, independent of display text and saves. */
export const vehicleModelUidFor=(seed:number)=>vehicles[requireOrder(seed).vehicleUid].modelUid;
export const vehicleVisualStyleFor=(seed:number):VehicleVisualStyle=>{const uid=vehicleModelUidFor(seed);return uid?modelFor(uid).visualStyle:'generic';};
export const vehicleTransmissionKindFor=(seed:number):TransmissionKind=>{const uid=vehicleModelUidFor(seed);return uid?transmissionKind(uid):'manual';};
export const vehicleBodyProfileFor=(seed:number):BodyProfile=>{const vehicle=vehicles[requireOrder(seed).vehicleUid];return vehicle.modelUid?modelFor(vehicle.modelUid).bodyProfile:vehicle.bodyProfile??DEFAULT_BODY_PROFILE;};
/** Derived presentation lists for a narrow read-only editor/test port; no duplicate authored table. */
export function orderPresentationTextUids():readonly TextUid[]{
 return [...new Set(ORDER_CATALOG.flatMap(o=>[o.complaintTextUid,o.quoteTextUid,customers[o.customerUid].nameTextUid,vehicles[o.vehicleUid].nameTextUid]))];
}
export function vehiclePresentationRecords():readonly {uid:string;color:string}[]{
 return [...new Set(ORDER_CATALOG.map(o=>o.vehicleUid))].map(uid=>({uid,color:vehicles[uid].color}));
}
export const SKILLS=Object.keys(skills).map(key=>{
 const id=key as SkillUid,skill=skills[id];
 return {id,get name(){return text(skill.nameTextUid);},get desc(){return text(skill.descriptionTextUid);},cases:legacyOrdered.filter(o=>o.skillUid===id).map(o=>o.legacySeed)};
});
export function prerequisitesMet(order:OrderDefinition,completed:ReadonlySet<number>){
 return order.requiresCompleted.every(uid=>completed.has(byUid.get(uid)!.legacySeed));
}
export const familyUnlocked=(family:FamilyId,completed:ReadonlySet<number>)=>ORDER_CATALOG.some(o=>inFamily(o.fault,family)&&prerequisitesMet(o,completed));
