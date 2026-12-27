import {describe,it,expect} from 'vitest';
import {canWalk,zone,worldLine} from './world';
import {initialState,reduce} from './model';
describe('world footprint and narrative fixture',()=>{
 it('continuous path from spawn into yard and back',()=>{
  for(let z=4.4;z<9;z+=.1)expect(canWalk(-2.8,z)).toBe(true);
  expect(zone(4.4)).toBe('Бокс № 1');expect(zone(7)).toBe('Двор СТО');
 });
 it('blocks building walls, car, furniture and yard perimeter',()=>{
  for(const [x,z] of [[0,0],[-4.5,0],[4.2,5.45],[-3.6,-2.2],[3.5,3.5],[0,13.6],[9,9]])expect(canWalk(x,z)).toBe(false);
 });
 it('NPCs know symptom and phase rather than hidden variant',()=>{
  const a=initialState(0);const b=initialState(1);
  expect(worldLine('client',a)).toEqual(worldLine('client',b));
  expect(worldLine('reception',a).line).toContain('Игорь');
  expect(worldLine('reception',reduce(a,{type:'start',seed:0})).line).toContain('со слов клиента');
  expect(worldLine('reception',{...a,phase:'done',cash:1500}).line).toContain('1500');
 });
});
