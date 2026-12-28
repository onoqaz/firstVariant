import {describe,it,expect} from 'vitest';
import {initialState,reduce,meterReading,hasProof,loadSave,type GameState,type Action,type Point} from './model';
import {meterPoints,clampWires,SENSOR_POINTS,type ClampWire} from './instrument';
const act=(s:GameState,...actions:Action[])=>actions.reduce(reduce,s);
const probe=(s:GameState,mode:'V'|'mV'|'AC',red:Point,black:Point)=>act(s,{type:'mode',mode},{type:'probe',point:red},{type:'probe',point:black});
const clamp=(s:GameState,wire:ClampWire)=>act(s,{type:'mode',mode:'clamp'},{type:'clamp',wire});
describe('one instrument, actual terminal selection and safe isolated clamp',()=>{
 it('charge: no prepared value, wrong pair is only additional evidence, polarity and mode matter',()=>{
  let s=act(initialState(15),{type:'start',seed:15},{type:'chargeMode',mode:'load'});
  expect(reduce(s,{type:'chargeRecord',kind:'battery'}).charge).toEqual([]);
  s=act(s,{type:'takeTool'});expect(meterReading(s)).toBeNull();
  s=probe(s,'V','generatorPlus','batteryPlus');expect(meterReading(s)?.value).toBe(.1);s=act(s,{type:'measure'});expect(s.charge).toEqual([]);
  s=probe(s,'V','batteryMinus','batteryPlus');expect(meterReading(s)?.value).toBe(-12.3);s=act(s,{type:'measure'});expect(s.charge?.[0].value).toBe(12.3);
  s=probe(s,'AC','generatorPlus','generatorCase');expect(meterReading(s)).toEqual({value:.12,unit:'В AC'});s=act(s,{type:'measure'});
  expect(s.charge?.some(x=>x.kind==='ripple')).toBe(true);expect(loadSave(JSON.stringify(s))?.instrumentReadings).toHaveLength(3);
 });
 it('starter: current is computed from the same equivalent circuit, only after clamp selection',()=>{
  let s=act(initialState(5),{type:'start',seed:5},{type:'takeTool'},{type:'toggleLights'},{type:'mode',mode:'clamp'});
  expect(meterReading(s)).toBeNull();s=act(s,{type:'clamp',wire:'starterCable'});expect(meterReading(s)).toEqual({value:78.75,unit:'А'});
  s=act(s,{type:'measure'});expect(s.instrumentReadings?.length).toBe(1);expect(s.readings).toEqual([]);
 });
 it('body: a clamp around two conductors is zero, not proof of a broken motor',()=>{
  let s=act(initialState(18),{type:'start',seed:18},{type:'bodyCommand'},{type:'takeTool'});
  s=act(clamp(s,'motorPair'),{type:'measure'});expect(meterReading(s)?.value).toBe(0);expect(s.body).toEqual([]);
  s=act(clamp(s,'motorWire'),{type:'measure'});expect(meterReading(s)?.value).toBe(10);expect(s.body?.[0].kind).toBe('current');
  expect(reduce(s,{type:'bodyRecord',kind:'voltage'}).body).toHaveLength(1);
  s=act(s,{type:'bodyCommand'});expect(reduce(s,{type:'isolate'}).isolated).toBe(false);
 });
 it('sleep: mV must be across same fuse, clamp total from one cable',()=>{
  let s=act(initialState(13),{type:'start',seed:13},{type:'takeTool'},{type:'sleepWait'});
  s=act(probe(s,'mV','sleepComfortIn','sleepComfortOut'),{type:'measure'});expect(meterReading(s)).toEqual({value:1.08,unit:'мВ'});expect(s.sleep?.[0].branch).toBe('comfort');
  s=act(probe(s,'mV','sleepBodyIn','sleepAudioOut'),{type:'measure'});expect(s.sleep).toHaveLength(1);
  s=act(clamp(s,'batteryCable'),{type:'measure'});expect(meterReading(s)).toEqual({value:150,unit:'мА'});
  expect(reduce(s,{type:'sleepRecord',kind:'clamp'}).sleep).toHaveLength(2);
 });
 it('sensor: individual terminals create a group only after all actual readings',()=>{
  let s=act(initialState(20),{type:'start',seed:20},{type:'toggleLights'},{type:'takeTool'});
  expect(reduce(s,{type:'sensorRecord',kind:'reference'}).sensor).toEqual([]);
  for(const point of SENSOR_POINTS.reference.slice(0,2))s=act(probe(s,'V',point,'batteryMinus'),{type:'measure'});
  expect(s.sensor).toEqual([]);
  s=act(probe(s,'V','sensorRefB','batteryMinus'),{type:'measure'});
  expect(s.sensor?.[0].values).toEqual([5,2.5,2.5]);expect(hasProof(s,'sharedReference')).toBe(false);
  expect(meterPoints(s.variant)).not.toContain('lampPlus');expect(clampWires(s.variant)).toEqual([]);
 });
});
