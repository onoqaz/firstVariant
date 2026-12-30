import {describe,it,expect} from 'vitest';
import {initialState,reduce,loadSave,hasRetest,type Action,type GameState,type Fault,type Point} from './model';
import {HARNESS_SEGMENTS,defectiveSegment,harnessReduce,harnessTone,harnessSection,harnessReady,newHarness,validHarness,type HarnessAction,type HarnessFault} from './harnessModel';
const chain=(s:GameState,...a:Action[])=>a.reduce(reduce,s);
const harness=(s:GameState,a:HarnessAction)=>reduce(s,{type:'harness',action:a});
const proof=(seed:number,fault:Fault,red:Point,black:Point)=>chain(initialState(seed),{type:'start',seed},{type:'takeTool'},{type:'toggleLights'},{type:'probe',point:red},{type:'probe',point:black},{type:'measure'},{type:'diagnose',fault},{type:'toggleLights'},{type:'clearProbes'});
describe('isolated harness location and repair',()=>{
 it('rejects repair actions before diagnosis, load off not same as isolated',()=>{
  let s=chain(initialState(3),{type:'start',seed:3});
  expect(harness(s,{type:'disconnect',node:'F1'}).harness).toBeUndefined();
  s=proof(3,'wire','fuseOut','lampPlus');
  expect(harness(s,{type:'disconnect',node:'F1'}).harness).toBeUndefined();
  s=reduce(s,{type:'isolate'});
  expect(reduce(s,{type:'repair',fault:'wire'}).phase).toBe('repair');
  s=harness(s,{type:'disconnect',node:'F1'});
  expect(reduce(s,{type:'isolate'}).isolated).toBe(true);
  expect(harness(s,{type:'transmitter',connect:true,node:'F1'}).harness?.transmitter).toBe(false);
 });
 it('different faults: direct tone does not prove low resistance; neighboring cable only weak coupling',()=>{
  expect(harnessTone('wire','X2')).toBe('signal');expect(harnessTone('wire','X3')).toBe('silent');
  expect(harnessTone('supply','X3')).toBe('signal');expect(harnessTone('supply','X4')).toBe('signal');
  expect(harnessTone('wire','N1')).toBe('weak');expect(harnessTone('supply','N1')).toBe('weak');
  expect(harnessSection('wire','s2')).toBe('open');expect(harnessSection('supply','s3')).toBe('resistive');
 });
 for(const [seed,fault,red,black] of [[3,'wire','fuseOut','lampPlus'],[1,'supply','batteryPlus','lampPlus']] as const){
  it(fault+' proves segment, requires every repair action, resumes from saved stage and earns only after powered retest',()=>{
   let s=reduce(proof(seed,fault,red,black),{type:'isolate'}),act=(a:HarnessAction)=>{s=harness(s,a);};
   const seg=HARNESS_SEGMENTS.find(q=>q.id===defectiveSegment(fault))!;
   expect(loadSave(JSON.stringify(s))).toEqual(s); // legacy version-1 mid-repair without a harness field
   act({type:'disconnect',node:'F1'});act({type:'disconnect',node:'L1'});act({type:'transmitter',connect:true,node:'F1'});
   act({type:'node',node:'N1'});act({type:'node',node:seg.a});act({type:'node',node:seg.b});
   act({type:'segment',segment:seg.id});act({type:'confirm'});expect(s.harness!.phase).toBe('locate');
   act({type:'tool',tool:'tester'});act({type:'node',node:seg.a});expect(s.harness!.probe).toBeNull(); // transmitter on
   act({type:'transmitter',connect:false});act({type:'node',node:'F1'});act({type:'node',node:'X3'});expect(s.harness!.sections).toEqual({});expect(s.harness!.probe).toBe('F1');act({type:'tool',tool:'tester'});expect(s.harness!.probe).toBe('F1');
   act({type:'node',node:'F1'});act({type:'node',node:'X1'});act({type:'tool',tool:'receiver'});act({type:'transmitter',connect:true,node:'F1'});act({type:'node',node:'F1'});act({type:'node',node:'X1'});act({type:'transmitter',connect:false});
   act({type:'segment',segment:'s0'});act({type:'confirm'});expect(s.harness!.phase).toBe('locate');
   act({type:'tool',tool:'tester'});act({type:'node',node:seg.a});act({type:'node',node:seg.b});
   act({type:'segment',segment:seg.id});act({type:'confirm'});expect(s.harness!.phase).toBe('confirmed');
   act({type:'tool',tool:'cutters'});act({type:'segment',segment:'s0'});expect(s.harness!.phase).toBe('confirmed');
   act({type:'segment',segment:seg.id});expect(s.harness!.phase).toBe('removed');
   act({type:'wire',wire:'B'});act({type:'wire',wire:'C'});expect(s.harness!.wire).toBeNull();
   act({type:'wire',wire:'A'});act({type:'tool',tool:'crimper'});act({type:'joint',joint:'left'});expect(s.harness!.phase).toBe('removed');
   act({type:'tool',tool:'stripper'});act({type:'joint',joint:'left'});act({type:'joint',joint:'left'});expect(s.harness!.worked).toEqual(['left']);
   const restored=loadSave(JSON.stringify(s));expect(restored).toEqual(s);s=restored!;
   act({type:'joint',joint:'right'});expect(s.harness!.phase).toBe('prepared');
   act({type:'tool',tool:'sleeve'});act({type:'joint',joint:'left'});act({type:'joint',joint:'right'});
   act({type:'tool',tool:'pliers'});act({type:'joint',joint:'left'});expect(s.harness!.phase).toBe('sleeved');
   for(const tool of ['crimper','heater','inspect'] as const){act({type:'tool',tool});act({type:'joint',joint:'left'});act({type:'joint',joint:'right'});}
   expect(s.harness!.phase).toBe('checked');expect(reduce(s,{type:'repair',fault}).phase).toBe('repair');
   act({type:'reconnect',node:'F1'});expect(reduce(s,{type:'isolate'}).isolated).toBe(true);
   act({type:'reconnect',node:'L1'});expect(harnessReady(s.harness)).toBe(true);expect(validHarness(s.harness,fault)).toBe(true);
   expect(s.xp).toBe(0);s=reduce(s,{type:'repair',fault});expect(s.phase).toBe('retest');
   expect(reduce(s,{type:'finish'}).xp).toBe(0);expect(hasRetest(s)).toBe(false);
   s=chain(s,{type:'isolate'},{type:'toggleLights'},{type:'probe',point:'lampPlus'},{type:'probe',point:'lampMinus'},{type:'measure'},{type:'finish'});
   expect(s.phase).toBe('done');expect(s.xp).toBe(100);expect(s.history?.[0].harness?.selected).toBe(seg.id);expect(loadSave(JSON.stringify(s))).toEqual(s);
   expect(reduce(s,{type:'finish'}).xp).toBe(100);
  });
 }
 it('malformed stage or fabricated local result cannot be loaded',()=>{
  expect(validHarness({...newHarness(),phase:'ready'},'wire')).toBe(false);
  expect(validHarness({...newHarness(),sections:{s0:'open'}},'wire')).toBe(false);
  expect(validHarness({...newHarness(),tones:{X3:'signal'}},'wire')).toBe(false);
 });
 it('wrong transmitter point and unconnected receiver never invent evidence',()=>{
  let h=newHarness();h=harnessReduce(h,'wire',{type:'disconnect',node:'F1'}).state;h=harnessReduce(h,'wire',{type:'disconnect',node:'L1'}).state;
  h=harnessReduce(h,'wire',{type:'transmitter',connect:true,node:'L1'}).state;
  h=harnessReduce(h,'wire',{type:'node',node:'X2'}).state;expect(h.tones).toEqual({});expect(h.transmitter).toBe(false);
 });
});
