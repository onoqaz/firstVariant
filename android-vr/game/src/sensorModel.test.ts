import {SENSOR_POINTS} from './instrument';
import {describe,it,expect} from 'vitest';
import {SENSOR_KINDS,SENSOR_MODES,sensorFixture,sensorProof} from './sensorModel';
import {initialState,reduce,hasProof,hasRetest,loadSave,type GameState} from './model';
const observe=(s:GameState,mode:'A'|'B')=>{s=reduce(s,{type:'sensorMode',mode});s=reduce(s,{type:'sensorRecord',kind:'scan'});if(!s.tool)s=reduce(s,{type:'takeTool'});for(const point of Object.values(SENSOR_POINTS).flat()){s=reduce(s,{type:'mode',mode:'V'});s=reduce(s,{type:'probe',point});s=reduce(s,{type:'probe',point:'batteryMinus'});s=reduce(s,{type:'measure'});s=reduce(s,{type:'clearProbes'});}return s;};
describe('M21 / M27 sensor evidence',()=>{
 it('same observed A value but contrasting upstream and B branches',()=>{
  for(const mode of SENSOR_MODES){const a=sensorFixture('sensorSignal',false,mode),b=sensorFixture('sharedReference',false,mode);expect(a.scan[0]).toBe(b.scan[0]);expect(a.reference).toEqual([5,5,5]);expect(b.reference).toEqual([5,2.5,2.5]);expect(a.signalA[0]).not.toBe(a.signalA[1]);expect(b.signalA[0]).toBe(b.signalA[1]);expect(a.scan[1]).not.toBe(b.scan[1]);}
 });
 for(const [seed,fault,wrong] of [[19,'sensorSignal','sharedReference'],[20,'sharedReference','sensorSignal']] as const){
  it('requires all groups in both modes, isolation and retest '+fault,()=>{
   let s=reduce(initialState(seed),{type:'start',seed});
   expect(reduce(s,{type:'sensorRecord',kind:'scan'}).sensor).toHaveLength(0);
   s=reduce(s,{type:'sensorDefer'});expect(s.phase).toBe('diagnose');expect(s.xp).toBe(0);expect(s.hints).toBe(0);
   s=reduce(s,{type:'toggleLights'});s=reduce(s,{type:'sensorRecord',kind:'scan'});expect(hasProof(s,fault)).toBe(false);
   s=observe(s,'A');expect(hasProof(s,fault)).toBe(false);
   s=observe(s,'B');expect(hasProof(s,fault)).toBe(true);expect(hasProof(s,wrong)).toBe(false);
   const incomplete=s.sensor!.filter(r=>!(r.mode==='B'&&r.kind==='signalB'));expect(sensorProof(incomplete,fault)).toBe(false);
   s=reduce(s,{type:'diagnose',fault:wrong});expect(s.phase).toBe('diagnose');
   s=reduce(s,{type:'diagnose',fault});expect(s.phase).toBe('repair');
   expect(reduce(s,{type:'repair',fault}).phase).toBe('repair');
   s=reduce(s,{type:'toggleLights'});expect(reduce(s,{type:'repair',fault}).phase).toBe('repair');
   s=reduce(s,{type:'isolate'});s=reduce(s,{type:'repair',fault});expect(s.phase).toBe('retest');
   expect(hasRetest(s)).toBe(false);s=reduce(s,{type:'isolate'});s=reduce(s,{type:'toggleLights'});s=observe(s,'A');expect(hasRetest(s)).toBe(false);
   s=observe(s,'B');expect(hasRetest(s)).toBe(true);s=reduce(s,{type:'finish'});expect(s.phase).toBe('done');expect(s.history?.[0].sensor).toHaveLength(20);expect(loadSave(JSON.stringify(s))?.history?.[0].sensor).toHaveLength(20);
   expect(loadSave(JSON.stringify({...s,sensor:[{kind:'reference',mode:'A',values:[5],afterRepair:false}]}))).toBeNull();
  });
 }
});
