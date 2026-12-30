import {type ConnectorAction} from './doorWork';
import {isHarnessFault,defectiveSegment,HARNESS_SEGMENTS,type HarnessAction,type HarnessFault} from './harnessModel';
import {SLEEP_POINTS,type ClampWire} from './instrument';
import {describe,expect,it} from 'vitest';
import {initialState,reduce,availableOrders,completedSeeds,voltage,controlLamp,LAMP_PRICE,hasProof,hasRetest,loadSave,type Action,type GameState,type Fault,type Point} from './model';
const apply=(s:GameState,...a:Action[])=>a.reduce(reduce,s);
const take=(seed:number)=>apply(initialState(seed),{type:'start',seed},{type:'takeTool'},{type:'toggleLights'});
const sample=(s:GameState,mode:'V'|'AC'|'mV'|'clamp',red?:Point,black?:Point,wire?:ClampWire)=>{
 if(!s.tool)s=reduce(s,{type:'takeTool'});s=reduce(s,{type:'mode',mode});
 if(mode==='clamp')s=reduce(s,{type:'clamp',wire:wire!});else{s=reduce(s,{type:'probe',point:red!});s=reduce(s,{type:'probe',point:black!});}
 return apply(s,{type:'measure'},{type:'clearProbes'});
};
const measure=(s:GameState,red:Point,black:Point)=>apply(s,{type:'clearProbes'},{type:'probe',point:red},{type:'probe',point:black},{type:'measure'});
const repairContact=(s:GameState)=>{
 if(!s.contactWork)return s;
 const method=s.variant==='ground'?'clean':'replace';
 s=apply(s,{type:'contactWork',action:{type:'observe',area:'face'}},{type:'contactWork',action:{type:'observe',area:'seat'}},{type:'contactWork',action:{type:'method',method}});
 if(method==='replace')s=apply(s,{type:'contactWork',action:{type:'part',part:'A'}});
 for(const type of ['work','check'] as const)for(const area of ['face','seat'] as const)s=apply(s,{type:'contactWork',action:{type,area}});
 return s;
};
const repairHarness=(s:GameState,f:HarnessFault)=>{
 const seg=HARNESS_SEGMENTS.find(x=>x.id===defectiveSegment(f))!;
 const act=(action:HarnessAction)=>{s=reduce(s,{type:'harness',action});};
 act({type:'disconnect',node:'F1'});act({type:'disconnect',node:'L1'});act({type:'transmitter',connect:true,node:'F1'});
 act({type:'node',node:seg.a});act({type:'node',node:seg.b});act({type:'transmitter',connect:false});act({type:'tool',tool:'tester'});act({type:'node',node:seg.a});act({type:'node',node:seg.b});
 act({type:'segment',segment:seg.id});act({type:'confirm'});act({type:'tool',tool:'cutters'});act({type:'segment',segment:seg.id});act({type:'wire',wire:'A'});
 for(const tool of ['stripper','sleeve','crimper','heater','inspect'] as const){act({type:'tool',tool});act({type:'joint',joint:'left'});act({type:'joint',joint:'right'});}
 act({type:'reconnect',node:'F1'});act({type:'reconnect',node:'L1'});
 expect(s.harness?.phase).toBe('ready');return s;
};
describe('independent educational fixtures',()=>{
 it('ground: battery 12.4 V, lamp drop 9.2 V, ground loss 3.2 V',()=>{
  const s=take(0);expect(voltage(s,'batteryPlus','batteryMinus')).toBe(12.4);
  expect(voltage(s,'lampPlus','lampMinus')).toBe(9.2);
  expect(voltage(s,'lampMinus','batteryMinus')).toBe(3.2);
  expect(voltage(s,'batteryPlus','lampPlus')).toBe(0);
 });
 it('supply: same symptom, loss is on positive side',()=>{
  const s=take(1);expect(voltage(s,'lampPlus','lampMinus')).toBe(9.2);
  expect(voltage(s,'batteryPlus','lampPlus')).toBe(3.2);
  expect(voltage(s,'batteryMinus','lampMinus')).toBe(0);
 });
 it('unloaded, reversed and identical points',()=>{
  const s=take(0);expect(voltage(s,'batteryMinus','lampMinus')).toBe(-3.2);
  expect(voltage(s,'lampMinus','lampMinus')).toBe(0);
  const off=reduce(s,{type:'toggleLights'});expect(voltage(off,'lampMinus','batteryMinus')).toBe(0);
 });
});
describe('full order and safety',()=>{
 for(const [seed,fault,red,black] of [[0,'ground','lampMinus','batteryMinus'],[1,'supply','batteryPlus','lampPlus']] as const){
  it('complete '+fault,()=>{
   let s=take(seed);
   expect(reduce(s,{type:'diagnose',fault}).phase).toBe('diagnose');
   s=measure(s,'lampPlus','lampMinus');expect(hasProof(s,fault)).toBe(false);
   s=measure(s,red,black);expect(hasProof(s,fault)).toBe(true);
   expect(reduce(s,{type:'diagnose',fault:fault==='ground'?'supply':'ground'}).phase).toBe('diagnose');
   s=reduce(s,{type:'diagnose',fault});expect(s.phase).toBe('repair');
   expect(reduce(s,{type:'repair',fault}).repaired).toBe(false);
   s=apply(s,{type:'toggleLights'},{type:'clearProbes'});
   expect(reduce(s,{type:'repair',fault}).repaired).toBe(false);
   s=apply(s,{type:'isolate'});if(isHarnessFault(fault))s=repairHarness(s,fault);s=repairContact(s);s=apply(s,{type:'repair',fault});
   expect(s.phase).toBe('retest');expect(s.repaired).toBe(true);
   expect(reduce(s,{type:'finish'}).phase).toBe('retest');
   s=apply(s,{type:'isolate'},{type:'toggleLights'});s=measure(s,'lampPlus','lampMinus');
   expect(hasRetest(s)).toBe(true);s=reduce(s,{type:'finish'});
   expect(s.phase).toBe('done');expect(s.xp).toBe(100);expect(s.cash).toBe(1500);
   expect(reduce(s,{type:'finish'}).xp).toBe(100);expect(loadSave(JSON.stringify(s))).toEqual(s);
  });
 }
 it('rejects corrupt saves and unloaded evidence',()=>{
  expect(loadSave(null)).toBe(null);expect(loadSave('{"version":1}')).toBe(null);
  const s=measure(reduce(take(0),{type:'toggleLights'}),'lampMinus','batteryMinus');
  expect(hasProof(s,'ground')).toBe(false);
 });
});

describe('Open circuits and actual isolation',()=>{
 for(const [seed,fault,red,black,other] of [[2,'fuse','fuseIn','fuseOut','wire'],[3,'wire','fuseOut','lampPlus','fuse']] as const){
  it('localizes '+fault+' and restores normal load',()=>{
   let s=take(seed);
   expect(voltage(s,'lampPlus','lampMinus')).toBe(0);
   expect(voltage(s,'batteryPlus','batteryMinus')).toBe(12.4);
   s=measure(s,'batteryPlus','lampPlus');
   expect(hasProof(s,'supply')).toBe(false);
   expect(hasProof(s,fault)).toBe(false);
   s=measure(s,red,black);
   expect(hasProof(s,fault)).toBe(true);expect(hasProof(s,other)).toBe(false);
   s=apply(s,{type:'diagnose',fault},{type:'toggleLights'},{type:'clearProbes'});
   expect(voltage(s,'fuseIn','batteryMinus')).toBe(12.4);
   expect(reduce(s,{type:'repair',fault}).phase).toBe('repair');
   s=apply(s,{type:'isolate'});expect(voltage(s,'fuseIn','batteryMinus')).toBe(0);
   if(isHarnessFault(fault))s=repairHarness(s,fault);
   s=apply(s,{type:'repair',fault},{type:'isolate'},{type:'toggleLights'});
   s=measure(s,'lampPlus','lampMinus');expect(hasRetest(s)).toBe(true);
   expect(reduce(s,{type:'finish'}).phase).toBe('done');
  });
 }
});

describe('Starter equivalent and progression',()=>{
 const loaded=(s:GameState)=>apply(s,{type:'toggleLights'});
 it('low battery fixture requires both resting and loaded readings',()=>{
  let s=apply(initialState(4),{type:'start',seed:4},{type:'takeTool'});
  expect(voltage(s,'batteryPlus','batteryMinus')).toBe(12);
  s=measure(s,'batteryPlus','batteryMinus');expect(hasProof(s,'battery')).toBe(false);
  s=loaded(s);expect(voltage(s,'batteryPlus','batteryMinus')).toBe(7.74);
  s=measure(s,'batteryPlus','batteryMinus');expect(hasProof(s,'battery')).toBe(true);
  expect(hasProof(s,'starterSupply')).toBe(false);expect(hasProof(s,'starterGround')).toBe(false);
 });
 for(const [seed,fault,red,black] of [[5,'starterSupply','batteryPlus','starterPlus'],[6,'starterGround','starterMinus','batteryMinus']] as const){
  it('starter cable '+fault+' evidence and safe repair',()=>{
   let s=take(seed);expect(voltage(s,'batteryPlus','batteryMinus')).toBe(11.42);
   expect(voltage(s,red,black)).toBe(3.54);s=measure(s,red,black);
   expect(hasProof(s,fault)).toBe(false);
   s=measure(s,'batteryPlus','batteryMinus');expect(hasProof(s,fault)).toBe(true);
   expect(hasProof(s,'battery')).toBe(false);
   s=apply(s,{type:'diagnose',fault},{type:'toggleLights'},{type:'clearProbes'});
   expect(reduce(s,{type:'repair',fault}).phase).toBe('repair');
   s=apply(s,{type:'isolate'});s=repairContact(s);s=apply(s,{type:'repair',fault},{type:'isolate'},{type:'toggleLights'});
   s=measure(s,'starterPlus','starterMinus');expect(voltage(s,'starterPlus','starterMinus')).toBe(10.96);
   expect(hasRetest(s)).toBe(true);s=reduce(s,{type:'finish'});expect(s.phase).toBe('done');
   if(seed===6)expect(reduce(s,{type:'nextOrder',seed:7}).seed).toBe(7);
  });
 }
});

describe('Shop and separate load test',()=>{
 it('catalog requires visit, purchase requires game funds and is not duplicated',()=>{
  let s={...initialState(0),cash:1500};
  expect(reduce(s,{type:'buyLamp'}).ownedLamp).toBe(false);
  s=reduce(s,{type:'visitShop'});
  expect(reduce({...s,cash:0},{type:'buyLamp'}).ownedLamp).toBe(false);
  s=reduce(s,{type:'buyLamp'});expect(s.ownedLamp).toBe(true);expect(s.cash).toBe(1500-LAMP_PRICE);
  expect(reduce(s,{type:'buyLamp'}).cash).toBe(s.cash);
  s=reduce({...s,phase:'done'},{type:'nextOrder',seed:1});expect(s.ownedLamp).toBe(true);
  s=reduce(s,{type:'start',seed:1});expect(s.ownedLamp).toBe(true);
  expect(loadSave(JSON.stringify(s))).toEqual(s);
 });
 it('control lamp loads the circuit even with main load off',()=>{
  const s=initialState(0);
  expect(voltage(s,'lampPlus','lampMinus')).toBe(12.4);
  const unloadedMain=controlLamp(s);expect(unloadedMain.condition).toBe('dim');expect(unloadedMain.relative).toBeLessThan(90);
  const loadedMain=controlLamp({...s,lights:true});expect(loadedMain.voltage).toBeLessThan(unloadedMain.voltage);
  expect(controlLamp({...s,repaired:true}).condition).toBe('bright');
  expect(controlLamp({...s,isolated:true}).condition).toBe('off');
  expect(controlLamp(initialState(2)).condition).toBe('off');
 });
 it('control lamp never substitutes proof or works on starter',()=>{
  let s=apply(initialState(0),{type:'start',seed:0});s={...s,ownedLamp:true};
  s=apply(s,{type:'takeLamp'},{type:'lampMode',mode:'load'},{type:'probe',point:'lampPlus'},{type:'probe',point:'lampMinus'},{type:'testLamp'});expect(s.lastLamp?.condition).toBe('dim');expect(s.readings).toHaveLength(0);
  expect(reduce(s,{type:'diagnose',fault:'ground'}).phase).toBe('diagnose');
  const starter={...take(4),ownedLamp:true};expect(reduce(starter,{type:'testLamp'}).lastLamp).toBeUndefined();
  s=apply(s,{type:'returnLamp'},{type:'takeTool'},{type:'probe',point:'batteryPlus'});
  expect(reduce(s,{type:'testLamp'}).message).toContain('Сними щупы');
 });
});

describe('common relay power and control',()=>{
 for(const [seed,fault,coil,other] of [[7,'relay',12.4,'relayControl'],[8,'relayControl',0,'relay']] as const){
  it('proves '+fault+' independently',()=>{
   let s=take(seed);
   expect(voltage(s,'relayIn','batteryMinus')).toBe(12.4);
   expect(voltage(s,'relayOut','batteryMinus')).toBe(0);
   expect(voltage(s,'relayCoil','batteryMinus')).toBe(coil);
   s=measure(s,'relayIn','relayOut');expect(hasProof(s,fault)).toBe(false);
   s=measure(s,'relayIn','batteryMinus');expect(hasProof(s,fault)).toBe(false);
   s=measure(s,'relayCoil','batteryMinus');expect(hasProof(s,fault)).toBe(true);expect(hasProof(s,other)).toBe(false);
   s=apply(s,{type:'diagnose',fault},{type:'toggleLights'},{type:'clearProbes'},{type:'isolate'},{type:'repair',fault},{type:'isolate'},{type:'toggleLights'});
   s=measure(s,'lampPlus','lampMinus');expect(hasRetest(s)).toBe(true);expect(voltage(s,'relayCoil','batteryMinus')).toBe(12.4);
   s=reduce(s,{type:'finish'});expect(s.phase).toBe('done');expect(s.lights).toBe(false);
   if(seed===8)expect(reduce(s,{type:'nextOrder',seed:9}).seed).toBe(9);
  });
 }
});

describe('persistent evidence archive and NPC encounters',()=>{
 it('completing an order archives actual before/after readings once',()=>{
  let s=take(0);s=reduce(s,{type:'meetNpc',npc:'master'});s=reduce(s,{type:'meetNpc',npc:'master'});
  expect(s.knownNPCs).toEqual(['master']);
  s=measure(s,'lampMinus','batteryMinus');s=apply(s,{type:'diagnose',fault:'ground'},{type:'toggleLights'},{type:'clearProbes'},{type:'isolate'});s=repairContact(s);s=apply(s,{type:'repair',fault:'ground'},{type:'isolate'},{type:'toggleLights'});
  s=measure(s,'lampPlus','lampMinus');s=reduce(s,{type:'finish'});
  expect(s.history).toHaveLength(1);expect(s.history?.[0].measurements.map(x=>x.value)).toEqual([3.2,12.4]);
  expect(s.history?.[0].measurements[1].afterRepair).toBe(true);expect(reduce(s,{type:'finish'}).history).toHaveLength(1);
  s=apply(s,{type:'nextOrder',seed:1},{type:'start',seed:1});expect(s.history).toHaveLength(1);expect(s.knownNPCs).toEqual(['master']);
  expect(loadSave(JSON.stringify(s))).toEqual(s);
 });
});

describe('practice state',()=>{
 it('full practice order pays no additional XP or money and cannot advance campaign',()=>{
  let s=reduce(initialState(),{type:'practiceSetup',seed:0,ownedLamp:true,shopKnown:true});
  expect(s.practice).toBe(true);s=apply(s,{type:'start',seed:0},{type:'takeTool'},{type:'toggleLights'});
  s=measure(s,'lampMinus','batteryMinus');s=apply(s,{type:'diagnose',fault:'ground'},{type:'toggleLights'},{type:'clearProbes'},{type:'isolate'});s=repairContact(s);s=apply(s,{type:'repair',fault:'ground'},{type:'isolate'},{type:'toggleLights'});
  s=measure(s,'lampPlus','lampMinus');s=reduce(s,{type:'finish'});
  expect(s.phase).toBe('done');expect(s.xp).toBe(0);expect(s.cash).toBe(0);expect(reduce(s,{type:'nextOrder'})).toEqual(s);
 });
});
describe('legacy saved multi-tool mixture orders',()=>{
 for(const [seed,fault,wrong] of [[9,'intakeLeak','fuelSupply'],[10,'fuelSupply','intakeLeak']] as const){
  it('mixture evidence and repeat tests '+fault,()=>{
   let s=apply(initialState(seed),{type:'start',seed});delete s.trim; // save predating W40, old evidence path preserved
   expect(reduce(s,{type:'scanMixture',regime:'idle'}).mixture).toHaveLength(0);
   s=apply(s,{type:'toggleLights'},{type:'scanMixture',regime:'idle'},{type:'scanMixture',regime:'load'},{type:'fuelMixture'});
   expect(hasProof(s,fault)).toBe(false);
   expect(reduce(s,{type:'smokeMixture',zone:'впускной стык'}).mixture).toHaveLength(3);
   s=apply(s,{type:'toggleLights'},{type:'isolate'},{type:'smokeMixture',zone:'впускной стык'},{type:'smokeMixture',zone:'вакуумная ветвь'},{type:'smokeMixture',zone:'корпус фильтра'});
   expect(hasProof(s,fault)).toBe(true);expect(hasProof(s,wrong)).toBe(false);
   s=apply(s,{type:'diagnose',fault},{type:'repair',fault});expect(s.phase).toBe('retest');
   s=apply(s,{type:'smokeMixture',zone:'впускной стык'},{type:'smokeMixture',zone:'вакуумная ветвь'},{type:'smokeMixture',zone:'корпус фильтра'},{type:'isolate'},{type:'toggleLights'},{type:'scanMixture',regime:'idle'},{type:'scanMixture',regime:'load'},{type:'fuelMixture'});
   expect(hasRetest(s)).toBe(true);s=reduce(s,{type:'finish'});expect(s.phase).toBe('done');expect(s.history?.[0].mixture).toHaveLength(12);
  });
 }
});

describe('scope and motor tester orders',()=>{
 for(const [seed,fault,wrong] of [[11,'signalDropout','cylinderWeak'],[12,'cylinderWeak','signalDropout']] as const){
  it('requires three independent records '+fault,()=>{
   let s=take(seed);expect(reduce(s,{type:'recordSignal',kind:'scope',settings:{timeDiv:.5,voltDiv:1,channels:false,trigger:false}}).signal).toHaveLength(0);
   expect(reduce(s,{type:'recordSignal',kind:'scope',settings:{timeDiv:2,voltDiv:1,channels:true,trigger:false}}).signal).toHaveLength(0);
   s=apply(s,{type:'scopeProbe',node:'scopeSource'},{type:'scopeProbe',node:'scopeReceived'},{type:'scopeProbe',node:'scopeGround'},{type:'recordSignal',kind:'scope',settings:{timeDiv:2,voltDiv:1,channels:true,trigger:false}},{type:'recordSignal',kind:'motor'});expect(hasProof(s,fault)).toBe(false);
   s=apply(s,{type:'toggleLights'},{type:'scopeClear'},{type:'isolate'},{type:'recordSignal',kind:'mechanical',mechanical:{profile:'matched',cursors:[3,4,5,3]}});expect(hasProof(s,fault)).toBe(true);expect(hasProof(s,wrong)).toBe(false);
   s=apply(s,{type:'diagnose',fault},{type:'repair',fault},{type:'isolate'},{type:'toggleLights'});
   s=apply(s,{type:'scopeProbe',node:'scopeSource'},{type:'scopeProbe',node:'scopeReceived'},{type:'scopeProbe',node:'scopeGround'},{type:'recordSignal',kind:'scope',settings:{timeDiv:2,voltDiv:1,channels:true,trigger:false}},{type:'recordSignal',kind:'motor'},{type:'toggleLights'},{type:'scopeClear'},{type:'isolate'},{type:'recordSignal',kind:'mechanical',mechanical:{profile:'matched',cursors:[3,4,5,3]}},{type:'isolate'},{type:'toggleLights'});
   expect(hasRetest(s)).toBe(true);s=reduce(s,{type:'finish'});expect(s.phase).toBe('done');expect(s.history?.[0].signal).toHaveLength(6);
  });
 }
});

describe('calibration specialization rewards',()=>{
 it('gates by skill and does not pay again for the same result',()=>{
  const act=(s:GameState,action:import('./tuningCareer').CareerAction)=>reduce(s,{type:'tuningCareer',action});
  expect(act(initialState(),{type:'accept'}).tuningCareer).toBeUndefined();
  let s={...initialState(),xp:900,advancedBadges:['tuning'] as import('./advancedModel').LabId[]};
  let game:GameState=s;
  game=act(game,{type:'accept'});game=act(game,{type:'inspect'});
  for(const mode of [0,1,2] as const)game=act(game,{type:'reference',mode});
  game=act(game,{type:'edit',mode:1,value:104});for(const mode of [0,1,2] as const)game=act(game,{type:'test',mode});
  game=act(game,{type:'submit'});expect(game.xp).toBe(1100);expect(game.cash).toBe(2500);expect(act(game,{type:'submit'}).cash).toBe(2500);
  expect(loadSave(JSON.stringify(game))?.tuningCareer?.reports).toHaveLength(1);
 });
});

it('Lena side quest is optional and pays only once',()=>{
 let s=initialState();expect(reduce(s,{type:'cafeQuest',action:'accept'}).cafeQuest).toBeUndefined();
 const read=(red:string):import('./cafeQuest').CafeAction=>({type:'meter',meter:{mode:'V',red,black:'gnd',wire:null,next:'red'}});
 const actions:import('./cafeQuest').CafeAction[]=['discover','accept','inspect',read('source'),{type:'position',position:'A'},read('load'),{type:'position',position:'B'},read('load'),'conclude','repair',{type:'position',position:'A'},read('load'),{type:'position',position:'B'},read('load'),'finish'];
 for(const action of actions)s=reduce(s,{type:'cafeQuest',action});
 expect(s.xp).toBe(80);expect(s.cash).toBe(500);expect(reduce(s,{type:'cafeQuest',action:'finish'}).xp).toBe(80);expect(loadSave(JSON.stringify(s))?.cafeQuest?.phase).toBe('done');
});
it('course exercise evidence persists without advancing or paying an order',()=>{
 let s=reduce(initialState(),{type:'completeCourseLab',lab:'divider'});s=reduce(s,{type:'completeCourseLab',lab:'pullup'});s=reduce(s,{type:'completeCourseLab',lab:'divider'});
 expect(s.courseBadges).toEqual(['divider','pullup']);expect(s.xp).toBe(0);
 s=reduce(s,{type:'start',seed:0});expect(loadSave(JSON.stringify(s))?.courseBadges).toEqual(['divider','pullup']);
});
describe('full sleep orders',()=>{
 for(const [seed,fault,other] of [[13,'sleepLeak','awakeModule'],[14,'awakeModule','sleepLeak']] as const){
  it('requires waiting and independent evidence '+fault,()=>{
   let s=sample(apply(initialState(seed),{type:'start',seed}),'clamp',undefined,undefined,'batteryCable');
   expect(hasProof(s,fault)).toBe(false);s=sample(apply(s,{type:'sleepWait'}),'clamp',undefined,undefined,'batteryCable');s=reduce(s,{type:'sleepRecord',kind:'status'});
   for(const branch of ['body','audio','comfort'] as const)s=sample(s,'mV',...SLEEP_POINTS[branch]);
   expect(hasProof(s,fault)).toBe(true);expect(hasProof(s,other)).toBe(false);
   s=apply(s,{type:'diagnose',fault},{type:'isolate'},{type:'repair',fault},{type:'isolate'},{type:'sleepWait'});s=sample(s,'clamp',undefined,undefined,'batteryCable');s=reduce(s,{type:'sleepRecord',kind:'status'});
   for(const branch of ['body','audio','comfort'] as const)s=sample(s,'mV',...SLEEP_POINTS[branch]);
   expect(hasRetest(s)).toBe(true);s=reduce(s,{type:'finish'});expect(s.phase).toBe('done');expect(s.history?.[0].sleep).toHaveLength(11);
  });
 }
});
describe('charge orders from M05',()=>{
 for(const [seed,fault,wrong] of [[15,'chargeControl','chargeRipple'],[16,'chargeRipple','chargeControl']] as const){
  it('DC and ripple evidence for '+fault,()=>{
   let state=apply(initialState(seed),{type:'start',seed});
   const observe=(x:GameState,rest=true)=>{if(rest)x=sample(reduce(x,{type:'chargeMode',mode:'off'}),'V','batteryPlus','batteryMinus');x=sample(reduce(x,{type:'chargeMode',mode:'idle'}),'V','batteryPlus','batteryMinus');x=sample(reduce(x,{type:'chargeMode',mode:'load'}),'V','batteryPlus','batteryMinus');x=sample(x,'V','generatorPlus','generatorCase');return sample(x,'AC','generatorPlus','generatorCase');};
   state=observe(state);expect(hasProof(state,fault)).toBe(true);expect(hasProof(state,wrong)).toBe(false);
   state=apply(state,{type:'diagnose',fault},{type:'chargeMode',mode:'off'},{type:'isolate'},{type:'repair',fault},{type:'isolate'});
   state=observe(state,false);expect(hasRetest(state)).toBe(false);expect(reduce(state,{type:'finish'}).message).toContain('АКБ DC · Двигатель остановлен');state=sample(reduce(state,{type:'chargeMode',mode:'off'}),'V','batteryPlus','batteryMinus');expect(hasRetest(state)).toBe(true);state=reduce(state,{type:'finish'});expect(state.phase).toBe('done');expect(state.history?.[0].charge).toHaveLength(10);
  });
 }
});
const repairConnector=(state:GameState)=>{
 let s=state;
 const action=(action:ConnectorAction)=>{s=reduce(s,{type:'connector',action});};
 const check=()=>{for(const position of ['A','B'] as const){s=reduce(s,{type:'bodyPosition',position});for(const pin of ['1','2'] as const){action({type:'probe',point:`${pin}-front`});action({type:'probe',point:`${pin}-rear`});}}};
 action({type:'unplug'});check();action({type:'confirm',pin:'1'});action({type:'lock'});action({type:'tool',tool:'extractor'});action({type:'pin',pin:'1'});action({type:'part',part:'A'});
 for(const tool of ['stripper','crimper','inspect'] as const){action({type:'tool',tool});action({type:'wire'});}
 action({type:'pin',pin:'1'});action({type:'pull'});action({type:'tool',tool:'tester'});check();action({type:'lock'});action({type:'replug'});
 expect(s.doorWork?.connector.stage).toBe('complete');return s;
};
describe('two body actuator orders',()=>{
 for(const [seed,fault,wrong] of [[17,'doorHarness','windowJam'],[18,'windowJam','doorHarness']] as const){
  it('compare two positions and mechanical check '+fault,()=>{
   let state=apply(initialState(seed),{type:'start',seed},{type:'bodyCommand'});
   const electrical=(x:GameState)=>{for(const position of ['A','B'] as const){x=reduce(x,{type:'bodyPosition',position});x=sample(x,'V','doorMotorPlus','doorMotorMinus');x=sample(x,'clamp',undefined,undefined,'motorWire');x=reduce(x,{type:'bodyRecord',kind:'motion'});}return x;};
   state=electrical(state);expect(hasProof(state,fault)).toBe(false);
   state=electrical(state);expect(state.body).toHaveLength(6);
   expect(reduce(state,{type:'diagnose',fault}).message).toContain('направляющей');
   expect(reduce(state,{type:'diagnose',fault:wrong}).message).toContain(fault==='doorHarness'?'0 В и 0 А':'12,4 В, повышенный ток 10 А');
   state=apply(state,{type:'bodyCommand'},{type:'isolate'},{type:'bodyRecord',kind:'guide'});expect(hasProof(state,fault)).toBe(true);expect(hasProof(state,wrong)).toBe(false);
   state=reduce(state,{type:'diagnose',fault});
   if(fault==='doorHarness')state=repairConnector(state);
   state=apply(state,{type:'repair',fault},{type:'isolate'},{type:'bodyCommand'});
   state=electrical(state);state=sample(reduce(state,{type:'bodyPosition',position:'A'}),'V','doorMotorPlus','doorMotorMinus');expect(hasRetest(state)).toBe(false);expect(reduce(state,{type:'finish'}).message).toContain('направляющей');
   state=apply(state,{type:'bodyCommand'},{type:'isolate'},{type:'bodyRecord',kind:'guide'});expect(hasRetest(state)).toBe(true);state=reduce(state,{type:'finish'});expect(state.phase).toBe('done');expect(state.history?.[0].body).toHaveLength(14);
  });
 }
});
it('W27 new course badges survive saves without rewards or duplicates',()=>{
 let s=initialState(0);s=reduce(s,{type:'completeCourseLab',lab:'pwm'});s=reduce(s,{type:'completeCourseLab',lab:'reverse'});
 s=reduce(s,{type:'completeCourseLab',lab:'pwm'});
 expect(s.courseBadges).toEqual(['pwm','reverse']);expect(s.xp).toBe(0);expect(s.cash).toBe(0);
 expect(loadSave(JSON.stringify(s))?.courseBadges).toEqual(['pwm','reverse']);
});

describe('varied campaign and legacy recovery',()=>{
 it('first four suggested orders use different systems; completed IDs remain stable',()=>{
  let s=initialState();
  const route:number[]=[];
  for(let n=0;n<4;n++){route.push(s.seed);s={...s,phase:'done',xp:s.xp+100,completed:[...completedSeeds(s),s.seed]};s=reduce(s,{type:'nextOrder'});}
  expect(route).toEqual([0,4,17,13]);
  expect(s.seed).toBe(2);expect(completedSeeds(s).sort((a,b)=>a-b)).toEqual([0,4,13,17]);expect(s.xp).toBe(400);
  expect(loadSave(JSON.stringify(s))).toEqual(JSON.parse(JSON.stringify(s)));
 });
 it('migrates old four completed headlight jobs, not skipped seed IDs',()=>{
  const s={...initialState(4),xp:400,cash:6000};
  expect(completedSeeds(s)).toEqual([0,1,2,3]);
  expect(availableOrders(s)[0]).toBe(4);
  expect(completedSeeds(reduce(s,{type:'start',seed:4}))).toEqual([0,1,2,3]);
 });
 it('one-time recovery restores reported XP without forging measurement archive',()=>{
  const s=reduce(initialState(),{type:'recoverIntro'});
  expect(s.xp).toBe(400);expect(s.cash).toBe(6000);expect(s.seed).toBe(4);expect(s.history).toEqual([]);
  expect(s.completed).toEqual([0,1,2,3]);expect(reduce(s,{type:'recoverIntro'})).toEqual(s);
  expect(loadSave(JSON.stringify(s))?.recoveredIntro).toBe(true);
 });
});