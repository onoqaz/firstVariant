import {describe,it,expect} from 'vitest';
import {benchReadings} from './benchModel';
describe('bench reference fixtures',()=>{
 it('good loaded circuit: 2A, 24W, zero loss',()=>expect(benchReadings('good',true)).toEqual({source:12,current:2,contact:0,output:12,loadPower:24}));
 it('6 ohm defect invisible unloaded, but divides voltage under load',()=>{
  expect(benchReadings('resistance',false).output).toBe(12);
  expect(benchReadings('resistance',true)).toEqual({source:12,current:1,contact:6,output:6,loadPower:6});
 });
 it('open circuit carries no current',()=>expect(benchReadings('open',true)).toEqual({source:12,current:0,contact:12,output:0,loadPower:0}));
});
