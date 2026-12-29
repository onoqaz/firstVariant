import {describe,it,expect} from 'vitest';
import {timingFixture,timingTrace,timingAngle,timingCursorsValid,timingLatest,timingProof,trimFixture,trimMultiplier,trimVoltage,trimProof,trimLatest,validTrimRecord,TRIM_PIDS,TRIM_MODES,TIMING_MODES,type TimingRecord,type TrimRecord,type TimingFault,type TrimFault} from './engineEvidenceModel';
describe('M43 timing adapter — independent phase and event',()=>{
 it('uses known compression TDC and crank degrees, not arbitrary CKP missing tooth or dwell',()=>{
  expect(timingAngle(1000,7,10)).toBe(18);expect(timingAngle(1500,12,10)).toBe(-18);
  expect(timingCursorsValid('timingThermal',false,'idle',{spark:2,tdc:4})).toBe(false);
  expect(timingCursorsValid('timingThermal',false,'idle',{spark:8,tdc:10})).toBe(true);
  expect(timingTrace('timingThermal',false,'idle','scopeSource',10.1)).toBe(5);
  expect(timingTrace('timingThermal',false,'idle','scopeReceived',8.1)).toBe(5);
  expect(timingTrace('timingThermal',false,'idle','scopeReceived',10.1)).toBe(0);
 });
 for(const fault of ['timingThermal','timingReference'] as const){
  it('rejects other hypothesis or partial records, verifies two actual modes '+fault,()=>{
   let rows:TimingRecord[]=[];
   for(const afterRepair of [false,true])for(const mode of TIMING_MODES){
    const f=timingFixture(fault,afterRepair,mode);
    rows=timingLatest(rows,{kind:'command',mode,value:f.command,afterRepair});
    rows=timingLatest(rows,{kind:'event',mode,angle:timingAngle(f.rpm,f.spark,f.tdc),spark:f.spark,tdc:f.tdc,afterRepair});
    rows=timingLatest(rows,{kind:'thermometer',mode,value:f.therm,afterRepair});rows=timingLatest(rows,{kind:'ecuTemperature',mode,value:f.ecuTemp,limited:f.limited,afterRepair});
    rows=timingLatest(rows,{kind:'phase',mode,offset:f.phaseOffset,afterRepair});
    const row:TimingRecord={kind:'input',mode,result:f.tempInputReport,afterRepair};
    if(afterRepair&&mode==='load')expect(timingProof(rows,fault,true)).toBe(false);
    rows=timingLatest(rows,row);
   }
   expect(rows.length).toBe(24);expect(timingProof(rows,fault)).toBe(true);expect(timingProof(rows,fault,true)).toBe(true);
   expect(timingProof(rows,fault==='timingThermal'?'timingReference':'timingThermal')).toBe(false);
  });
 }
});
describe('M44 closed loop selection & independent evidence',()=>{
 it('uses exact multiplicative model, open loop unavailable and retained LTFT distinct from learned cell',()=>{
  expect(trimMultiplier(18,8)).toBe(1.2744);expect(trimMultiplier(10,5)).toBe(1.155);expect(trimMultiplier(-10,10)).toBe(.99);
  expect(trimFixture('intakeLeak',false,'warmup').closed).toBe(false);
  expect(trimFixture('intakeLeak',true,'idle',false).ltft).toBe(8);expect(trimFixture('intakeLeak',true,'idle',true).ltft).toBe(1);
  expect(trimFixture('intakeLeak',true,'idle',false).stft).toBeLessThan(0);
  expect(trimVoltage('fuelSupply',false,'load','source','feed')).toBe(2.6);
 });
 for(const fault of ['intakeLeak','fuelSupply'] as const){
  it('requires both actual recorded contexts and corroboration '+fault,()=>{
   let rows:TrimRecord[]=[];
   for(const afterRepair of [false,true])for(const mode of TRIM_MODES){
    const f=trimFixture(fault,afterRepair,mode,afterRepair);
    for(const pid of TRIM_PIDS)rows=trimLatest(rows,{kind:'pid',pid,bank:'B1',mode,value:f[pid],rpm:f.rpm,temp:f.temp,load:f.load,afterRepair,adapted:afterRepair});
    rows=trimLatest(rows,{kind:'flow',mode,request:f.request,actual:f.actual,afterRepair});
    for(const [red,black] of [['source','ground'],['feed','ground'],['source','feed']] as const)rows=trimLatest(rows,{kind:'feed',mode,red,black,value:trimVoltage(fault,afterRepair,mode,red,black),afterRepair});
   }
   expect(trimProof(rows,fault)).toBe(true);expect(trimProof(rows,fault,true)).toBe(true);expect(trimProof(rows,fault==='intakeLeak'?'fuelSupply':'intakeLeak')).toBe(false);
   expect(trimProof(rows.filter(r=>!(r.kind==='pid'&&r.pid==='ltft'&&r.afterRepair&&r.mode==='load')),fault,true)).toBe(false);
   expect(rows.every(r=>validTrimRecord(r,fault))).toBe(true);
  });
 }
});