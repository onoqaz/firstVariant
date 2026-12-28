import {describe,it,expect} from 'vitest';
import {chargeFixture,chargeWave,chargeProof,chargeRetest,chargeChecks,chargeMissingText,chargeDiagnosisFeedback,chargeLatest,type ChargeRecord,type ChargeFault,type ChargeMode} from './chargeModel';
describe('M05 teaching charging model',()=>{
 it('different DC and ripple under model load',()=>{
  expect(chargeFixture('chargeControl',false,'off').battery).toBe(12.4);
  expect(chargeFixture('chargeControl',false,'load')).toEqual({battery:12.3,generator:12.4,ripple:.12});
  expect(chargeFixture('chargeRipple',false,'load')).toEqual({battery:12.8,generator:12.9,ripple:.75});
  expect(chargeFixture('chargeRipple',true,'load')).toEqual({battery:13.8,generator:13.9,ripple:.12});
  expect(chargeWave('chargeRipple',false,'load',.1)).not.toBe(chargeWave('chargeControl',false,'load',.1));
  expect(chargeProof([], 'chargeControl')).toBe(false);expect(chargeRetest([])).toBe(false);
 });
});
function records(fault:ChargeFault,afterRepair:boolean,includeOff:boolean):ChargeRecord[]{
 const pairs:[ChargeRecord['kind'],ChargeMode][]=[['battery','idle'],['generator','idle'],['ripple','idle'],['battery','load'],['generator','load'],['ripple','load']];
 if(includeOff)pairs.unshift(['battery','off']);
 return pairs.map(([kind,mode])=>({kind,mode,afterRepair,value:chargeFixture(fault,afterRepair,mode)[kind]}));
}
describe('exact missing charge observation and useful feedback',()=>{
 it('player screenshot: six after-repair readings omit only battery in rest, even if before repair exists',()=>{
  const before=records('chargeControl',false,true),after=records('chargeControl',true,false),all=[...before,...after];
  expect(chargeChecks(all,true).filter(x=>x.record)).toHaveLength(4);
  expect(chargeMissingText(all,true)).toContain('АКБ DC · Двигатель остановлен');
  expect(chargeRetest(all)).toBe(false);
  const done=[...all,{kind:'battery',mode:'off',afterRepair:true,value:12.4} as const];
  expect(chargeRetest(done)).toBe(true);expect(chargeMissingText(done,true)).toBe('');
 });
 it('wrong hypothesis references actually recorded DC and ripple, not headlights',()=>{
  expect(chargeDiagnosisFeedback(records('chargeControl',false,true),'chargeRipple')).toContain('0,12 В');
  expect(chargeDiagnosisFeedback(records('chargeRipple',false,true),'chargeControl')).toContain('0,75 В');
  expect(chargeMissingText([],false)).toContain('Работа под нагрузкой');
 });
 it('deduplicates repeated observations without merging before and after',()=>{
  const r=records('chargeControl',false,true),after=records('chargeControl',true,false);
  expect(chargeLatest([...r,...r,...after,...after])).toHaveLength(r.length+after.length);
 });
});
