import {describe,it,expect} from 'vitest';
import {initialState,reduce,hasProof,hasRetest,loadSave,meterReading,availableOrders,type GameState,type Action,type Point} from './model';
import {ntcFixture,TEMPS,validNtcRecords,type NtcFault} from './ntcModel';
const act=(s:GameState,...a:Action[])=>a.reduce(reduce,s);
const start=(seed:number)=>reduce(initialState(seed),{type:'start',seed});
const sample=(s:GameState,mode:'V'|'ohm',red:Point,black:Point)=>act(s,{type:'mode',mode},{type:'probe',point:red},{type:'probe',point:black},{type:'measure'},{type:'clearProbes'});
function powered(s:GameState){
 for(const temp of TEMPS){s=act(s,{type:'ntcTemp',temp},{type:'ntcRecord',kind:'thermometer'},{type:'ntcRecord',kind:'scan'});for(const p of ['ntcSupply','ntcInput','ntcReturn'] as const)s=sample(s,'V',p,'ntcGround');}return s;
}
function resistance(s:GameState){for(const temp of TEMPS){s=act(s,{type:'ntcTemp',temp});s=sample(s,'ohm','ntcPin2','ntcPin1');}return s;}
describe('ECT: physical divider and independent diagnosis',()=>{
 it('NTC monotonic and biased vs return: both report colder, only return has drop, both normal after',()=>{
  expect(ntcFixture('ntcBias',false,20)).toMatchObject({source:5,resistance:4980,signal:3.33,return:0});
  expect(ntcFixture('ntcReturn',false,80)).toMatchObject({source:5,resistance:330,signal:1.74,return:1.31});
  for(const fault of ['ntcBias','ntcReturn'] as const)for(const temp of TEMPS){expect(ntcFixture(fault,false,temp).scan).toBeLessThan(temp);expect(ntcFixture(fault,true,temp).scan).toBe(temp);}
 });
 it('powered or connected ohm rejected, independent scan requires power, polarity sign only for voltage',()=>{
  let s=act(start(21),{type:'takeTool'},{type:'ntcRecord',kind:'scan'},{type:'toggleLights'},{type:'mode',mode:'ohm'},{type:'probe',point:'ntcPin1'},{type:'probe',point:'ntcPin2'},{type:'measure'});expect(meterReading(s)).toBeNull();expect(s.ntc).toHaveLength(0);
  s=act(s,{type:'clearProbes'},{type:'ntcUnplug'});expect(s.ntcUnplugged).toBe(false);
  s=act(s,{type:'mode',mode:'V'},{type:'probe',point:'ntcGround'},{type:'probe',point:'ntcInput'});expect(meterReading(s)?.value).toBe(-3.33);
  s=act(s,{type:'clearProbes'},{type:'toggleLights'},{type:'isolate'},{type:'mode',mode:'ohm'},{type:'probe',point:'ntcPin1'},{type:'probe',point:'ntcPin2'});expect(meterReading(s)).toBeNull();
  s=act(s,{type:'clearProbes'},{type:'ntcUnplug'},{type:'isolate'});expect(s.isolated).toBe(true);expect(s.ntcUnplugged).toBe(true);
  s=act(s,{type:'mode',mode:'ohm'},{type:'probe',point:'ntcPin1'},{type:'probe',point:'ntcPin2'});expect(meterReading(s)).toEqual({value:4980,unit:'Ω'});
 });
 for(const [seed,fault,wrong] of [[21,'ntcBias','ntcReturn'],[22,'ntcReturn','ntcBias']] as const)it(fault+' full proof, secure sequence, retest, archive, save',()=>{
  let s=powered(act(start(seed),{type:'takeTool'},{type:'toggleLights'}));expect(s.ntc).toHaveLength(10);expect(hasProof(s,fault)).toBe(false);
  s=act(s,{type:'toggleLights'},{type:'isolate'},{type:'ntcUnplug'});s=resistance(s);expect(hasProof(s,fault)).toBe(true);expect(hasProof(s,wrong)).toBe(false);
  expect(loadSave(JSON.stringify(s))).toEqual(s);expect(validNtcRecords([...s.ntc!,s.ntc![0]],fault)).toBe(false);
  expect(reduce(s,{type:'diagnose',fault:wrong}).phase).toBe('diagnose');
  s=act(s,{type:'diagnose',fault},{type:'repair',fault});expect(s.phase).toBe('retest');expect(hasRetest(s)).toBe(false);
  s=resistance(s);s=act(s,{type:'ntcUnplug'},{type:'isolate'},{type:'toggleLights'});s=powered(s);expect(hasRetest(s)).toBe(true);expect(s.xp).toBe(0);
  s=reduce(s,{type:'finish'});expect(s.phase).toBe('done');expect(s.xp).toBe(100);expect(s.history?.[0].ntc).toHaveLength(24);expect(loadSave(JSON.stringify(s))).toEqual(s);
 });
 it('old finished campaign preserves 21 IDs and XP; new seeds remain uncompleted',()=>{
  const old={...initialState(20),phase:'done' as const,xp:2100,completed:Array.from({length:21},(_,i)=>i)};
  const loaded=loadSave(JSON.stringify(old))!;expect(availableOrders(loaded)).toEqual([21,22,23,24]);expect(loaded.xp).toBe(2100);
 });
});
