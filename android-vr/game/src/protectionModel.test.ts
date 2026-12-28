import {describe,it,expect} from 'vitest';
import {protectInitial,protectReduce,protectCurrent,type ProtectAction} from './protectionModel';
import {labMeterInitial,type LabMeterMode} from './labMeter';
const apply=(...actions:ProtectAction[])=>actions.reduce(protectReduce,protectInitial());
const sample=(mode:LabMeterMode,red:string|null,black:string|null,wire:string|null=null):ProtectAction=>({type:'measure',meter:{...labMeterInitial(),mode,red,black,wire}});
const ohm=sample('ohm','load','gnd'),voltage=sample('V','load','gnd'),current=sample('clamp',null,null,'branch');
describe('protection exercise',()=>{
 it('blind replacement trips again, source must be disconnected for inspection',()=>{
  let s=apply('replace','power');expect(s.trips).toBe(1);expect(s.fuse).toBe('open');expect(protectCurrent(s)).toBe(0);
  expect(protectReduce(s,'inspect').inspected).toBe(false);expect(protectReduce(s,ohm).inspected).toBe(false);expect(protectReduce(s,'replace').fuse).toBe('open');
 });
 it('repair requires manual evidence, resistance, and healthy branch verification',()=>{
  expect(apply('repair').short).toBe(true);expect(apply('inspect','repair').short).toBe(true);
  const s=apply(ohm,'repair',ohm,'replace','power');expect(s.short).toBe(false);expect(protectCurrent(s)).toBe(2);
  expect(protectReduce(s,'finish').done).toBe(false);
  expect(protectReduce(s,'verify').verified).toBe(false);
  const wrong=protectReduce(protectReduce(s,sample('V','source','gnd')),sample('clamp',null,null,'pair'));
  expect(wrong.voltageChecked).toBe(false);expect(wrong.currentChecked).toBe(false);
  const measured=protectReduce(protectReduce(s,voltage),current);
  const done=protectReduce(protectReduce(measured,'verify'),'finish');expect(done.done).toBe(true);expect(done.power).toBe(false);
  const interrupted=protectReduce(protectReduce(measured,'power'),'power');expect(protectReduce(interrupted,'verify').verified).toBe(false);
 });
});
