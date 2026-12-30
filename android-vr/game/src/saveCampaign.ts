import {initialState,loadSave,type GameState} from './model';
import {matchesCurrentOrder} from './data/orderCatalog';
export const PRIMARY_SAVE='contact-save-v1';
export const BACKUP_SAVE='contact-save-backup-v1';
export const WRITER_LOCK='contact-campaign-writer-v1';
export type SaveStorage=Pick<Storage,'getItem'|'setItem'>;
export type SaveSnapshot={primary:string|null;backup:string|null};
export type LoadResult={state:GameState;status:'loaded'|'new'|'recovered'|'invalid'|'unavailable';blocked:boolean;snapshot?:SaveSnapshot};
export type SaveResult='saved'|'partial'|'failed';
export type GuardedResult={status:SaveResult|'conflict'|'blocked';current:LoadResult};
export function sameSnapshot(a:SaveSnapshot|undefined,b:SaveSnapshot|undefined){return !!a&&!!b&&a.primary===b.primary&&a.backup===b.backup;}
const unavailable=():LoadResult=>({state:initialState(),status:'unavailable',blocked:false});
function rawSnapshot(storage:SaveStorage):SaveSnapshot|undefined{
 try{return {primary:storage.getItem(PRIMARY_SAVE),backup:storage.getItem(BACKUP_SAVE)};}catch{return undefined;}
}
const empty=(s:SaveSnapshot)=>s.primary===null&&s.backup===null;
// Decode only at a boundary: boot/import, unexpected raw change, or failed/partial write.
function decodeSnapshot(snapshot:SaveSnapshot|undefined):LoadResult{
 if(!snapshot)return unavailable();
 const {primary,backup}=snapshot;
 const p0=loadSave(primary),b0=primary===backup?p0:loadSave(backup);
 // Practice/debug checkpoints are not campaign saves, even if copied into a storage slot.
 const p=p0&&!p0.practice?p0:null,b=b0&&!b0.practice?b0:null;
 if(p||b){
  const useBackup=!!b&&(!p||(b.saveRevision??0)>(p.saveRevision??0));
  return {state:(useBackup?b:p)!,status:useBackup?'recovered':'loaded',blocked:false,snapshot};
 }
 return {state:initialState(),status:empty(snapshot)?'new':'invalid',blocked:!empty(snapshot),snapshot};
}
export function readCampaign(storage:SaveStorage):LoadResult{return decodeSnapshot(rawSnapshot(storage));}
export function browserCampaign():LoadResult{
 try{return readCampaign(window.localStorage);}catch{return unavailable();}
}
// Reducer output is trusted; no costly proof revalidation/JSON roundtrip.
// One canonical serialized JSON is mirrored to the existing recovery slot.
function serializeCampaign(state:GameState):string|null{
 if(state.version!==1||state.practice||state.debugActivity!==undefined||!matchesCurrentOrder(state.seed,state.variant,state.orderUid)||
    !Number.isFinite(state.xp)||state.xp<0||!Number.isFinite(state.cash)||state.cash<0)return null;
 try{const raw=JSON.stringify(state);return typeof raw==='string'?raw:null;}catch{return null;}
}
function writeRaw(storage:SaveStorage,raw:string):SaveSnapshot|undefined{
 for(const key of [BACKUP_SAVE,PRIMARY_SAVE]){
  try{storage.setItem(key,raw);}catch{/* a quota failure must not prevent the other copy */}
 }
 return rawSnapshot(storage);
}
function rawStatus(snapshot:SaveSnapshot|undefined,raw:string):SaveResult{
 if(!snapshot)return 'failed';
 const primary=snapshot.primary===raw,backup=snapshot.backup===raw;
 return primary&&backup?'saved':primary||backup?'partial':'failed';
}
export function writeCampaign(storage:SaveStorage,state:GameState):SaveResult{
 const raw=serializeCampaign(state);
 return raw===null?'failed':rawStatus(writeRaw(storage,raw),raw);
}
// Compare both raw slots, not merely a counter. Web Locks remains the primary
// ownership mechanism; the raw guard also protects ordered stale writes when
// locks are unavailable (localStorage cannot make simultaneous writers atomic).
// App supplies the blocked status associated with its last trusted snapshot.
// For existing callers without that cursor flag, decode once at the boundary.
export function guardedCampaignWrite(storage:SaveStorage,expected:SaveSnapshot|undefined,state:GameState,replace=false,knownBlocked?:boolean):GuardedResult{
 const before=rawSnapshot(storage);
 if(!before)return {status:'failed',current:unavailable()};
 if(!sameSnapshot(expected,before)&&!(expected===undefined&&empty(before)))return {status:'conflict',current:decodeSnapshot(before)};
 const blocked=knownBlocked??decodeSnapshot(before).blocked;
 if(blocked&&!replace)return {status:'blocked',current:decodeSnapshot(before)};
 const raw=serializeCampaign(state);
 if(raw===null)return {status:'failed',current:decodeSnapshot(before)};
 const after=writeRaw(storage,raw);
 if(!after)return {status:'failed',current:unavailable()};
 // A foreign write can have the same revision, so compare exact bytes.
 if((after.primary!==raw&&after.primary!==before.primary)||(after.backup!==raw&&after.backup!==before.backup))return {status:'conflict',current:decodeSnapshot(after)};
 const status=rawStatus(after,raw);
 // Exact readback of our generated JSON verifies presence/readability without
 // reparsing it. This is the only ordinary successful write path.
 if(status==='saved')return {status,current:{state,status:'loaded',blocked:false,snapshot:after}};
 // Rare partial/failure: decode the existing winner once, retaining backup
 // and revision semantics instead of claiming a stale or unreadable copy saved.
 const current=decodeSnapshot(after);
 if(status==='partial'&&(current.status==='recovered'?after.backup:current.status==='loaded'?after.primary:null)!==raw)return {status:'conflict',current};
 return {status,current};
}
export function browserGuardedWrite(expected:SaveSnapshot|undefined,state:GameState,replace=false,knownBlocked?:boolean):GuardedResult{
 try{return guardedCampaignWrite(window.localStorage,expected,state,replace,knownBlocked);}catch{return {status:'failed',current:unavailable()};}
}
export function supportsWriterLock(){try{return typeof navigator!=='undefined'&&!!navigator.locks&&typeof navigator.locks.request==='function';}catch{return false;}}
