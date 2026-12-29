import {describe,it,expect} from 'vitest';
import {COURSE_MODULES,dividerVoltage,pullupVoltage} from './courseCoverage';
import {PURCHASE_IDS} from './purchaseCareer';
import {COMPAT_IDS} from './compatCareer';
import {CASES} from './model';
describe('source course traceability and original exercises',()=>{
 it('canonical module IDs and question files are unique, existing cases valid',()=>{
  expect(new Set(COURSE_MODULES.map(m=>m.id)).size).toBe(COURSE_MODULES.length);
  for(const id of ['43','44']){const m=COURSE_MODULES.find(x=>x.id===id);expect(m?.editorialReviewed).toBe(true);expect(m?.cases).toEqual(id==='43'?['L3-UOZ-A','L3-UOZ-B']:['L2-017','L2-018']);}
  for(const m of COURSE_MODULES){
   expect(m.sourceSha).toHaveLength(40);expect(m.questionSha).toHaveLength(40);
   for(const id of m.cases)expect(Object.values(CASES).some(c=>c.id===id)).toBe(true);
   for(const id of m.specializations||[])expect([...COMPAT_IDS,...PURCHASE_IDS]).toContain(id);
  }
 });
 it('M02 lab 5 divider: zero, equal, larger resistance',()=>{
  expect(dividerVoltage(12,1000,0)).toBe(0);expect(dividerVoltage(12,1000,1000)).toBe(6);expect(dividerVoltage(12,1000,5000)).toBe(10);expect(dividerVoltage(12,1000,10000)).toBeCloseTo(10.909);
 });
 it('M02 lab 6 pull-up: normal, open, short',()=>{expect(pullupVoltage('normal')).toBe(1);expect(pullupVoltage('open')).toBe(5);expect(pullupVoltage('short')).toBe(0);});
});
