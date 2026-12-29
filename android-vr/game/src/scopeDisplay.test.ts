import {describe,it,expect} from 'vitest';
import {SCOPE_SCREEN,scopeRisingEdge,scopePlotPath} from './scopeDisplay';
describe('scope instrument display',()=>{
 it('maps the model zero volts to the bottom line and five volts to five divisions at 1 V/div',()=>{
  expect(scopePlotPath(()=>0,2,1)).toMatch(/^M32\.00 111\.00/);
  expect(scopePlotPath(()=>5,2,1)).toMatch(/^M32\.00 26\.00/);
  expect(scopePlotPath(()=>5,2,2)).toMatch(/^M32\.00 68\.50/);
 });
 it('shows exactly ten horizontal divisions of time and honours the trigger origin',()=>{
  const seen:number[]=[];scopePlotPath(t=>{seen.push(t);return 0},5,1,10);
  expect(seen[0]).toBe(10);expect(seen.at(-1)).toBe(60);expect(SCOPE_SCREEN.timeDivisions).toBe(10);
 });
 it('finds an actual rising model edge or refuses when there is no trigger',()=>{
  expect(scopeRisingEdge(t=>t>=10?5:0)).toBe(10);
  expect(scopeRisingEdge(t=>t>=0?5:0)).toBe(0);
  expect(scopeRisingEdge(()=>0)).toBeNull();expect(scopeRisingEdge(()=>5)).toBeNull();
 });
});
