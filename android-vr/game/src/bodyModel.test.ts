import {describe,it,expect} from 'vitest';
import {bodyFixture,bodyProof,bodyRetest} from './bodyModel';
describe('M07/M08 comparative window model',()=>{
 it('door position distinguishes harness; current distinguishes resistance of mechanical path',()=>{
  expect(bodyFixture('doorHarness',false,'A',true)).toEqual({voltage:12.4,current:4,motion:1,guide:100});
  expect(bodyFixture('doorHarness',false,'B',true)).toEqual({voltage:0,current:0,motion:0,guide:100});
  expect(bodyFixture('windowJam',false,'B',true)).toEqual({voltage:12.4,current:10,motion:0,guide:40});
  expect(bodyFixture('windowJam',true,'B',true)).toEqual({voltage:12.4,current:4,motion:1,guide:100});
  expect(bodyProof([], 'doorHarness')).toBe(false);expect(bodyRetest([])).toBe(false);
 });
});