import {describe,it,expect} from 'vitest';
import {reduce,initialState,hasProof,hasRetest,loadSave,completedSeeds,availableOrders,type Action,type GameState} from './model';
import {SMOKE_ZONES} from './advancedModel';
import {TIMING_MODES,timingFixture,TRIM_MODES,TRIM_PIDS,trimFixture,type TimingFault,type TrimFault} from './engineEvidenceModel';
const start=(seed:number)=>reduce(initialState(seed),{type:'start',seed});
const apply=(s:GameState,...actions:Action[])=>actions.reduce(reduce,s);
const iso=(s:GameState)=>apply(s,...(s.lights?[{type:'toggleLights'} as const]:[]),{type:'clearProbes'},{type:'scopeClear'},...(s.isolated?[]:[{type:'isolate'} as const]));
const powered=(s:GameState)=>apply(s,...(s.isolated?[{type:'isolate'} as const]:[]),...(s.lights?[]:[{type:'toggleLights'} as const]));
const scopeConnect=(s:GameState)=>apply(s,{type:'scopeClear'},{type:'scopeProbe',node:'scopeReceived'},{type:'scopeProbe',node:'scopeSource'},{type:'scopeProbe',node:'scopeGround'});
function timingObserve(s:GameState,fault:TimingFault){
 for(const mode of TIMING_MODES){
  s=powered(apply(s,{type:'timingMode',mode}));s=scopeConnect(s);
  const f=timingFixture(fault,s.repaired,mode);
  s=apply(s,{type:'timingRecord',kind:'command'},{type:'timingRecord',kind:'ecuTemperature'},{type:'timingRecord',kind:'thermometer'},{type:'timingRecord',kind:'phase'});
  const wrong=reduce(s,{type:'timingRecord',kind:'event',timeDiv:2,channels:true,cursors:{spark:f.spark-3,tdc:f.tdc-3}});expect(wrong.timingRecords).toEqual(s.timingRecords);
  s=apply(s,{type:'timingRecord',kind:'event',timeDiv:2,channels:true,cursors:{spark:f.spark,tdc:f.tdc}});
  s=iso(s);s=apply(s,{type:'timingRecord',kind:'input'});
 }
 return s;
}
describe('W40 timing career',()=>{
 for(const [seed,fault,wrong] of [[23,'timingThermal','timingReference'],[24,'timingReference','timingThermal']] as const){
  it('complete exact case, require independent cursor proof, and reload/archive '+fault,()=>{
   let s=start(seed);expect(s.variant).toBe(fault);expect(hasProof(s,fault)).toBe(false);
   s=timingObserve(s,fault);expect(hasProof(s,fault)).toBe(true);expect(hasProof(s,wrong)).toBe(false);
   s=loadSave(JSON.stringify(s))!;expect(s.timingRecords).toHaveLength(12);
   s=apply(s,{type:'diagnose',fault:wrong});expect(s.phase).toBe('diagnose');
   s=apply(s,{type:'diagnose',fault},{type:'repair',fault});expect(s.phase).toBe('retest');expect(hasRetest(s)).toBe(false);
   s=timingObserve(s,fault);expect(hasRetest(s)).toBe(true);
   s=powered(s);s=apply(s,{type:'finish'});expect(s.phase).toBe('done');expect(s.xp).toBe(100);expect(s.history?.[0].timingRecords).toHaveLength(24);expect(loadSave(JSON.stringify(s))).toEqual(s);
   expect(reduce(s,{type:'finish'}).xp).toBe(100);
  });
 }
});
function trimObserve(s:GameState,adapt:boolean){
 s=powered(s);if(s.scanner&&!s.scanner.plugged)s=apply(s,{type:'scannerPlug'});if(s.scanner)s=apply(s,{type:'scannerSelect',block:'engine'});s=apply(s,{type:'takeTool'});
 for(const mode of TRIM_MODES){
  s=apply(s,{type:'trimMode',mode},{type:'trimBank',bank:'B1'});
  if(adapt)s=apply(s,{type:'trimAdapt'});
  for(const pid of TRIM_PIDS)s=apply(s,{type:'trimCapture',pid});
  s=apply(s,{type:'trimFlow'});
  for(const [red,black] of [['trimSource','trimGround'],['trimFeed','trimGround'],['trimSource','trimFeed']] as const)s=apply(s,{type:'probe',point:red},{type:'probe',point:black},{type:'measure'},{type:'clearProbes'});
 }
 s=iso(s);for(const zone of SMOKE_ZONES)s=apply(s,{type:'smokeMixture',zone});
 return s;
}
describe('W40 fuel-trim career and save compatibility',()=>{
 for(const [seed,fault,wrong] of [[9,'intakeLeak','fuelSupply'],[10,'fuelSupply','intakeLeak']] as const){
  it('requires valid PID selection, DMM pairs and independent before/after '+fault,()=>{
   let s=start(seed);expect(s.variant).toBe(fault);expect(s.trim).toBeTruthy();expect(hasProof(s,fault)).toBe(false);
   s=powered(s);s=apply(s,{type:'trimBank',bank:'B2'},{type:'trimCapture',pid:'stft'});expect(s.trim!.records.length).toBe(0);
   s=apply(s,{type:'trimBank',bank:'B1'},{type:'trimMode',mode:'warmup'},{type:'trimCapture',pid:'stft'});expect(s.trim!.records.length).toBe(0);
   s=trimObserve(s,false);expect(hasProof(s,fault)).toBe(true);expect(hasProof(s,wrong)).toBe(false);
   s=loadSave(JSON.stringify(s))!;expect(s.trim!.records.length).toBe(16);
   s=apply(s,{type:'diagnose',fault},{type:'repair',fault});expect(s.phase).toBe('retest');
   s=trimObserve(s,false);expect(hasRetest(s)).toBe(false);
   s=trimObserve(s,true);expect(hasRetest(s)).toBe(true);s=powered(s);s=apply(s,{type:'finish'});expect(s.phase).toBe('done');expect(s.history?.[0].trimRecords?.length).toBe(40);expect(loadSave(JSON.stringify(s))).toEqual(s);
  });
 }
 it('old in-progress mixture retains its original evidence, can finish legacy path and replay with new evidence',()=>{
  const {trim,scanner,...legacy}=start(9);let s=loadSave(JSON.stringify(legacy))!;expect(s.trim).toBeUndefined();expect(s.variant).toBe('intakeLeak');
  s=powered(s);s=apply(s,{type:'scanMixture',regime:'idle'},{type:'scanMixture',regime:'load'},{type:'fuelMixture'});s=iso(s);for(const zone of SMOKE_ZONES)s=apply(s,{type:'smokeMixture',zone});
  expect(hasProof(s,'intakeLeak')).toBe(true);s=apply(s,{type:'diagnose',fault:'intakeLeak'},{type:'repair',fault:'intakeLeak'});for(const zone of SMOKE_ZONES)s=apply(s,{type:'smokeMixture',zone});s=powered(s);s=apply(s,{type:'scanMixture',regime:'idle'},{type:'scanMixture',regime:'load'},{type:'fuelMixture'},{type:'finish'});
  expect(s.phase).toBe('done');expect(s.xp).toBe(100);expect(s.history?.[0].trimRecords).toBeUndefined();expect(loadSave(JSON.stringify(s))).toEqual(s);
  const replay=apply(s,{type:'practiceSetup',seed:9,ownedLamp:false,shopKnown:false},{type:'start',seed:9});expect(replay.trim).toBeTruthy();expect(replay.practice).toBe(true);
 });
 it('new timing cards are gated until mixture and signal evidence, then selectable',()=>{const s={...initialState(0),completed:[9,10,11]};expect(availableOrders(s)).not.toContain(23);expect(availableOrders({...s,completed:[9,10,11,12]})).toContain(23);});
 it('old completed 23 seeds keep XP and unlock only two new seeds',()=>{
  const old={...initialState(22),phase:'done' as const,repaired:true,xp:2300,completed:Array.from({length:23},(_,i)=>i)};
  expect(completedSeeds(old)).toHaveLength(23);expect(availableOrders(old)).toEqual([23,24]);expect(old.xp).toBe(2300);
 });
});