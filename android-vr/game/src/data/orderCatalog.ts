// Authored entities are ordinary JSON. Typed compatibility views below are generated at import,
// not a second manually edited catalog. UID/legacy aliases are immutable across reordering.
import raw from './orderCatalog.json';
export type Fault=keyof typeof raw.faults;
export type OrderUid=keyof typeof raw.orders;
export type FamilyId=keyof typeof raw.families;
export type CustomerUid=keyof typeof raw.customers;
export type VehicleUid=keyof typeof raw.vehicles;
export type SkillUid=keyof typeof raw.skills;
type FaultSpec={uid:string;family:FamilyId;title:string;voltageDrop?:number};
type OrderSpec={faultUid:string;customerUid:CustomerUid;vehicleUid:VehicleUid;skillUid:SkillUid;complaint:string;quote:string;requiresCompleted:OrderUid[]};
type LegacyAlias={seed:number;caseId:string;fault:Fault};
export type OrderDefinition=OrderSpec&{uid:OrderUid;legacySeed:number;legacyCaseId:string;fault:Fault};
const faultSpecs=raw.faults as unknown as Record<Fault,FaultSpec>;
const authoredOrders=raw.orders as unknown as Record<OrderUid,OrderSpec>;
const legacyAliases=raw.legacyV1 as unknown as Record<OrderUid,LegacyAlias>;
const familySpecs=raw.families;
const faultByUid=new Map((Object.keys(faultSpecs) as Fault[]).map(key=>[faultSpecs[key].uid,key]));
export const ORDER_CATALOG:readonly OrderDefinition[]=Object.keys(authoredOrders).map(key=>{
 const uid=key as OrderUid,order=authoredOrders[uid],legacy=legacyAliases[uid];
 return {uid,...order,legacySeed:legacy.seed,legacyCaseId:legacy.caseId,fault:faultByUid.get(order.faultUid)!};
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
export const familyFor=(fault:Fault):FamilyId=>faultSpecs[fault].family;
export const inFamily=(fault:Fault,family:FamilyId)=>faultSpecs[fault]?.family===family;
export const presentationFor=(fault:Fault)=>familySpecs[familyFor(fault)].presentationId;
export function matchesCurrentOrder(seed:unknown,fault:unknown,uid:unknown=undefined){
 const row=orderBySeed(seed);
 return !!row&&row.fault===fault&&(uid===undefined||row.uid===uid);
}
export function matchesArchiveOrder(seed:unknown,fault:unknown,caseId:unknown,uid:unknown=undefined){
 const row=orderBySeed(seed);
 return !!row&&row.fault===fault&&row.legacyCaseId===caseId&&(uid===undefined||row.uid===uid);
}
// Compatibility facade for v1 saves and older UI. Explicit numerical alias, never array position of source JSON.
const legacyOrdered=[...ORDER_CATALOG].sort((a,b)=>a.legacySeed-b.legacySeed);
export const FAULTS:Fault[]=legacyOrdered.map(o=>o.fault);
export const CASES=Object.fromEntries(legacyOrdered.map(o=>[o.fault,{id:o.legacyCaseId,name:faultSpecs[o.fault].title,...(faultSpecs[o.fault].voltageDrop===undefined?{}:{voltageDrop:faultSpecs[o.fault].voltageDrop})}])) as Record<Fault,{id:string;name:string;voltageDrop?:number}>;
export const CAMPAIGN_ORDER=raw.campaignOrder.map(uid=>byUid.get(uid as OrderUid)!.legacySeed);
export const complaint=(fault:Fault)=>byFault.get(fault)!.complaint;
export function customerFor(seed:number):readonly [string,string,string,string]{
 const o=requireOrder(seed),customer=raw.customers[o.customerUid],vehicle=raw.vehicles[o.vehicleUid];
 return [customer.name,vehicle.name,vehicle.color,o.quote];
}
export const SKILLS=Object.keys(raw.skills).map(key=>{
 const id=key as SkillUid,skill=raw.skills[id];
 return {id,name:skill.name,desc:skill.description,cases:legacyOrdered.filter(o=>o.skillUid===id).map(o=>o.legacySeed)};
});
export function prerequisitesMet(order:OrderDefinition,completed:ReadonlySet<number>){
 return order.requiresCompleted.every(uid=>completed.has(byUid.get(uid)!.legacySeed));
}
export const familyUnlocked=(family:FamilyId,completed:ReadonlySet<number>)=>ORDER_CATALOG.some(o=>inFamily(o.fault,family)&&prerequisitesMet(o,completed));
