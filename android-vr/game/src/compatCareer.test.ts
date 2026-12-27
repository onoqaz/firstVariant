import {describe,it,expect} from 'vitest';
import {COMPAT_JOBS,TESTS,compatInitial,compatReduce,compatPassport,compatCost,validCompat,type CompatCareer,type CompatAction} from './compatCareer';
import {initialState,reduce,loadSave,compatUnlocked,type GameState} from './model';
const apply=(s:CompatCareer,...actions:CompatAction[])=>actions.reduce(compatReduce,s);
const checkAll=(s:CompatCareer)=>TESTS.reduce((x,t)=>compatReduce(x,{type:'test',test:t}),s);
describe('M40/41 engineering compatibility career',()=>{
 it('gates on both progression and XP, not practice',()=>{
  const low=initialState();expect(compatUnlocked(low)).toBe(false);
  expect(reduce(low,{type:'compatCareer',action:{type:'accept'}}).compatCareer).toBeUndefined();
  expect(compatUnlocked({...low,xp:3000,seed:10,phase:'done'})).toBe(false);
  expect(compatUnlocked({...low,xp:1999,seed:20,phase:'done'})).toBe(false);
  expect(compatUnlocked({...low,xp:2000,seed:19,phase:'done',practice:true})).toBe(false);
  expect(compatUnlocked({...low,xp:2000,seed:19,phase:'done'})).toBe(true);
 });
 it('compares the full price and rejects a nonmatching 24 V or peak rating',()=>{
  const j=COMPAT_JOBS[0],original=j.parts[0],donor=j.parts[1],wrongVoltage=j.parts[2],wrongPeak=j.parts[3];
  expect(compatCost(original)).toBe(2600);expect(compatCost(donor)).toBe(1200);
  expect(compatPassport(j,donor,'none').every(x=>x.pass)).toBe(true);
  for(const c of [wrongVoltage,wrongPeak]){
   let s=apply(compatInitial(),{type:'accept'},{type:'select',id:c.id},{type:'review'},{type:'test',test:'nominal'});
   expect(s.passport.some(x=>!x.pass)).toBe(true);expect(s.tests).toHaveLength(0);
  }
 });
 it('does not award an over-budget or worn but document-compatible part',()=>{
  let s=apply(compatInitial(),{type:'accept'},{type:'select',id:'T-01'},{type:'method',value:'direct'},{type:'review'});
  s=checkAll(s);expect(s.tests.every(t=>t.pass)).toBe(true);expect(compatReduce(s,{type:'submit'}).stage).toBe('work');
  s=apply(s,{type:'select',id:'S-17U'},{type:'method',value:'direct'},{type:'review'});
  s=checkAll(s);expect(s.tests.find(t=>t.test==='cycles')?.pass).toBe(false);expect(compatReduce(s,{type:'submit'}).stage).toBe('work');
 });
 for(const [index,id,setup,method] of [[0,'S-17','none','direct'],[1,'L-31','catalog','adapter'],[2,'V-44','catalog','functional'],[3,'KIT-6','kit','design']] as const){
  it('requires passport, correct method, four tests and exact configuration '+id,()=>{
   let s=apply(compatInitial(index),{type:'accept'},{type:'select',id},{type:'method',value:method});
   expect(compatReduce(s,{type:'submit'}).stage).toBe('work');
   if(setup!=='none'){s=apply(s,{type:'review'},{type:'test',test:'nominal'});expect(s.tests).toHaveLength(0);s=apply(s,{type:'setup',value:setup});}
   s=apply(s,{type:'review'},{type:'test',test:'nominal'});expect(compatReduce(s,{type:'submit'}).stage).toBe('work');
   s=apply(s,{type:'setup',value:setup});expect(s.tests).toHaveLength(0);expect(s.passport).toHaveLength(0);
   s=checkAll(compatReduce(s,{type:'review'}));expect(s.tests.every(t=>t.pass)).toBe(true);
   s=compatReduce(s,{type:'method',value:method==='direct'?'adapter':'direct'});expect(compatReduce(s,{type:'submit'}).stage).toBe('work');
   s=apply(s,{type:'method',value:method},{type:'submit'});expect(s.stage).toBe('done');expect(s.reports[0]?.candidate).toBe(id);
   expect(compatReduce(s,{type:'submit'}).reports).toHaveLength(1);
  });
 }
 it('requires documented scope review for refusal, offers no parts/tests',()=>{
  let s=apply(compatInitial(4),{type:'accept'},{type:'refer'});expect(s.stage).toBe('work');
  s=apply(s,{type:'test',test:'nominal'},{type:'review'},{type:'refer'});expect(s.stage).toBe('done');expect(s.reports[0]?.result).toBe('referred');expect(s.reports[0]?.tests).toEqual([]);
 });
 it('campaign retains reports and rewards once, old saves still load',()=>{
  let s:GameState={...initialState(20),phase:'done',xp:2100};
  const actions:CompatAction[]=[{type:'accept'},{type:'select',id:'S-17'},{type:'method',value:'direct'},{type:'review'},...TESTS.map(test=>({type:'test' as const,test})),{type:'submit'}];
  for(const action of actions)s=reduce(s,{type:'compatCareer',action});
  expect(s.xp).toBe(2280);expect(s.compatCareer?.reports).toHaveLength(1);expect(validCompat(s.compatCareer)).toBe(true);
  s=reduce(s,{type:'compatCareer',action:{type:'submit'}});expect(s.xp).toBe(2280);
  expect(loadSave(JSON.stringify(s))?.compatCareer?.reports.length).toBe(1);
  expect(loadSave(JSON.stringify({...s,compatCareer:{...s.compatCareer,index:95}}))).toBeNull();
  expect(loadSave(JSON.stringify(initialState()))?.compatCareer).toBeUndefined();
 });
});
