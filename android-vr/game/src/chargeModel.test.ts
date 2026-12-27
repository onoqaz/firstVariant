import {describe,it,expect} from 'vitest';
import {chargeFixture,chargeWave,chargeProof,chargeRetest} from './chargeModel';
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