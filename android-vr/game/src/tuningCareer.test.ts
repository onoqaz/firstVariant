import {describe,it,expect} from 'vitest';
import {careerInitial,careerReduce,careerTarget,validCareer,type CareerAction} from './tuningCareer';
const run=(...actions:CareerAction[])=>actions.reduce(careerReduce,careerInitial());
const base=[{type:'accept'},{type:'inspect'},{type:'reference',mode:0},{type:'reference',mode:1},{type:'reference',mode:2}] as const;
const tests=[{type:'test',mode:0},{type:'test',mode:1},{type:'test',mode:2}] as const;
describe('optional calibration contracts',()=>{
 it('requires inspection and three reference modes before candidate editing',()=>{
  expect(run({type:'edit',mode:1,value:104}).map[1]).toBe(100);
  expect(run({type:'accept'},{type:'inspect'},{type:'reference',mode:0}).stage).toBe('baseline');
  expect(run(...base).stage).toBe('candidate');
 });
 it('rejects unchanged or risky maps, invalidates old results and accepts customer target',()=>{
  expect(run(...base,...tests,{type:'submit'}).stage).toBe('candidate');
  const risky=run(...base,{type:'edit',mode:2,value:115},...tests,{type:'submit'});expect(risky.stage).toBe('candidate');expect(risky.candidate[2]?.safe).toBe(false);
  const stale=run(...base,...tests,{type:'edit',mode:1,value:104});expect(stale.candidate).toEqual({});
  const done=run(...base,{type:'edit',mode:1,value:104},...tests,{type:'submit'});expect(done.stage).toBe('done');expect(done.reports).toHaveLength(1);expect(careerTarget(done.map)).toBe(true);
  expect(careerReduce(done,{type:'submit'}).reports).toHaveLength(1);expect(validCareer(JSON.parse(JSON.stringify(done)))).toBe(true);
 });
 it('primary defect requires referral and never permits altering candidate',()=>{
  const s=run(...base,{type:'edit',mode:1,value:104},...tests,{type:'submit'},{type:'next'},{type:'accept'},{type:'inspect'});
  expect(s.job).toBe('fault');expect(s.stage).toBe('inspection');
  expect(careerReduce(s,{type:'edit',mode:1,value:106}).map[1]).toBe(100);
  const done=careerReduce(s,{type:'refer'});expect(done.reports.map(x=>x.result)).toEqual(['accepted','referred']);
 });
});
