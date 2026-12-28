import {initialState,loadSave,type GameState} from './model';
export const PRIMARY_SAVE='contact-save-v1';
export const BACKUP_SAVE='contact-save-backup-v1';
export type SaveStorage=Pick<Storage,'getItem'|'setItem'>;
export type LoadResult={state:GameState;status:'loaded'|'new'|'recovered'|'invalid'|'unavailable';blocked:boolean};
export function readCampaign(storage:SaveStorage):LoadResult{
 try{
  const raw=storage.getItem(PRIMARY_SAVE),backup=storage.getItem(BACKUP_SAVE),p=loadSave(raw),b=loadSave(backup);
  if(p||b){
   const useBackup=!!b&&(!p||(b.saveRevision??0)>(p.saveRevision??0));
   return {state:(useBackup?b:p)!,status:useBackup?'recovered':'loaded',blocked:false};
  }
  return {state:initialState(),status:raw!==null||backup!==null?'invalid':'new',blocked:raw!==null||backup!==null};
 }catch{return {state:initialState(),status:'unavailable',blocked:false};}
}
export function browserCampaign():LoadResult{
 try{return readCampaign(window.localStorage);}catch{return {state:initialState(),status:'unavailable',blocked:false};}
}
export function writeCampaign(storage:SaveStorage,state:GameState):'saved'|'partial'|'failed'{
 const raw=JSON.stringify(state);
 if(!loadSave(raw))return 'failed';
 let count=0;
 for(const key of [BACKUP_SAVE,PRIMARY_SAVE]){
  try{storage.setItem(key,raw);if(storage.getItem(key)===raw)count++;}catch{/* one failure must not prevent the other */}
 }
 return count===2?'saved':count===1?'partial':'failed';
}
export function browserWrite(state:GameState){try{return writeCampaign(window.localStorage,state);}catch{return 'failed' as const;}}
