import {describe,it,expect} from 'vitest';
import {motorInitial,motorMove,motorCanRecord} from './motorPuzzle';
describe('motortester fixture',()=>{
 it('does not record wrong connections, unsupported mode or stopped signal',()=>{
  let s=motorMove(motorInitial(),{type:'capture'},true);expect(motorCanRecord(s,true)).toBe(false);
  s=motorMove(s,{type:'port',port:'contribution'},true);s=motorMove(s,{type:'port',port:'marker'},true);
  s=motorMove(s,{type:'capture'},true);expect(motorCanRecord(s,true)).toBe(false);
 });
 it('requires both documented channels, relative mode and an actual capture',()=>{
  let s=motorMove(motorInitial(),{type:'port',port:'marker'},true);s=motorMove(s,{type:'port',port:'contribution'},true);
  expect(motorCanRecord(s,true)).toBe(false);s=motorMove(s,{type:'capture'},true);expect(motorCanRecord(s,true)).toBe(true);
  expect(motorCanRecord(s,false)).toBe(false);s=motorMove(s,{type:'mode',mode:'pressure'},true);expect(motorCanRecord(s,true)).toBe(false);
 });
});
