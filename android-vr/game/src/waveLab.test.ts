import {describe,it,expect} from 'vitest';
import {PWM_IDS,pwmMetrics,reverseFixture,labReady,REVERSE_IDS} from './waveLab';
describe('M02 waveform and polarity fixtures',()=>{
 it('PWM average and RMS differ while constant with same average has lower RMS',()=>{
  const a=pwmMetrics('half'),b=pwmMetrics('constant'),q=pwmMetrics('quarter');
  expect(a.average).toBeCloseTo(6.2);expect(a.rms).toBeCloseTo(8.768);expect(a.periodMs).toBe(5);expect(a.highMs).toBe(2.5);
  expect(b.average).toBe(a.average);expect(b.rms).toBeCloseTo(6.2);expect(q.average).toBeCloseTo(3.1);expect(q.rms).toBeCloseTo(6.2);
 });
 it('both zero differential states have different absolute terminal potentials',()=>{
  expect(reverseFixture('00')).toMatchObject({a:0,b:0,delta:0});expect(reverseFixture('11')).toMatchObject({a:12,b:12,delta:0});
  expect(reverseFixture('10').delta).toBe(12);expect(reverseFixture('01').delta).toBe(-12);
 });
 it('cannot complete comparison with missing record or false explanation',()=>{
  expect(labReady(PWM_IDS,['half','constant'],true)).toBe(false);expect(labReady(PWM_IDS,PWM_IDS,false)).toBe(false);
  expect(labReady(REVERSE_IDS,REVERSE_IDS,true)).toBe(true);
 });
});
