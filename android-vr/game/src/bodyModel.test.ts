import {describe,it,expect} from 'vitest';
import {bodyFixture,bodyProof,bodyRetest,bodyChecks,bodyLatest,bodyMissingText,bodyDiagnosisFeedback,type BodyRecord,type BodyFault} from './bodyModel';
describe('M07/M08 comparative window model',()=>{
 it('door position distinguishes harness; current distinguishes resistance of mechanical path',()=>{
  expect(bodyFixture('doorHarness',false,'A',true)).toEqual({voltage:12.4,current:4,motion:1,guide:100});
  expect(bodyFixture('doorHarness',false,'B',true)).toEqual({voltage:0,current:0,motion:0,guide:100});
  expect(bodyFixture('windowJam',false,'B',true)).toEqual({voltage:12.4,current:10,motion:0,guide:40});
  expect(bodyFixture('windowJam',true,'B',true)).toEqual({voltage:12.4,current:4,motion:1,guide:100});
  expect(bodyProof([], 'doorHarness')).toBe(false);expect(bodyRetest([])).toBe(false);
 });
});
function observed(fault:BodyFault,afterRepair=false):BodyRecord[]{
 return (['A','B'] as const).flatMap(position=>(['voltage','current','motion'] as const).map(kind=>({kind,position,value:bodyFixture(fault,afterRepair,position,true)[kind],afterRepair})));
}
describe('player evidence feedback and seven distinct observations',()=>{
 it('reproduces player screenshot: B zero voltage/current contradict mechanical jam and guide is missing',()=>{
  const records=observed('doorHarness');
  expect(bodyChecks(records,false).filter(c=>c.record)).toHaveLength(6);
  const msg=bodyDiagnosisFeedback(records,'windowJam');
  expect(msg).toContain('0 В и 0 А');expect(msg).toContain('питание привода исчезает');
  expect(msg).toContain('Независимый контроль направляющей');expect(msg).toContain('отключи учебное питание');
  expect(bodyDiagnosisFeedback(records,'doorHarness')).not.toContain('питание привода исчезает');
  expect(bodyProof(records,'doorHarness')).toBe(false);
  const complete=[...records,{kind:'guide',position:'B',value:100,afterRepair:false} as const];
  expect(bodyMissingText(complete,false)).toBe('');expect(bodyProof(complete,'doorHarness')).toBe(true);
  expect(bodyProof(complete,'windowJam')).toBe(false);
 });
 it('other fixture has voltage, elevated current and no motion: does not prove loss of supply',()=>{
  const records=observed('windowJam');
  expect(bodyDiagnosisFeedback(records,'doorHarness')).toContain('12,4 В, повышенный ток 10 А');
  expect(bodyDiagnosisFeedback(records,'doorHarness')).toContain('Питание не исчезает');
  expect(bodyProof([...records,{kind:'guide',position:'A',value:40,afterRepair:false}],'windowJam')).toBe(true);
 });
 it('repeated clicks do not increase unique observation count; before/after remain distinct',()=>{
  const records=observed('doorHarness'),after=observed('doorHarness',true);
  expect(bodyLatest([...records,...records,...after,...after])).toHaveLength(12);
  expect(bodyChecks([...records,...records,...after],true).filter(c=>c.record)).toHaveLength(6);
  expect(bodyMissingText([...records,...after],true)).toContain('направляющей');
 });
});