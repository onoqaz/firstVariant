import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,openPanel,closePanel,playerSlots,watchErrors,bagTool} from './support.mjs';
import {openBodyInspection,closeBodyInspection} from './spatial.mjs';
import {worldMeter} from './world-meter.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {summarizeActionLog} from '../../tools/action_log_report.mjs';
const points={doorMotorPlus:[-.99,1.05,-1.13,'Привод +'],doorMotorMinus:[-.99,1.05,-.58,'Привод −'],motorWire:[-1,.77,-1.12,'Отдельный провод привода']};
const mobile={viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true};
function bodyWorld(page){
 const meter=worldMeter(page,points),{id,act}=meter;
 return {...meter,position:async pos=>{const b=id('hud-body-position');if((await b.getAttribute('aria-pressed'))!==(pos==='B'?'true':'false'))await act(b);await expect(id('body-world-status')).toContainText('ДВЕРЬ '+pos);},
  voltage:async value=>{await meter.mode('V');await meter.sample('doorMotorPlus','doorMotorMinus',value);},
  current:async value=>meter.clamp('motorWire',value),
  motion:async moving=>await expect(id('body-world-status')).toContainText(moving?'СТЕКЛО ДВИЖЕТСЯ':'СТЕКЛО НЕ ДВИЖЕТСЯ'),
  open:()=>openBodyInspection(page,{touch:true}),close:()=>closeBodyInspection(page,{touch:true}),
  isolate:()=>act(id('body-service-mode')),run:()=>act(id('hud-body'))};
}
test.describe(scenarioRef('body','L1-022B').caseId,()=>{
 test.use(mobile);
 test('native window guide: actual world electrical readings, wrong repair and functional motion',async({page},testInfo)=>{
  test.setTimeout(240000);
  const scenario=scenarioRef('body','L1-022B'),errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
  const b=bodyWorld(page),{id,act}=b,g=name=>act(id('guide-'+name));expect(normal).toEqual([null,null]);await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model','vehicle.model.skoda-octavia-a4-bfq');await expect(page.getByTestId('vehicle-passport')).toBeVisible();
  await expect(id('body-summary')).toBeVisible();await closePanel(page);await expect(id('workshop-canvas')).toHaveAttribute('data-window-y','1.14');
  await bagTool(page,'meter',{touch:true,restore:false});await b.run();await b.position('B');
  await b.voltage('12.40');await b.current('10.00');await b.motion(false);
  await b.open();await expect(id('body-caption')).toBeFocused();await expect(id('instrument-panel')).toHaveCount(0);
  await g('cover');await expect(id('message')).toContainText('Останови привод');await expect(id('guide-obstruction')).toHaveCount(0);
  await b.isolate();await g('cover');await expect(id('guide-obstruction')).toBeVisible();
  await b.isolate();await expect(id('message')).toContainText('Установи внутреннюю панель');await g('reseat');await expect(id('guide-state')).toContainText('верхняя опора установлена');await g('close');await phase('Контроль результата');
  await b.isolate();await b.close();await b.run();await b.voltage('12.40');await b.current('10.00');await b.motion(false);
  await openPanel(page);await act(id('order-issue'));await phase('Контроль результата');await expect(id('message')).toContainText('Проверь направляющую');await closePanel(page);
  await b.open();await b.isolate();await g('cover');await expect(id('guide-state')).toContainText('верхняя опора установлена');await g('obstruction');await expect(id('guide-obstruction')).toHaveCount(0);await g('close');
  await b.isolate();await b.close();await b.run();await b.voltage('12.40');await b.current('4.00');await b.motion(true);
  await expect.poll(async()=>Number(await id('workshop-canvas').getAttribute('data-window-y'))).toBeLessThan(1.13);
  await testInfo.attach('cabin-window-working',{body:await page.screenshot(),contentType:'image/png'});
  await openPanel(page);await act(id('order-issue'));await phase('Заказ выдан');await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
  expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='body'&&e.detail?.anchor==='bodyService')).toBeTruthy();
  expect(log.some(e=>e.name==='guideWork'&&e.detail?.origin==='popup')).toBeTruthy();
  expect(log.some(e=>e.name==='bodyCommand'&&e.detail?.control==='hud-body'&&e.detail?.origin==='world')).toBeTruthy();
  expect(log.some(e=>e.name==='probe'&&e.detail?.origin==='world'&&e.detail?.target==='doorMotorPlus')).toBeTruthy();
  expect(log.filter(e=>e.name==='probe'&&e.detail?.origin==='popup')).toHaveLength(0);
  const envelope={schema:'contact.action-log',version:1,retention:{},build:{},events:log};
  const actual=summarizeActionLog(envelope).sessions;expect(actual.some(s=>s.actionCounts.guideWork>0&&!s.actionCounts.retryOrder&&s.surfaces['action:hud']>0&&s.panels['popup-open:body']>0)).toBeTruthy();
  const fixture=['ignitionCrank','batteryWork','takeJumper','readCourseModule','PRIVATE-UNRECOGNIZED'].map((name,i)=>({session:'PRIVATE-SESSION',seq:i+1,at:'2026-01-01T00:00:00.000Z',mode:'normal',kind:'action',name,context:{orderUid:'order.0005',phase:'diagnose',meterMode:'off'},detail:{control:'PRIVATE-CONTROL',origin:'world',input:'touch'}}));
  fixture.push({...fixture[0],seq:6,kind:'world',name:'interaction-miss'});
  const synthetic=summarizeActionLog({...envelope,events:fixture}),group=synthetic.sessions[0];
  expect(group.actionCounts).toEqual({ignitionCrank:1,batteryWork:1,takeJumper:1,readCourseModule:1,other:1});expect(group.world['world:interaction-miss']).toBe(1);expect(JSON.stringify(synthetic)).not.toContain('PRIVATE-');
 });
});
test.describe(scenarioRef('body','L1-023').caseId,()=>{
 test.use(mobile);
 test('native door X2: real world voltage, component tester, wrong and correct contact',async({page},testInfo)=>{
  test.setTimeout(240000);
  const scenario=scenarioRef('body','L1-023'),errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
  const b=bodyWorld(page),{id,act}=b,c=name=>act(id('connector-'+name)),equip=tool=>bagTool(page,'connector-'+tool,{touch:true});
  expect(normal).toEqual([null,null]);await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model','vehicle.model.vw-passat-b3-rp');await expect(page.getByTestId('vehicle-passport')).toBeVisible();await expect(id('body-summary')).toBeVisible();await closePanel(page);await bagTool(page,'meter',{touch:true,restore:false});await b.run();await b.position('B');await b.voltage('0.00');await b.motion(false);await b.position('A');await b.voltage('12.40');await b.motion(true);
  const fix=async pin=>{
   await b.open();await expect(id('instrument-panel')).toHaveCount(0);await b.isolate();await c('unplug');
   await expect(id('connector-confirm-1')).toHaveCount(0);await expect(id('connector-confirm-2')).toHaveCount(0);
   await act(page.getByRole('button',{name:'Положение двери B',exact:true}));await equip('tester');await c('2-front');await c('1-rear');await expect(id('connector-clear-probe')).toBeVisible();await c('2-rear');await expect(id('connector-meter-display')).toContainText('0.00 Ω');await c('1-front');await c('1-rear');await expect(id('connector-meter-display')).toContainText('OL');
   await equip('tester');await expect(id('connector-1-front')).toHaveAttribute('role','img');await c('lock');await equip('extractor');await c(pin+'-front');
   await c('part-B');await expect(id('message')).toContainText('не соответствует');await c('part-A');await equip('stripper');await c('wire');await equip('crimper');await c('wire');await c(pin+'-front');await expect(id('connector-pull')).toBeVisible();await c('lock');await c('unplug');await phase('Контроль результата');
   await b.isolate();await b.close();await b.run();await b.position('B');await bagTool(page,'meter',{touch:true,restore:false});
  };
  await fix('2');await b.voltage('0.00');await b.motion(false);await openPanel(page);await act(id('order-issue'));await expect(id('message')).toContainText('продолжай поиск');await closePanel(page);
  await fix('1');await b.voltage('12.40');await b.motion(true);await testInfo.attach('door-x2-native-repaired',{body:await page.screenshot(),contentType:'image/png'});
  await openPanel(page);await act(id('order-issue'));await phase('Заказ выдан');await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});
