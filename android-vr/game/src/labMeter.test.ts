import {describe,it,expect} from 'vitest';
import {labMeterInitial,labMeterReduce,labRead,labCanonical,labPair,type LabMeterAction} from './labMeter';
import {benchFixture} from './benchModel';
import {protectFixture,protectInitial,protectReduce} from './protectionModel';
const make=(...a:LabMeterAction[])=>a.reduce(labMeterReduce,labMeterInitial());
const voltage=(red:string,black:string)=>make({type:'mode',mode:'V'},{type:'probe',point:red},{type:'probe',point:black});
describe('manual independent instruments',()=>{
 it('requires a mode and two selected nodes; wrong pair differs and polarity is signed',()=>{
  const f=benchFixture('resistance',true);
  expect(labRead(labMeterInitial(),f)).toBeNull();expect(labRead(make({type:'mode',mode:'V'},{type:'probe',point:'source'}),f)).toBeNull();
  expect(labRead(voltage('source','gnd'),f)?.value).toBe(12);
  const r=voltage('output','source');expect(labRead(r,f)?.value).toBe(-6);
  expect(labPair(r,'source','output')).toBe(true);expect(labCanonical(r,'source',-6)).toBe(6);
  expect(labPair(r,'load','gnd')).toBe(false);expect(labRead(voltage('unknown','gnd'),f)).toBeNull();
  expect(labRead(labMeterReduce(r,{type:'mode',mode:'V'}),f)).toBeNull();
 });
 it('unloaded output hides loss; clamp on two conductors cancels the current',()=>{
  expect(labRead(voltage('output','gnd'),benchFixture('resistance',false))?.value).toBe(12);
  const f=benchFixture('resistance',true);expect(labRead(voltage('source','output'),f)?.value).toBe(6);
  const clamp=(wire:string)=>make({type:'mode',mode:'clamp'},{type:'clamp',wire});
  expect(labRead(clamp('branch'),f)).toEqual({value:1,unit:'А'});
  expect(labRead(clamp('pair'),f)?.value).toBe(0);
  expect(labRead(clamp('branch'),benchFixture('open',true))?.value).toBe(0);
  expect(labRead(make({type:'mode',mode:'clamp'}),f)).toBeNull();
 });
 it('resistance is available only in the isolated model and on the loaded branch pair',()=>{
  const ohm=(red:string,black:string)=>make({type:'mode',mode:'ohm'},{type:'probe',point:red},{type:'probe',point:black});
  let s=protectInitial();
  expect(labRead(ohm('load','gnd'),protectFixture(s))).toEqual({value:.2,unit:'Ом'});
  expect(labRead(ohm('source','gnd'),protectFixture(s))).toBeNull();
  s=protectReduce(s,'power');expect(labRead(ohm('load','gnd'),protectFixture(s))).toBeNull();
 });
});
