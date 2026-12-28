import {describe,it,expect} from 'vitest';
import {readCampaign,writeCampaign,guardedCampaignWrite,sameSnapshot,PRIMARY_SAVE,BACKUP_SAVE,type SaveStorage} from './saveCampaign';
import {initialState,reduce} from './model';
function disk(){const values=new Map<string,string>();const store:SaveStorage={getItem:k=>values.get(k)??null,setItem:(k,v)=>{values.set(k,v);}};return {values,store};}
describe('durable campaign saves',()=>{
 it('both copies hold a complete recovered checkpoint synchronously',()=>{
  const {values,store}=disk(),s={...reduce(initialState(),{type:'recoverIntro'}),saveRevision:1};
  expect(writeCampaign(store,s)).toBe('saved');expect(values.get(PRIMARY_SAVE)).toBe(values.get(BACKUP_SAVE));
  expect(readCampaign(store).state).toEqual(s);
  values.set(PRIMARY_SAVE,'{broken');expect(readCampaign(store).status).toBe('recovered');expect(readCampaign(store).state.xp).toBe(400);
 });
 it('newest valid backup wins after interrupted write',()=>{
  const {values,store}=disk(),s={...initialState(),saveRevision:1};
  writeCampaign(store,s);const next={...reduce(s,{type:'recoverIntro'}),saveRevision:2};
  values.set(BACKUP_SAVE,JSON.stringify(next));expect(readCampaign(store).state.xp).toBe(400);
 });
 it('invalid existing data is distinguished from truly new profile',()=>{
  const {values,store}=disk();expect(readCampaign(store).status).toBe('new');
  values.set(PRIMARY_SAVE,'bad');expect(readCampaign(store).blocked).toBe(true);expect(values.get(PRIMARY_SAVE)).toBe('bad');
 });
 it('storage failure is visible; partial storage retains checkpoint',()=>{
  const {values,store}=disk();const partial={...store,setItem:(k:string,v:string)=>{if(k===PRIMARY_SAVE)throw Error('quota');values.set(k,v);}};
  const s={...reduce(initialState(),{type:'recoverIntro'}),saveRevision:1};
  expect(writeCampaign(partial,s)).toBe('partial');expect(readCampaign(partial).state.xp).toBe(400);
  expect(writeCampaign({...store,setItem:()=>{throw Error('blocked');}},s)).toBe('failed');
 });
});
describe('stale writer guards compare both copies',()=>{
 it('cannot overwrite newer progress or a same-revision differing copy',()=>{
  const {values,store}=disk(),fresh=readCampaign(store),a={...reduce(initialState(),{type:'recoverIntro'}),saveRevision:1};
  expect(guardedCampaignWrite(store,fresh.snapshot,a).status).toBe('saved');
  expect(guardedCampaignWrite(store,fresh.snapshot,{...initialState(),saveRevision:1}).status).toBe('conflict');
  expect(readCampaign(store).state.xp).toBe(400);
  const snapshot=readCampaign(store).snapshot;
  values.set(BACKUP_SAVE,JSON.stringify({...a,cash:5999}));expect(sameSnapshot(snapshot,readCampaign(store).snapshot)).toBe(false);
  expect(guardedCampaignWrite(store,snapshot,{...a,saveRevision:2}).status).toBe('conflict');
 });
 it('explicit reset and import still reject an old tab and preserve monotonic current save',()=>{
  const {store}=disk(),a={...reduce(initialState(),{type:'recoverIntro'}),saveRevision:1};
  writeCampaign(store,a);const old=readCampaign(store);
  const reset={...initialState(),saveRevision:2};expect(guardedCampaignWrite(store,old.snapshot,reset,true).status).toBe('saved');
  expect(guardedCampaignWrite(store,old.snapshot,{...a,saveRevision:3},true).status).toBe('conflict');
  const clean=readCampaign(store);expect(guardedCampaignWrite(store,clean.snapshot,{...a,saveRevision:3},true).status).toBe('saved');
  expect(guardedCampaignWrite(store,clean.snapshot,{...reset,saveRevision:3}).status).toBe('conflict');
  expect(readCampaign(store).state.xp).toBe(400);
 });
 it('preserves unreadable existing bytes until explicit replacement, heals corrupt primary with valid backup',()=>{
  const {values,store}=disk();values.set(PRIMARY_SAVE,'broken');const invalid=readCampaign(store);
  const state={...reduce(initialState(),{type:'recoverIntro'}),saveRevision:1};
  expect(guardedCampaignWrite(store,invalid.snapshot,state).status).toBe('blocked');expect(values.get(PRIMARY_SAVE)).toBe('broken');
  expect(guardedCampaignWrite(store,invalid.snapshot,state,true).status).toBe('saved');
  values.set(PRIMARY_SAVE,'bad');const recovered=readCampaign(store);
  expect(recovered.status).toBe('recovered');expect(guardedCampaignWrite(store,recovered.snapshot,{...state,saveRevision:2}).status).toBe('saved');
 });
 it('checks a partial save result, and detects races that replace the written bytes',()=>{
  const {values,store}=disk();const current=readCampaign(store);
  const state={...reduce(initialState(),{type:'recoverIntro'}),saveRevision:1};
  const partial={...store,setItem:(k:string,v:string)=>{if(k===PRIMARY_SAVE)throw Error('quota');values.set(k,v);}};
  expect(guardedCampaignWrite(partial,current.snapshot,state).status).toBe('partial');
  const loaded=readCampaign(store);expect(loaded.state.xp).toBe(400);
  const race={...store,setItem:(k:string,v:string)=>{values.set(k,v);if(k===PRIMARY_SAVE){values.set(PRIMARY_SAVE,JSON.stringify({...state,saveRevision:3}));values.set(BACKUP_SAVE,JSON.stringify({...state,saveRevision:3}));}}};
  expect(guardedCampaignWrite(race,loaded.snapshot,{...state,saveRevision:2}).status).toBe('conflict');
 });
});
