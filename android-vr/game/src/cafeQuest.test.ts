import {describe,it,expect} from 'vitest';
import {cafeInitial,cafeReduce,validCafe,type CafeAction} from './cafeQuest';
const run=(...actions:CafeAction[])=>actions.reduce(cafeReduce,cafeInitial());
describe('cafe side quest',()=>{
 it('requires observation in both conditions and recheck before payout',()=>{
  expect(run('accept','source','rest','conclude').phase).toBe('diagnose');
  const s=run('accept','inspect','source','rest','move','conclude');expect(s.phase).toBe('repair');
  const fixed=cafeReduce(s,'repair');expect(cafeReduce(fixed,'finish').phase).toBe('retest');
  const done=run('accept','inspect','source','rest','move','conclude','repair','rest','move','finish');
  expect(done.phase).toBe('done');expect(done.records.at(-1)?.value).toBe(5);expect(validCafe(JSON.parse(JSON.stringify(done)))).toBe(true);
 });
});