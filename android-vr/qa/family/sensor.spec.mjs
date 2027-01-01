import {readFileSync} from 'node:fs';
import {aimAndUseTouch,openSensorInspection,closeSensorInspection} from './spatial.mjs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,bagTool} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
const layout=JSON.parse(readFileSync(new URL('../../game/src/data/sensorScene.json',import.meta.url),'utf8'));
const cases=[
 {...scenarioRef('sensor','L2-004'),part:'signalA',wrong:'reference',ref:'5.00',a:'2.00',input:'1.00',b:'1.50',hotInput:'2.00'},
 {...scenarioRef('sensor','L2-005'),part:'reference',wrong:'signalA',ref:'2.50',a:'1.00',input:'1.00',b:'0.75',hotInput:'2.00'}
];
for(const scenario of cases)test.describe(scenario.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('native analog inputs A/B: independent probes, wrong contact, physical repair',async({page},testInfo)=>{
  test.setTimeout(240000);
  const errors=watchErrors(page),{button,phase}=controls(page),id=name=>page.getByTestId(name),tap=el=>el.tap({timeout:15000}),click=name=>tap(button(name));
  const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
  expect(normal).toEqual([null,null]);
  await expect(id('sensor-summary')).toBeVisible();await expect(id('sensor-contacts')).toHaveCount(0);
  await expect(button('Включить датчики')).toHaveCount(0);
  await expect(page.locator('.sensor-schematic')).toHaveCount(0);await tap(id('order-scheme-open'));
  const reference=page.getByRole('img',{name:'Общая опора и две независимые сигнальные ветви'});await expect(reference).toBeVisible();await expect(reference.locator('[role="button"]')).toHaveCount(0);await expect(id('instrument-panel')).toHaveCount(0);await expect(page.locator('.order-schematic')).toContainText('Паспорт этой модели');
  await tap(id('scheme-inspect'));await expect(id('sensorService-caption')).toBeFocused();await expect(id('sensor-contacts')).toBeVisible();await click('Включить датчики');await click('Остановить датчики');await click('Вернуться к схеме');await expect(reference).toBeVisible();await expect(id('scheme-inspect')).toBeFocused();
  await click('Вернуться к заказу');await expect(reference).toHaveCount(0);
  await openSensorInspection(page,{touch:true});await expect(id('sensorService-caption')).toBeFocused();
  await expect(id('sensor-checklist')).toHaveCount(0);await expect(id('instrument-panel')).toHaveCount(0);
  const clear=()=>tap(id('instrument-panel').getByRole('button',{name:'Снять щупы',exact:true}));
  const samplePair=async(point,other,value)=>{await tap(id('meter-mode-V'));await tap(id('sensor-node-'+point));await tap(id('sensor-node-'+other));await expect(id('meter-reading')).toContainText(value);await clear();};const sample=(point,value)=>samplePair(point,'batteryMinus',value);
  const isolate=async()=>{await click('Остановить датчики');await click('Отключить питание цепи');};
  const powered=async()=>{await click('Подключить питание цепи');await click('Включить датчики');};
  const repair=async part=>{await tap(id('sensor-contact-'+part));await phase('Ремонт');await expect(id('sensor-contact-state')).toContainText('разъединён');await tap(id('sensor-install-contact'));await phase('Контроль результата');await expect(id('sensor-contact-state')).toContainText('Контакты соединены');};
  await click('Включить датчики');await bagTool(page,'meter',{touch:true});
  await sample('sensorRefSource','5.00');await sample('sensorRefA',scenario.ref);await sample('sensorRefB',scenario.ref);
  await sample('sensorGndA','0.00');await sample('sensorGndB','0.00');
  if(scenario.part==='signalA'){
   await closeSensorInspection(page,{touch:true});await aimAndUseTouch(page,...layout.points.sensorASignal,'Сигнал A у датчика');await aimAndUseTouch(page,.48,1.33,.18,'АКБ − (31)');await expect(id('hud-meter')).toContainText(scenario.a);
   await openSensorInspection(page,{touch:true});await clear();
  }else await sample('sensorASignal',scenario.a);
  await sample('sensorAInput',scenario.input);await sample('sensorBInput',scenario.b);await samplePair('sensorRefSource','sensorRefA',scenario.part==='reference'?'2.50':'0.00');await samplePair('sensorASignal','sensorAInput',scenario.part==='signalA'?'1.00':'0.00');
  await click('Положение датчиков B');await sample('sensorAInput',scenario.hotInput);
  await tap(id('sensor-contact-'+scenario.part));await expect(id('message')).toContainText('Останови датчики');await phase('Диагностика');
  await isolate();await repair(scenario.wrong);await powered();await sample('sensorAInput',scenario.hotInput);
  await tap(page.locator('details.journal summary'));await click('Записать входы сканера A/B');await expect(page.locator('details.journal summary')).toContainText('Записи · 1');await tap(page.locator('details.journal summary'));
  await expect(id('order-issue')).toHaveCount(0);await tap(id('sensor-back-order'));await tap(id('order-issue'));await phase('Контроль результата');await expect(id('message')).toContainText('Продолжай поиск');await expect(id('order-retry')).toBeVisible();
  await tap(id('panel-close'));await openSensorInspection(page,{touch:true});await expect(page.locator('details.journal summary')).toContainText('Записи · 1');
  await isolate();await repair(scenario.part);
  await powered();await click('Положение датчиков A');await sample('sensorRefA','5.00');await sample('sensorRefB','5.00');await sample('sensorASignal','2.00');await sample('sensorAInput','2.00');await expect(id('sensor-status')).toContainText('A 2.00 В · B 1.50 В');
  await click('Положение датчиков B');await sample('sensorASignal','4.00');await sample('sensorAInput','4.00');await sample('sensorBInput','3.00');await expect(id('sensor-status')).toContainText('A 4.00 В · B 3.00 В');
  await expect(page.locator('details.journal summary')).toContainText('Записи · 1');await expect(id('sensor-issue-readiness')).toHaveCount(0);await samplePair('sensorASignal','sensorAInput','0.00');await samplePair('sensorRefSource','sensorRefA','0.00');
  const screenshot=testInfo.outputPath('sensor-repaired.png');await page.screenshot({path:screenshot});await testInfo.attach('sensor-repaired',{path:screenshot,contentType:'image/png'});
  await tap(id('sensor-back-order'));await tap(id('order-issue'));await phase('Заказ выдан');await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
  expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='sensorService'&&e.detail?.anchor==='sensorService')).toBeTruthy();
  expect(log.some(e=>e.name==='sensorWork'&&e.detail?.origin==='popup')).toBeTruthy();
 });
});
