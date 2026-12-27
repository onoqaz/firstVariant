import {describe,it,expect} from 'vitest';
import {SCHOOLS,diagrams,traceInitial,traceStep} from './schematicModel';
describe('M10–13 schematic traversal',()=>{
 for(const school of SCHOOLS)it('trace '+school+' path, reject unrelated branch',()=>{
  const d=diagrams[school];expect(d.path.length).toBe(6);
  let state=traceStep(traceInitial(),d,'other');expect(state.selected).toEqual([]);
  for(const node of d.path)state=traceStep(state,d,node);
  expect(state.done).toBe(true);expect(state.selected).toEqual(d.path);
  for(let i=1;i<d.path.length;i++)expect(d.edges.some(([a,b])=>a===d.path[i-1]&&b===d.path[i])).toBe(true);
 });
});