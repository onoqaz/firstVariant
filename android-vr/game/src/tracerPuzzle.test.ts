import {describe,it,expect} from 'vitest';
import {tracerInitial,tracerMove,tracerCanRecord} from './tracerPuzzle';
describe('interactive tracer post',()=>{
 it('does not start or record when isolated state prerequisites are absent',()=>{
  let s=tracerMove(tracerInitial(),{type:'switch'},false);expect(s.running).toBe(false);expect(tracerCanRecord(s,false)).toBe(false);
  s=tracerMove(s,{type:'switch'},true);expect(s.running).toBe(false);
  s=tracerMove(s,{type:'target',target:'wrong'},true);expect(s.hose).toBe(false);
 });
 it('requires both fixtures, active trace and observation of a specific zone',()=>{
  let s=tracerMove(tracerInitial(),{type:'target',target:'port'},true);expect(s.hose).toBe(true);expect(s.tool).toBe('plug');
  s=tracerMove(s,{type:'switch'},true);expect(s.running).toBe(false);
  s=tracerMove(s,{type:'target',target:'cap'},true);expect(s.sealed).toBe(true);
  s=tracerMove(s,{type:'switch'},true);expect(s.running).toBe(true);expect(s.tool).toBe('lens');expect(tracerCanRecord(s,true)).toBe(false);
  s=tracerMove(s,{type:'target',target:'вакуумная ветвь'},true);expect(s.observed).toBe('вакуумная ветвь');expect(tracerCanRecord(s,true)).toBe(true);
  s=tracerMove(s,{type:'switch'},true);expect(tracerCanRecord(s,true)).toBe(false);
 });
 it('unsafe transition drops transient fixtures, no stale observation',()=>{
  let s={...tracerInitial(),running:true,hose:true,sealed:true,observed:'впускной стык' as const};
  const n=tracerMove(s,{type:'target',target:'корпус фильтра'},false);expect(n.hose).toBe(false);expect(n.sealed).toBe(false);expect(n.observed).toBeNull();expect(tracerCanRecord(n,true)).toBe(false);
 });
});
