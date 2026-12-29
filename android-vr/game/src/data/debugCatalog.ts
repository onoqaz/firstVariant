import {COMPAT_JOBS} from '../compatCareer';
import {ORDER_CATALOG,orderPresentationTextUids,vehiclePresentationRecords} from './orderCatalog';
import {NPC_IDS,npcById,npcUidFor} from './worldCatalog';
import {text,type TextUid} from './texts';
import worldTexts from './text/ru.world.json';
import type {DebugCatalogPort} from '../debugSession';

/** Only currently projected owner-visible text dictionaries are editable in this sandbox.
 * Fault/skill/engine and any future non-projected texts are not a debug capability. */
export const debugCatalog:DebugCatalogPort=Object.freeze({
 orders:()=>ORDER_CATALOG.map(o=>({uid:o.uid,seed:o.legacySeed,caseId:o.legacyCaseId,customerUid:o.customerUid,vehicleUid:o.vehicleUid})),
 texts:()=>[...new Set<TextUid>([...orderPresentationTextUids(),...(Object.keys(worldTexts) as TextUid[])])].map(uid=>({uid,value:text(uid)})),
 vehicles:vehiclePresentationRecords,
 compatibility:()=>COMPAT_JOBS.map((job,index)=>({uid:job.id,index,name:job.name})),
 npcs:()=>NPC_IDS.map(id=>{const n=npcById(id);const labelTextUids=[...new Set([n.sceneTextUid,n.journalTextUid,n.dialogueTextUid,n.targetTextUid].filter((uid):uid is TextUid=>!!uid))];return {uid:npcUidFor(id),labelTextUids};})
});
