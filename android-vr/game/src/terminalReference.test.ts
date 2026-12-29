import {describe,it,expect} from 'vitest';
import {searchTerminals,TERMINALS,RELAY_TERMINALS} from './terminalReference';
import {POINTS,initialState,voltage,reduce,hasProof} from './model';
import {meterPoints} from './instrument';
import {classicPlan} from './orderEvidence';
describe('functional terminal reference',()=>{
 it('has unique codes, supports exact and Cyrillic suffix search and categories',()=>{
  expect(new Set(TERMINALS.map(t=>t.code)).size).toBe(TERMINALS.length);
  expect(searchTerminals('87')[0].code).toBe('87');expect(searchTerminals('87а')[0].code).toBe('87a');
  expect(searchTerminals('масса').some(t=>t.code==='31')).toBe(true);
  expect(searchTerminals('15','Питание')[0].code).toBe('15');expect(searchTerminals('','Реле').every(t=>t.categories.includes('Реле'))).toBe(true);
  expect(searchTerminals('xyz_not_terminal')).toEqual([]);
 });
 it('labels only actual modeled points, with four independent relay terminals',()=>{
  for(const [point,code] of Object.entries(RELAY_TERMINALS))expect(POINTS[point as keyof typeof POINTS]).toContain('K1/'+code);
  expect(meterPoints('relay')).toEqual(expect.arrayContaining(Object.keys(RELAY_TERMINALS)));
  expect(meterPoints('ground')).not.toContain('relayReturn');
  expect(POINTS.batteryPlus).toContain('30');expect(POINTS.batteryMinus).toContain('31');expect(POINTS.starterPlus).toContain('30');
  expect(POINTS.ntcSupply).not.toContain('15');expect(POINTS.lampPlus).not.toContain('15');
 });
 for(const [seed,fault,winding] of [[7,'relay',12.4],[8,'relayControl',0]] as const){
  it('accepts actual 86–85 winding measurement without breaking legacy return evidence: '+fault,()=>{
   let s={...initialState(seed),phase:'diagnose' as const,lights:true,tool:true,mode:'V' as const};
   expect(voltage(s,'relayReturn','batteryMinus')).toBe(0);expect(voltage(s,'relayCoil','relayReturn')).toBe(winding);
   const records=[['relayIn','batteryMinus'],['relayIn','relayOut'],['relayCoil','relayReturn']] as const;
   const readings=records.map(([red,black])=>({red,black,value:voltage(s,red,black),lights:true,afterRepair:false}));
   const with85={...s,readings};expect(hasProof(with85,fault)).toBe(true);expect(classicPlan(with85,false).rows.every(r=>r.recorded)).toBe(true);
   const legacy={...with85,readings:[...readings.slice(0,2),{...readings[2],black:'batteryMinus' as const}]};
   expect(hasProof(legacy,fault)).toBe(true);expect(classicPlan(legacy,false).rows.every(r=>r.recorded)).toBe(true);
   expect(reduce(with85,{type:'diagnose',fault}).phase).toBe('repair');
  });
 }
});
