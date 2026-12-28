import {describe,it,expect} from 'vitest';
import {PURCHASE_JOBS,PURCHASE_SOURCES,purchaseInitial,purchaseReduce,purchaseKnownCost,validPurchase,type PurchaseCareer,type PurchaseAction} from './purchaseCareer';
import {initialState,reduce,purchaseUnlocked,loadSave,type GameState} from './model';
const act=(s:PurchaseCareer,...actions:PurchaseAction[])=>actions.reduce(purchaseReduce,s);
function collect(s:PurchaseCareer){return PURCHASE_SOURCES.reduce((x,source)=>purchaseReduce(x,{type:'observe',source}),s);}
function complete(s:PurchaseCareer){const job=PURCHASE_JOBS[s.index];s=collect(act(s,{type:'accept'}));s=act(s,{type:'amount',value:purchaseKnownCost(job)});for(const q of job.questions)s=act(s,{type:'answer',id:q.id,option:q.correct});return act(s,{type:'decide',decision:job.decision});}
describe('read-only independent pre-purchase career M37/M42',()=>{
 it('unlock needs actual four main orders as well as XP; practice cannot earn',()=>{
  const a=initialState();expect(purchaseUnlocked(a)).toBe(false);
  const b={...a,xp:1000,completed:[0,4,17]};expect(purchaseUnlocked(b)).toBe(false);
  expect(reduce(b,{type:'purchaseCareer',action:{type:'accept'}}).purchaseCareer).toBeUndefined();
  const c={...b,completed:[0,4,17,13],xp:400};expect(purchaseUnlocked(c)).toBe(true);
  expect(purchaseUnlocked({...c,practice:true})).toBe(false);
 });
 it('requires authorized scope and individual sources before accepting conclusions',()=>{
  let s=purchaseInitial();
  expect(act(s,{type:'observe',source:'history'}).observed).toEqual([]);
  s=act(s,{type:'accept'},{type:'observe',source:'history'},{type:'observe',source:'history'});
  expect(s.observed).toEqual(['history']);
  expect(act(s,{type:'answer',id:'history',option:1}).answers).toEqual({});
  s=act(s,{type:'observe',source:'offer'},{type:'answer',id:'history',option:0});expect(s.answers).toEqual({});expect(s.message).toContain('1,609344');
  s=act(s,{type:'answer',id:'history',option:1});expect(s.answers.history).toBe(1);expect(validPurchase(s)).toBe(true);
  expect(act(s,{type:'decide',decision:'continue'}).stage).toBe('work');
 });
 it('calculates actual totals including reserve and never assigns unknown repair costs zero',()=>{
  expect(PURCHASE_JOBS.map(purchaseKnownCost)).toEqual([668000,610000,440000]);
  expect(PURCHASE_JOBS.map(j=>j.unknown)).toEqual([false,true,true]);
  let s=collect(act(purchaseInitial(),{type:'accept'}));s=act(s,{type:'amount',value:620000});expect(s.amount).toBeUndefined();
  expect(act(s,{type:'answer',id:'cost',option:2}).answers.cost).toBeUndefined();
  s=act(s,{type:'amount',value:668000});expect(s.amount).toBe(668000);expect(validPurchase(s)).toBe(true);
 });
 it('three decisions differ; complete source and calculation do not authorize wrong decision',()=>{
  let s=purchaseInitial();
  for(const job of PURCHASE_JOBS){
   s=collect(act(s,{type:'accept'}));s=act(s,{type:'amount',value:purchaseKnownCost(job)});
   for(const question of job.questions)s=act(s,{type:'answer',id:question.id,option:question.correct});
   const wrong=job.decision==='continue'?'postpone':'continue';
   const rejected=act(s,{type:'decide',decision:wrong});expect(rejected.stage).toBe('work');
   s=act(s,{type:'decide',decision:job.decision});expect(s.stage).toBe('done');expect(validPurchase(s)).toBe(true);
   if(job.id!=='P-03'){s=act(s,{type:'next'});expect(s.observed).toEqual([]);expect(s.amount).toBeUndefined();expect(validPurchase(s)).toBe(true);}
  }
  expect(s.reports.map(r=>r.decision)).toEqual(['continue','postpone','refuse']);
  expect(act(s,{type:'decide',decision:'refuse'}).reports).toHaveLength(3);
 });
 it('campaign persists work and reports, rewards once, retains them across main orders',()=>{
  let s:GameState={...initialState(13),completed:[0,4,17,13],phase:'done',xp:400,cash:6000};
  const send=(action:PurchaseAction)=>s=reduce(s,{type:'purchaseCareer',action});
  send({type:'accept'});send({type:'observe',source:'offer'});expect(loadSave(JSON.stringify(s))?.purchaseCareer?.observed).toEqual(['offer']);
  for(const source of PURCHASE_SOURCES)send({type:'observe',source});
  send({type:'amount',value:668000});for(const q of PURCHASE_JOBS[0].questions)send({type:'answer',id:q.id,option:q.correct});
  send({type:'decide',decision:'continue'});expect(s.xp).toBe(580);expect(s.cash).toBe(7800);
  send({type:'decide',decision:'continue'});expect(s.xp).toBe(580);expect(s.purchaseCareer?.reports).toHaveLength(1);
  s=reduce(s,{type:'nextOrder'});s=reduce(s,{type:'start',seed:s.seed});
  expect(s.purchaseCareer?.reports).toHaveLength(1);expect(loadSave(JSON.stringify(s))?.purchaseCareer?.reports[0].job).toBe('P-01');
  expect(loadSave(JSON.stringify({...s,purchaseCareer:{...s.purchaseCareer,index:99}}))).toBeNull();
  expect(loadSave(JSON.stringify(initialState()))?.purchaseCareer).toBeUndefined();
 });
});
