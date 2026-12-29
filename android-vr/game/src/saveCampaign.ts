import {initialState,loadSave,type GameState} from './model';
export const PRIMARY_SAVE='contact-save-v1';
export const BACKUP_SAVE='contact-save-backup-v1';
export const WRITER_LOCK='contact-campaign-writer-v1';
export type SaveStorage=Pick<Storage,'getItem'|'setItem'>;
export type SaveSnapshot={primary:string|null;backup:string|null};
export type LoadResult={state:GameState;status:'loaded'|'new'|'recovered'|'invalid'|'unavailable';blocked:boolean;snapshot?:SaveSnapshot};
export type SaveResult='saved'|'partial'|'failed';
export type GuardedResult={status:SaveResult|'conflict'|'blocked';current:LoadResult};
export function sameSnapshot(a:SaveSnapshot|undefined,b:SaveSnapshot|undefined){return !!a&&!!b&&a.primary===b.primary&&a.backup===b.backup;}
export function readCampaign(storage:SaveStorage):LoadResult{
 try{
  const raw=storage.getItem(PRIMARY_SAVE),backup=storage.getItem(BACKUP_SAVE),snapshot={primary:raw,backup};
  const p0=loadSave(raw),b0=raw===backup?p0:loadSave(backup);
  // Practice/debug checkpoints are not campaign saves, even if copied into a storage slot.
  const p=p0&&!p0.practice?p0:null,b=b0&&!b0.practice?b0:null;
  if(p||b){
   const useBackup=!!b&&(!p||(b.saveRevision??0)>(p.saveRevision??0));
   return {state:(useBackup?b:p)!,status:useBackup?'recovered':'loaded',blocked:false,snapshot};
  }
  return {state:initialState(),status:raw!==null||backup!==null?'invalid':'new',blocked:raw!==null||backup!==null,snapshot};
 }catch{return {state:initialState(),status:'unavailable',blocked:false};}
}
export function browserCampaign():LoadResult{
 try{return readCampaign(window.localStorage);}catch{return {state:initialState(),status:'unavailable',blocked:false};}
}
export function writeCampaign(storage:SaveStorage,state:GameState):SaveResult{
 if(state.practice)return 'failed';
 const raw=JSON.stringify(state);
 if(!loadSave(raw))return 'failed';
 let count=0;
 for(const key of [BACKUP_SAVE,PRIMARY_SAVE]){
  try{storage.setItem(key,raw);if(storage.getItem(key)===raw)count++;}catch{/* one failure must not prevent the other */}
 }
 return count===2?'saved':count===1?'partial':'failed';
}
// Compare both raw slots, not merely a counter. A legacy same-revision write or a reset/import also invalidates an old tab.
// Web Locks provides exclusive writers on supported origins; this guard additionally protects ordered stale writes
// on unsupported origins. localStorage alone cannot make genuinely simultaneous writers atomic.
export function guardedCampaignWrite(storage:SaveStorage,expected:SaveSnapshot|undefined,state:GameState,replace=false):GuardedResult{
 const existing=readCampaign(storage);
 if(existing.status==='unavailable')return {status:'failed',current:existing};
 if(!sameSnapshot(expected,existing.snapshot)&&!(expected===undefined&&existing.status==='new'))return {status:'conflict',current:existing};
 if(existing.blocked&&!replace)return {status:'blocked',current:existing};
 const status=writeCampaign(storage,state),current=readCampaign(storage);
 if(status!=='failed'&&JSON.stringify(current.state)!==JSON.stringify(JSON.parse(JSON.stringify(state))))return {status:'conflict',current};
 return {status,current};
}
export function browserGuardedWrite(expected:SaveSnapshot|undefined,state:GameState,replace=false):GuardedResult{
 try{return guardedCampaignWrite(window.localStorage,expected,state,replace);}catch{return {status:'failed',current:{state:initialState(),status:'unavailable',blocked:false}};}
}
export function supportsWriterLock(){try{return typeof navigator!=='undefined'&&!!navigator.locks&&typeof navigator.locks.request==='function';}catch{return false;}}
