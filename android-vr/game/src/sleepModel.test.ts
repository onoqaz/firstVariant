import {describe,it,expect} from 'vitest';
import {sleepFixture,sleepValue,sleepProof,sleepRetest} from './sleepModel';
describe('M05/M02 virtual sleep and fuse voltage',()=>{
 it('awake high current differs from stable sleep; two fault patterns',()=>{
  expect(sleepFixture('sleepLeak',false,0).total).toBe(420);
  expect(sleepFixture('sleepLeak',false,20)).toEqual({asleep:true,currents:{body:10,audio:5,comfort:135},total:150});
  expect(sleepFixture('awakeModule',false,20)).toEqual({asleep:false,currents:{body:10,audio:240,comfort:10},total:260});
  expect(sleepValue('sleepLeak',false,20,'fuse','comfort')).toBe(1.08);
  expect(sleepValue('awakeModule',false,20,'fuse','audio')).toBe(3.6);
  expect(sleepFixture('awakeModule',true,20).total).toBe(25);
 });
 it('no evidence means no proof/retest',()=>{expect(sleepProof([],'sleepLeak')).toBe(false);expect(sleepRetest([])).toBe(false);});
});