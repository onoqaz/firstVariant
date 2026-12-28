import {describe,it,expect} from 'vitest';
import {readCampaign,writeCampaign,PRIMARY_SAVE,BACKUP_SAVE,type SaveStorage} from './saveCampaign';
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