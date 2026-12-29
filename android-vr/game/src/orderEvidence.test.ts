import {describe,it,expect} from 'vitest';
import {initialState,reduce,hasProof,hasRetest,loadSave,FAULTS,type GameState,type Action,type Point} from './model';
import {careerEvidence,orderMissing,failedEvidence,retestCondition} from './orderEvidence';
import {SMOKE_ZONES} from './advancedModel';
import {SENSOR_POINTS} from './instrument';
const actions=(s:GameState,...a:Action[])=>a.reduce(reduce,s);
const start=(seed:number)=>reduce(initialState(seed),{type:'start',seed});
const sample=(s:GameState,red:Point,black:Point)=>actions(s,{type:'clearProbes'},{type:'probe',point:red},{type:'probe',point:black},{type:'measure'},{type:'clearProbes'});
const plan=(s:GameState)=>careerEvidence(s,s.repaired);
const count=(s:GameState)=>plan(s).rows.filter(r=>r.recorded).length;
describe('record-based and phase-aware career evidence',()=>{
 it('neutral routes do not distinguish the hidden cause inside a family',()=>{
  for(const seeds of [[0,1,2,3],[4,5,6],[7,8],[9,10],[11,12],[19,20],[23,24]]){
   const a=careerEvidence(start(seeds[0]));
   for(const seed of seeds)expect(careerEvidence(start(seed))).toEqual(a);
  }
 });
 it('light: count optional routes independently, reject wrong recorded hypothesis and require new load reading only',()=>{
  let s=actions(start(0),{type:'takeTool'});
  expect(plan(s).alternative).toBe(true);
  s=sample(s,'lampMinus','batteryMinus');expect(count(s)).toBe(0);expect(orderMissing(s,false,'ground')).toContain('при включённых фарах');
  s=actions(s,{type:'toggleLights'});s=sample(s,'batteryPlus','lampPlus');
  expect(count(s)).toBe(1);expect(failedEvidence(s,'supply')).toContain('0,00 В');
  expect(reduce(s,{type:'diagnose',fault:'supply'}).phase).toBe('diagnose');
  s=sample(s,'batteryMinus','lampMinus');expect(count(s)).toBe(2);expect(hasProof(s,'ground')).toBe(true);
  for(let i=0;i<90;i++)s=sample(s,'batteryMinus','lampMinus');
  expect(count(s)).toBe(2);expect(s.readings.length).toBe(3);
  s=actions(s,{type:'diagnose',fault:'ground'},{type:'toggleLights'},{type:'isolate'});for(const area of ['face','seat'] as const)s=actions(s,{type:'contactWork',action:{type:'observe',area}});s=actions(s,{type:'contactWork',action:{type:'method',method:'clean'}});for(const type of ['work','check'] as const)for(const area of ['face','seat'] as const)s=actions(s,{type:'contactWork',action:{type,area}});s=actions(s,{type:'repair',fault:'ground'});
  expect(count(s)).toBe(0);expect(orderMissing(s,true)).toContain('Напряжение фары');
  s=actions(s,{type:'isolate'},{type:'toggleLights'});s=sample(s,'lampPlus','lampMinus');expect(count(s)).toBe(1);expect(hasRetest(s)).toBe(true);
  s=actions(s,{type:'toggleLights'});expect(reduce(s,{type:'finish'}).message).toBe('Включи фары.');
  s=actions(s,{type:'toggleLights'},{type:'finish'});expect(s.phase).toBe('done');expect(s.xp).toBe(100);
 });
 it('starter: missing rest and loaded voltage are distinguished; cable route requires loaded battery, not unrelated ground',()=>{
  let s=actions(start(5),{type:'takeTool'},{type:'toggleLights'});
  s=sample(s,'batteryPlus','batteryMinus');
  expect(orderMissing(s,false,'starterSupply')).toContain('АКБ + ↔ плюс стартера');
  expect(orderMissing(s,false,'starterSupply')).not.toContain('масса двигателя ↔ АКБ −');
  expect(orderMissing(s,false,'battery')).toContain('без пусковой нагрузки');
  s=sample(s,'batteryPlus','starterPlus');expect(hasProof(s,'starterSupply')).toBe(true);
  expect(count(s)).toBe(2);expect(plan(s).alternative).toBe(true);
 });
 it('relay: all three named records under command, reverse probes accepted, wrong hypothesis explained from journal',()=>{
  let s=actions(start(7),{type:'takeTool'},{type:'toggleLights'});
  s=sample(s,'relayIn','relayOut');expect(orderMissing(s,false,'relay')).toContain('Обмотка реле K1: 86 ↔ 85');
  s=sample(s,'batteryMinus','relayIn');s=sample(s,'relayCoil','batteryMinus');
  expect(count(s)).toBe(3);expect(hasProof(s,'relay')).toBe(true);expect(careerEvidence(s).comparison).toContain('S1 — источник команды');expect(careerEvidence(s).rows.map(r=>r.label).join(' ')).not.toMatch(/катушк/i);
  expect(failedEvidence(s,'relayControl')).toContain('12,40 В');expect(failedEvidence(s,'relayControl')).toContain('выбранная гипотеза не подтверждается');
 });
 it('legacy mixture: actual scan/smoke conditions, duplicate records, retest without old data, restore evidence without needing to repeat',()=>{
  let s=start(9);delete s.trim;
  s=reduce(s,{type:'smokeMixture',zone:'впускной стык'});expect(count(s)).toBe(0);
  s=actions(s,{type:'toggleLights'},{type:'scanMixture',regime:'idle'},{type:'scanMixture',regime:'load'},{type:'fuelMixture'});
  for(let i=0;i<85;i++)s=reduce(s,{type:'fuelMixture'});
  expect(count(s)).toBe(3);expect(s.mixture?.length).toBe(3);expect(orderMissing(s,false)).toContain('двигатель остановлен, питание отключено');
  s=actions(s,{type:'toggleLights'},{type:'isolate'});for(const zone of SMOKE_ZONES)s=reduce(s,{type:'smokeMixture',zone});
  expect(count(s)).toBe(6);expect(hasProof(s,'intakeLeak')).toBe(true);
  expect(reduce(s,{type:'diagnose',fault:'fuelSupply'}).message).toContain('выбранная гипотеза не подтверждается');
  s=actions(s,{type:'diagnose',fault:'intakeLeak'},{type:'repair',fault:'intakeLeak'});expect(count(s)).toBe(0);
  for(const zone of SMOKE_ZONES)s=reduce(s,{type:'smokeMixture',zone});
  expect(reduce(s,{type:'finish'}).message).toContain('Коррекция: холостой ход');
  expect(loadSave(JSON.stringify(s))).toEqual(s);
  s=actions(s,{type:'isolate'},{type:'toggleLights'},{type:'scanMixture',regime:'idle'},{type:'scanMixture',regime:'load'},{type:'fuelMixture'});
  expect(count(s)).toBe(6);expect(hasRetest(s)).toBe(true);
  s=actions(s,{type:'toggleLights'});expect(reduce(s,{type:'hint'}).message).toBe('Мастер: Запусти двигатель.');
  s=actions(s,{type:'toggleLights'},{type:'finish'});expect(s.phase).toBe('done');
 });
 it('signal: missing independent check is exact and same criterion before and after',()=>{
  let s=actions(start(11),{type:'toggleLights'},{type:'recordSignal',kind:'scope',settings:{timeDiv:2,voltDiv:1,channels:true,trigger:false}});
  expect(count(s)).toBe(0);
  s=actions(s,{type:'scopeProbe',node:'scopeSource'},{type:'scopeProbe',node:'scopeReceived'},{type:'scopeProbe',node:'scopeGround'},{type:'recordSignal',kind:'scope',settings:{timeDiv:2,voltDiv:1,channels:true,trigger:false}},{type:'recordSignal',kind:'motor'});
  expect(count(s)).toBe(2);expect(orderMissing(s,false)).toContain('Независимый механический контроль');
  s=actions(s,{type:'toggleLights'},{type:'scopeClear'},{type:'isolate'},{type:'recordSignal',kind:'mechanical',mechanical:{profile:'matched',cursors:[3,4,5,3]}},{type:'diagnose',fault:'signalDropout'},{type:'repair',fault:'signalDropout'});
  expect(count(s)).toBe(0);expect(reduce(s,{type:'hint'}).message).toContain('Двухканальная запись');
 });
 it('sensor groups are unique across both positions and partial probe evidence is reported, not a false completed group',()=>{
  let s=actions(start(19),{type:'takeTool'},{type:'toggleLights'},{type:'sensorRecord',kind:'scan'});
  s=sample(s,'sensorRefSource','batteryMinus');s=sample(s,'sensorRefA','batteryMinus');
  const ref=plan(s).rows.find(r=>r.id==='A-reference')!;
  expect(ref.recorded).toBe(false);expect(ref.missingPoints).toEqual(['Опора B']);expect(count(s)).toBe(1);
  s=sample(s,'sensorRefB','batteryMinus');expect(count(s)).toBe(2);
  for(const point of [...SENSOR_POINTS.ground,...SENSOR_POINTS.signalA,...SENSOR_POINTS.signalB])s=sample(s,point,'batteryMinus');
  expect(count(s)).toBe(5);expect(orderMissing(s,false)).toContain('Положение B');
  // An older save already has grouped records but not the new individual instrument log.
  const old={...s,instrumentReadings:[]};expect(count(old)).toBe(5);
  s=actions(s,{type:'sensorMode',mode:'B'},{type:'sensorRecord',kind:'scan'});
  for(const point of Object.values(SENSOR_POINTS).flat())s=sample(s,point,'batteryMinus');
  expect(count(s)).toBe(10);expect(hasProof(s,'sensorSignal')).toBe(true);
  expect(reduce(s,{type:'diagnose',fault:'sharedReference'}).message).toContain('выбранная гипотеза не подтверждается');
 });
 it('sleep has contextual wait after complete records, body and charge do not demand a needless restart',()=>{
  expect(retestCondition({...start(13),phase:'retest',sleepMinutes:0})).toContain('20 минут');
  expect(retestCondition({...start(13),phase:'retest',sleepMinutes:20})).toBe('');
  for(const seed of [15,16,17,18])expect(retestCondition({...start(seed),phase:'retest',isolated:true})).toBe('');
 });
 it('every active family has a named retest hint and never falls back to a headlamp on unrelated systems',()=>{
  for(let seed=4;seed<FAULTS.length;seed++){
   if(seed===7||seed===8)continue; // both headlamps are the relay load
   const s={...start(seed),phase:'retest' as const,repaired:true};
   const message=reduce(s,{type:'hint'}).message;
   expect(message).toContain('после ремонта');
   expect(message).not.toContain('фаре');
   expect(message).not.toContain('фары');
  }
 });
});
