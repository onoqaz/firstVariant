import {describe,it,expect} from 'vitest';
import {cafeInitial,cafeReduce,validCafe,type CafeAction} from './cafeQuest';
import {labMeterInitial} from './labMeter';
const run=(...actions:CafeAction[])=>actions.reduce(cafeReduce,cafeInitial());
const sample=(red:string,black:string):CafeAction=>({type:'meter',meter:{...labMeterInitial(),mode:'V',red,black}});
const source=sample('source','gnd'),load=sample('load','gnd'),a:CafeAction={type:'position',position:'A'},b:CafeAction={type:'position',position:'B'};
describe('cafe side quest',()=>{
 it('requires observation in both conditions and recheck before payout',()=>{
  expect(run('accept','source','rest','move','conclude').phase).toBe('diagnose');
  expect(run('accept','inspect',source,load,'conclude').phase).toBe('diagnose');
  expect(run('accept','inspect',sample('source','load'),load,b,load,'conclude').phase).toBe('diagnose');
  const s=run('accept','inspect',source,a,load,b,load,'conclude');expect(s.phase).toBe('repair');
  const fixed=cafeReduce(s,'repair');expect(cafeReduce(fixed,'finish').phase).toBe('retest');
  const done=run('accept','inspect',source,a,load,b,load,'conclude','repair',a,load,b,load,'finish');
  expect(done.phase).toBe('done');expect(done.records.at(-1)?.value).toBe(5);expect(validCafe(JSON.parse(JSON.stringify(done)))).toBe(true);
 });
});
