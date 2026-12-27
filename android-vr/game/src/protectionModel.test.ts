import {describe,it,expect} from 'vitest';
import {protectInitial,protectReduce,protectCurrent,type ProtectAction} from './protectionModel';
const apply=(...actions:ProtectAction[])=>actions.reduce(protectReduce,protectInitial());
describe('protection exercise',()=>{
 it('blind replacement trips again, source must be disconnected for inspection',()=>{
  let s=apply('replace','power');expect(s.trips).toBe(1);expect(s.fuse).toBe('open');expect(protectCurrent(s)).toBe(0);
  expect(protectReduce(s,'inspect').inspected).toBe(false);expect(protectReduce(s,'replace').fuse).toBe('open');
 });
 it('repair requires evidence and healthy branch verification',()=>{
  expect(apply('repair').short).toBe(true);
  const s=apply('inspect','repair','inspect','replace','power');expect(s.short).toBe(false);expect(protectCurrent(s)).toBe(2);
  expect(protectReduce(s,'finish').done).toBe(false);
  const done=protectReduce(protectReduce(s,'verify'),'finish');expect(done.done).toBe(true);expect(done.power).toBe(false);
 });
});
