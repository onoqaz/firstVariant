import {describe,it,expect} from 'vitest';
import {advanceXZ,frameDelta} from './movement';
import {canWalk} from './world';
describe('bounded avatar simulation',()=>{
 it('low FPS does not teleport through a wall or car',()=>{
  const blocked=advanceXZ({x:-2,z:0},4,0,canWalk);expect(blocked.x).toBeLessThan(-1.15);
  expect(frameDelta(2000)).toBe(.15);
 });
 it('free doorway retains consistent speed and remains accessible',()=>{
  let p={x:-2.8,z:4.4};for(let i=0;i<10;i++)p=advanceXZ(p,0,2*frameDelta(100),canWalk);
  expect(p.z).toBeCloseTo(6.4);expect(canWalk(p.x,p.z)).toBe(true);
 });
});