import {describe,it,expect} from 'vitest';
import {canWalk,zone,worldLine} from './world';
import {initialState,reduce} from './model';
describe('world footprint and narrative fixture',()=>{
 it('continuous path from spawn into yard and back',()=>{
  for(let z=4.4;z<9;z+=.1)expect(canWalk(-2.8,z)).toBe(true);
  expect(zone(4.4)).toBe('Бокс № 1');expect(zone(7)).toBe('Двор СТО');
 });
 it('blocks building walls, car, furniture and yard perimeter',()=>{
  for(const [x,z] of [[0,0],[-4.5,0],[4.2,5.45],[-3.6,-2.2],[3.5,3.5],[0,13.6],[9,10.5]])expect(canWalk(x,z)).toBe(false);
 });
 it('NPCs know symptom and phase rather than hidden variant',()=>{
  const a=initialState(0);const b=initialState(1);
  expect(worldLine('client',a)).toEqual(worldLine('client',b));
  expect(worldLine('reception',a).line).toContain('Игорь');
  expect(worldLine('reception',reduce(a,{type:'start',seed:0})).line).toContain('со слов клиента');
  expect(worldLine('reception',{...a,phase:'done',cash:1500}).line).toContain('1500');
 });
});

describe('street and shop route',()=>{
 it('gate and street continuous, shop threshold reachable, closed walls block shortcuts',()=>{
  for(let x=-2.8;x<17.8;x+=.1)expect(canWalk(x,7.35)).toBe(true);
  for(let z=7.35;z<12.55;z+=.1)expect(canWalk(17.85,z)).toBe(true);
  expect(canWalk(16.1,10.5)).toBe(false);expect(canWalk(15.2,12)).toBe(false);expect(canWalk(9,10.3)).toBe(false);
  expect(zone(7.35,16)).toBe('Улица Мира');expect(zone(11.8,17.85)).toContain('Радиатор');
 });
 it('merchant reacts to inventory without revealing specific fault',()=>{
  const s=initialState(0);expect(worldLine('shopkeeper',s).line).toContain('Возьми');
  expect(worldLine('shopkeeper',{...s,ownedLamp:true}).line).toContain('уже твоя');
 });
});

it('cafe doorway and sidewalk form a walkable route',()=>{
 for(let z=7.5;z<12;z+=.1)expect(canWalk(13.7,z)).toBe(true);
 expect(canWalk(11,10.5)).toBe(false);expect(zone(11.8,13.7)).toContain('Кафе');
});
it('cafe NPC bodies retain camera clearance while the doorway remains walkable',()=>{
 for(const [nx,nz] of [[12.52,12.55],[11.26,14.27]])for(let angle=0;angle<Math.PI*2;angle+=.4)expect(canWalk(nx+.60*Math.cos(angle),nz+.60*Math.sin(angle))).toBe(false);
 expect(canWalk(13.7,11.65)).toBe(true);
});
