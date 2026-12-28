import {describe,it,expect} from 'vitest';
import {newDoorWork,addDoorTrace,traceReady,connectorReduce,connectorOpen,connectorReady,validDoorWork,type ConnectorAction} from './doorWork';
import {initialState,reduce,loadSave,hasProof,type GameState} from './model';
describe('repeatable fault, isolated X2 and secondary lock',()=>{
 it('trace requires actual A/B/A values in order; can be healthy in all positions; saved previous cases are not forced into new minigame',()=>{
  let w=newDoorWork();w=addDoorTrace(w,'B',0,false,'doorHarness');expect(w.before).toHaveLength(0);
  w=addDoorTrace(w,'A',12.4,false,'doorHarness');w=addDoorTrace(w,'A',12.4,false,'doorHarness');expect(w.before).toHaveLength(1);
  w=addDoorTrace(w,'B',12.4,false,'doorHarness');expect(w.before).toHaveLength(1);
  w=addDoorTrace(w,'B',0,false,'doorHarness');w=addDoorTrace(w,'A',12.4,false,'doorHarness');expect(traceReady(w,false)).toBe(true);expect(validDoorWork(w,'doorHarness')).toBe(true);
  let healthy=newDoorWork();for(const pos of ['A','B','A'] as const)healthy=addDoorTrace(healthy,pos,12.4,false,'windowJam');
  expect(traceReady(healthy,false)).toBe(true);expect(validDoorWork(healthy,'windowJam')).toBe(true);
  const old=initialState(17);delete old.doorWork;expect(loadSave(JSON.stringify(old))).toEqual(old);
 });
 it('independent continuity both contacts and both positions, reject wrong extraction, fit, tools and incomplete restoration',()=>{
  let c=newDoorWork().connector;let pos:'A'|'B'='A';const act=(a:ConnectorAction)=>{c=connectorReduce(c,a,pos).state;};
  act({type:'unplug'});expect(connectorOpen(c)).toBe(true);
  act({type:'confirm',pin:'1'});expect(c.stage).toBe('unplugged');
  act({type:'probe',point:'1-front'});act({type:'probe',point:'2-rear'});expect(c.readings).toEqual({});
  const test=()=>{for(const p of ['A','B'] as const){pos=p;for(const pin of ['1','2'] as const){act({type:'probe',point:`${pin}-front`});act({type:'probe',point:`${pin}-rear`});}}};test();
  expect(c.readings).toEqual({'1-A':'closed','1-B':'OL','2-A':'closed','2-B':'closed'});
  act({type:'confirm',pin:'2'});expect(c.stage).toBe('unplugged');act({type:'confirm',pin:'1'});act({type:'lock'});
  act({type:'tool',tool:'pick'});act({type:'pin',pin:'1'});expect(c.stage).toBe('unlocked');
  act({type:'tool',tool:'extractor'});act({type:'pin',pin:'2'});expect(c.stage).toBe('unlocked');act({type:'pin',pin:'1'});
  act({type:'part',part:'B'});expect(c.part).toBe(null);act({type:'part',part:'A'});act({type:'tool',tool:'stripper'});act({type:'wire'});
  act({type:'tool',tool:'pliers'});act({type:'wire'});expect(c.stage).toBe('prepared');act({type:'tool',tool:'crimper'});act({type:'wire'});act({type:'tool',tool:'inspect'});act({type:'wire'});
  act({type:'pin',pin:'2'});expect(c.stage).toBe('inspected');act({type:'pin',pin:'1'});act({type:'pull'});act({type:'lock'});expect(c.stage).toBe('retained');
  act({type:'tool',tool:'tester'});test();expect(c.afterReadings).toEqual({'1-A':'closed','1-B':'closed','2-A':'closed','2-B':'closed'});
  act({type:'lock'});act({type:'replug'});expect(connectorReady(c)).toBe(true);expect(connectorOpen(c)).toBe(false);
  expect(validDoorWork({...newDoorWork(),connector:c},'doorHarness')).toBe(true);
  expect(validDoorWork({...newDoorWork(),connector:{...c,afterReadings:{}}},'doorHarness')).toBe(false);
 });
 it('requires actual proof and isolation for the connector reducer and validates a repair checkpoint',()=>{
  let s=initialState(17);s=reduce(s,{type:'start',seed:17});
  expect(reduce(s,{type:'connector',action:{type:'unplug'}}).doorWork?.connector.stage).toBe('closed');
  s={...s,doorWork:{...newDoorWork(),before:[{position:'A',voltage:12.4},{position:'B',voltage:0},{position:'A',voltage:12.4}]},body:[
   {kind:'voltage',position:'A',value:12.4,afterRepair:false},{kind:'current',position:'A',value:4,afterRepair:false},{kind:'motion',position:'A',value:1,afterRepair:false},
   {kind:'voltage',position:'B',value:0,afterRepair:false},{kind:'current',position:'B',value:0,afterRepair:false},{kind:'motion',position:'B',value:0,afterRepair:false},{kind:'guide',position:'B',value:100,afterRepair:false}]};
  const incomplete={...s,doorWork:newDoorWork()};expect(hasProof(incomplete,'doorHarness')).toBe(false);expect(reduce(incomplete,{type:'diagnose',fault:'doorHarness'}).message).toContain('повторяемости');expect(hasProof(s,'doorHarness')).toBe(true);s=reduce(s,{type:'diagnose',fault:'doorHarness'});
  expect(reduce(s,{type:'connector',action:{type:'unplug'}}).doorWork?.connector.stage).toBe('closed');
  s=reduce(s,{type:'isolate'});s=reduce(s,{type:'connector',action:{type:'unplug'}});
  expect(loadSave(JSON.stringify(s))).toEqual(s);expect(reduce(s,{type:'isolate'}).isolated).toBe(true);
  s=reduce(s,{type:'connector',action:{type:'probe',point:'1-front'}});expect(s.doorWork?.connector.probe).toBe('1-front');
  s=reduce(s,{type:'bodyPosition',position:'B'});expect(s.doorWork?.connector.probe).toBeNull();
  expect(loadSave(JSON.stringify({...s,isolated:false}))).toBeNull();
  expect(reduce(s,{type:'repair',fault:'doorHarness'}).phase).toBe('repair');
 });
});