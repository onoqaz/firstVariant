import {describe,it,expect} from 'vitest';
import {DONOR_IDS,donorRecord,donorEligible} from './donorYard';
import {COMPAT_JOBS,compatInitial,compatReduce,compatPassport,compatBench} from './compatCareer';
describe('donor inventory and actual expertise state',()=>{
 it('each record refers to an existing exact candidate, with unique stock',()=>{
  const records=DONOR_IDS.map(donorRecord);expect(new Set(records.map(r=>r.stock)).size).toBe(records.length);
  for(const r of records)expect(COMPAT_JOBS.find(j=>j.id===r.job)?.parts.find(p=>p.id===r.candidate)).toBe(r.part);
 });
 it('same catalogue family is not same exemplar and different voltage/peak do not pass',()=>{
  const a=donorRecord('donorNew'),b=donorRecord('donorUsed'),c=donorRecord('donor24'),d=donorRecord('donorRevision');
  expect(a.revision).toBe(b.revision);expect(a.stock).not.toBe(b.stock);
  expect(compatBench(COMPAT_JOBS[0],a.part,'cycles').pass).toBe(true);
  expect(compatBench(COMPAT_JOBS[0],b.part,'cycles').pass).toBe(false);
  expect(compatPassport(COMPAT_JOBS[0],c.part,'none').every(p=>p.pass)).toBe(false);
  expect(compatPassport(COMPAT_JOBS[1],d.part,'none').every(p=>p.pass)).toBe(false);
 });
 it('card transfer requires matching accepted expert job and uses normal selection',()=>{
  const brief=compatInitial(),active=compatReduce(brief,{type:'accept'});
  expect(donorEligible(brief,'donorNew',true)).toBe(false);expect(donorEligible(active,'donorNew',false)).toBe(false);
  expect(donorEligible(active,'donorRevision',true)).toBe(false);expect(donorEligible(active,'donorUsed',true)).toBe(true);
  const chosen=compatReduce(active,{type:'select',id:donorRecord('donorUsed').candidate});
  expect(chosen.selected).toBe('S-17U');expect(chosen.tests).toEqual([]);
 });
});
