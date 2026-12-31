// Plain data components + pure selectors. The current renderer is an adapter,
// not the owner of coordinates, labels or customer state. No ECS framework.
import npcRows from './entities/npcs.json';
import placeRows from './entities/places.json';
import toolRows from './entities/tools.json';
import objectRows from './entities/worldObjects.json';
import npcAliases from './entities/legacy/npcAliases.json';
import {text,type TextUid} from './texts';
import type {NpcAppearanceId} from '../NpcVisual';
export type NpcId=keyof typeof npcAliases;
export const NPC_IDS=Object.keys(npcAliases) as NpcId[];
export type NpcUid=keyof typeof npcRows;
export type PlaceUid=keyof typeof placeRows;
type ObjectUid=keyof typeof objectRows;
type ObjectSlug<U>=U extends `world.object.${infer S}`?S:never;
type WorldObjectId=ObjectSlug<ObjectUid>;
type Visual={x:number;z:number;color:string;capColor:string;rotatingClearance:boolean};
type NpcSpec=Readonly<{placeUid:PlaceUid;appearance:NpcAppearanceId;journalTextUid:TextUid;sceneTextUid:TextUid;dialogueTextUid?:TextUid;targetTextUid?:TextUid;visual?:Readonly<Visual>}>;
const npcs=npcRows as unknown as Record<NpcUid,NpcSpec>;
const roles=npcAliases as unknown as Record<NpcId,NpcUid>;
export const npcById=(id:NpcId)=>npcs[roles[id]];
export const masterAnchor=npcRows['npc.master'].fixedAnchor;
export const orderBoardAnchor=objectRows['world.object.notice'].fixedAnchor;
export const cafeAdapterAnchor=objectRows['world.object.cafeAdapter'].fixedAnchor;
export const sandboxVehicleAnchor=objectRows['world.object.sandboxVehicle'].fixedAnchor;
export const benchAnchor=objectRows['world.object.bench'].fixedAnchor;
export const advancedLabAnchor=objectRows['world.object.advancedLab'].fixedAnchor;
export const tuningDeskAnchor=objectRows['world.object.tuningDesk'].fixedAnchor;
export const compatBenchAnchor=objectRows['world.object.compatBench'].fixedAnchor;
export const donorAnchors={donorUsed:objectRows['world.object.donorUsed'].fixedAnchor,donor24:objectRows['world.object.donorTwentyFour'].fixedAnchor,donorNew:objectRows['world.object.donorNew'].fixedAnchor,donorRevision:objectRows['world.object.donorRevision'].fixedAnchor} as const;
export const npcUidFor=(id:NpcId)=>roles[id];
export type NpcLabelRole='journal'|'scene'|'dialogue'|'target';
export type TextReadPort=(uid:TextUid)=>string;
export function createWorldProjection(readText:TextReadPort){
 function npcLabel(id:NpcId,role:NpcLabelRole):string{
  const row=npcById(id);
  const uid=role==='journal'?row.journalTextUid:role==='scene'?row.sceneTextUid:role==='dialogue'?row.dialogueTextUid:row.targetTextUid;
  if(!uid)throw new RangeError('NPC label role missing: '+id+'/'+role);
  return readText(uid);
 }
 const clientLabel=(name:string)=>name+readText('text.role.client.suffix');
 const buyerLabel=(name:string)=>name+readText('text.role.buyer.suffix');
 const placeLabel=(uid:PlaceUid)=>readText(placeRows[uid].nameTextUid as TextUid);
 function worldObjectLabel(id:WorldObjectId,role:'scene'|'dialogue'){
  const row=objectRows[('world.object.'+id) as ObjectUid];
  return readText((role==='scene'?row.sceneTextUid:row.dialogueTextUid) as TextUid);
 }
 const multimeterLabel=(role:'name'|'interaction')=>readText((role==='name'?multimeter.nameTextUid:multimeter.interactionTextUid) as TextUid);
 const npcSceneRecords=()=>NPC_IDS.flatMap(id=>{
  const row=npcById(id),visual=row.visual;
  return visual?[{id,uid:npcUidFor(id),placeUid:row.placeUid,appearance:row.appearance,label:npcLabel(id,'scene'),...visual}]:[];
 });
 return {npcLabel,clientLabel,buyerLabel,placeLabel,worldObjectLabel,multimeterLabel,npcSceneRecords};
}
export const multimeter=toolRows['tool.multimeter'];
export const {npcLabel,clientLabel,buyerLabel,placeLabel,worldObjectLabel,multimeterLabel,npcSceneRecords}=createWorldProjection(text);
const clearances=NPC_IDS.flatMap(id=>{const row=npcById(id).visual;return row?.rotatingClearance?[[row.x,row.z] as const]:[];});
export const rotatingNpcClearance=()=>clearances;
