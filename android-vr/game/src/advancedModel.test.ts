import {describe,it,expect} from 'vitest';
import {scopeLevel,scopeEvidence,motorSamples,smokeLeak,smokeEvidence,SMOKE_ZONES,scannerFixture,STOCK_MAP,tuneBench,tuneCanSave,mixtureScan,mixtureSmoke,mixtureFuel,mixtureProof,mixtureRetest,signalTrace,signalMotor,signalMechanical,signalProof,signalRetest,type MapIndex} from './advancedModel';
describe('specialist fixtures',()=>{
 it('scope: standard 10 ms pulse, periodic dropout and shifted B',()=>{
  expect(scopeLevel(0,2,'A')).toBe(5);expect(scopeLevel(0,6,'A')).toBe(0);
  expect(scopeLevel(1,11,'A')).toBe(0);expect(scopeLevel(0,11,'A')).toBe(5);
  expect(scopeLevel(2,2,'B')).toBe(0);expect(scopeLevel(2,3.1,'B')).toBe(5);
  expect(scopeEvidence(2,2,1,'A',true,'shift')).toBe(false);
  expect(scopeEvidence(2,2,1,'AB',true,'shift')).toBe(true);
  expect(scopeEvidence(1,.5,1,'A',true,'dropout')).toBe(false);
 });
 it('relative cylinder comparison is deterministic and not pressure',()=>{
  expect(motorSamples(0)).toEqual([100,98,101,99]);expect(motorSamples(1).indexOf(61)).toBe(2);
 });
 it('virtual leak requires all sections inspected and engine stopped',()=>{
  expect(smokeLeak(0)).toBe('впускной стык');expect(smokeEvidence(0,SMOKE_ZONES,true,'впускной стык')).toBe(false);
  expect(smokeEvidence(0,['впускной стык'],false,'впускной стык')).toBe(false);
  expect(smokeEvidence(0,SMOKE_ZONES,false,'впускной стык')).toBe(true);
 });
 it('scanner data are consistent across two fictional modes',()=>expect(scannerFixture('idle').correction).toBeGreaterThan(scannerFixture('raised').correction));
 it('calibration refuses unsafe, missing and stale tests',()=>{
  const stock={0:tuneBench(STOCK_MAP,0,true),1:tuneBench(STOCK_MAP,1,true),2:tuneBench(STOCK_MAP,2,true)};
  expect(tuneCanSave(false,true,STOCK_MAP,stock)).toBe(false);expect(tuneCanSave(true,false,STOCK_MAP,stock)).toBe(false);
  expect(tuneCanSave(true,true,STOCK_MAP,{0:stock[0]})).toBe(false);expect(tuneCanSave(true,true,STOCK_MAP,stock)).toBe(true);
  const high:MapIndex=[100,100,115];expect(tuneBench(high,2,true).safe).toBe(false);expect(tuneCanSave(true,true,high,stock)).toBe(false);
 });
});

describe('multi-tool distinguishing fixtures',()=>{
 it('similar complaints, different measured regimes and independent confirmation',()=>{
  expect(mixtureScan('intakeLeak',false,'idle')).toBe(18);
  expect(mixtureScan('fuelSupply',false,'load')).toBe(18);
  expect(mixtureSmoke('intakeLeak',false,'впускной стык')).toBe(1);
  expect(mixtureSmoke('fuelSupply',false,'впускной стык')).toBe(0);
  expect(mixtureFuel('fuelSupply',false)).toBe(64);
  expect(mixtureProof([], 'intakeLeak')).toBe(false);expect(mixtureRetest([])).toBe(false);
 });
});

it('different signal and cylinder fixtures',()=>{
 expect(signalTrace('signalDropout',false,11,'A')).toBe(5);
 expect(signalTrace('signalDropout',false,11,'B')).toBe(0);
 expect(signalTrace('cylinderWeak',false,11,'B')).toBe(5);
 expect(signalMotor('cylinderWeak',false).indexOf(61)).toBe(2);
 expect(signalMechanical('cylinderWeak',false)).toBe(64);
 expect(signalProof([], 'signalDropout')).toBe(false);expect(signalRetest([])).toBe(false);
});