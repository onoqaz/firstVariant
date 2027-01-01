import {readFileSync} from 'node:fs';
import {aimAndUseTouch,openSensorInspection,closeSensorInspection} from './spatial.mjs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,closePanel,bagTool} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
const layout=JSON.parse(readFileSync(new URL('../../game/src/data/sensorScene.json',import.meta.url),'utf8'));
const labels={sensorRefSource:'Источник опоры',sensorRefA:'Опора A',sensorRefB:'Опора B',sensorASignal:'Сигнал A у датчика',sensorAInput:'Вход A',sensorBSignal:'Сигнал B у датчика',sensorBInput:'Вход B',sensorGndA:'Масса A',sensorGndB:'Масса B'};
const cases=[
 {...scenarioRef('sensor','L2-004'),part:'signalA',wrong:'reference',ref:'5.00',a:'2.00',input:'1.00',b:'1.50',hotInput:'2.00'},
 {...scenarioRef('sensor','L2-005'),part:'reference',wrong:'signalA',ref:'2.50',a:'1.00',input:'1.00',b:'0.75',hotInput:'2.00'}
];
for(const scenario of cases)test.describe(scenario.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('native analog inputs A/B: physical world probes, scheme navigation, wrong contact then repair',async({page},testInfo)=>{
  test.setTimeout(240000);
  const errors=watchErrors(page),{phase}=controls(page),id=name=>page.getByTestId(name),tap=el=>el.tap({timeout:15000}),order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
  expect(normal).toEqual([null,null]);await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model','vehicle.model.chery-a15-sqr480ed');await expect(page.getByTestId('vehicle-passport')).toBeVisible();
  await expect(id('sensor-summary')).toBeVisible();await expect(id('sensor-contacts')).toHaveCount(0);
  await tap(id('order-scheme-open'));const reference=page.getByRole('img',{name:'Общая опора и две независимые сигнальные ветви'});
  await expect(reference).toBeVisible();await expect(reference.locator('[role="button"]')).toHaveCount(0);await expect(id('instrument-panel')).toHaveCount(0);
  await tap(id('scheme-inspect'));await expect(id('sensorService-caption')).toBeFocused();await expect(id('sensor-contacts')).toBeVisible();await expect(id('instrument-panel')).toHaveCount(0);await expect(page.locator('[data-testid^="sensor-node-"]')).toHaveCount(0);
  await tap(page.getByRole('button',{name:'Вернуться к схеме',exact:true}));await expect(reference).toBeVisible();await expect(id('scheme-inspect')).toBeFocused();await tap(page.getByRole('button',{name:'Вернуться к заказу',exact:true}));await closePanel(page);
  await bagTool(page,'meter',{touch:true,restore:false});await tap(id('hud-sensor-command'));await expect(id('sensor-status')).toContainText('ДАТЧИКИ · A');
  const clear=()=>tap(id('touch-clear'));
  const point=async p=>p==='batteryMinus'?aimAndUseTouch(page,.48,1.33,.18,'АКБ − (31)'):aimAndUseTouch(page,...layout.points[p],labels[p]);
  const sample=async(p,value,other='batteryMinus')=>{await clear();await point(p);await point(other);await expect(id('hud-meter')).toContainText(value);await clear();};
  const modeB=async()=>{if(await id('hud-sensor-position').getAttribute('aria-pressed')!=='true')await tap(id('hud-sensor-position'));};
  await sample('sensorRefSource','5.00');await sample('sensorRefA',scenario.ref);await sample('sensorBInput',scenario.b);await sample('sensorAInput',scenario.input);
  if(scenario.part==='signalA')await sample('sensorASignal',scenario.a);
  await modeB();await sample('sensorAInput',scenario.hotInput);
  await openSensorInspection(page,{touch:true});await expect(id('instrument-panel')).toHaveCount(0);await expect(page.locator('[data-testid^="sensor-node-"]')).toHaveCount(0);
  await tap(id('sensor-contact-'+scenario.part));await expect(id('message')).toContainText('Останови датчики');await phase('Диагностика');
  const repair=async part=>{await tap(id('sensor-service-mode'));await expect(id('sensor-service-mode')).toHaveAttribute('aria-pressed','true');await tap(id('sensor-contact-'+part));await phase('Ремонт');await expect(id('sensor-contact-state')).toContainText('разъединён');await tap(id('sensor-install-contact'));await phase('Контроль результата');await expect(id('sensor-contact-state')).toContainText('Контакты соединены');await tap(id('sensor-service-mode'));await closeSensorInspection(page,{touch:true});await tap(id('hud-sensor-command'));};
  await repair(scenario.wrong);await sample('sensorAInput',scenario.hotInput);await tap(id('hud-sensor-record'));await openPanel(page);await tap(id('order-issue'));await phase('Контроль результата');await expect(id('message')).toContainText('Продолжай поиск');await expect(id('order-retry')).toBeVisible();
  await closePanel(page);await openSensorInspection(page,{touch:true});await repair(scenario.part);await modeB();await sample('sensorASignal','4.00');await sample('sensorAInput','4.00');await sample('sensorBInput','3.00');await expect(id('sensor-status')).toContainText('A 4.00 В · B 3.00 В');
  await tap(id('hud-sensor-position'));await sample('sensorRefB','5.00');await expect(id('sensor-status')).toContainText('A 2.00 В · B 1.50 В');
  const path=testInfo.outputPath('sensor-world-repaired.png');await page.screenshot({path});await testInfo.attach('sensor-world-repaired',{path,contentType:'image/png'});
  await openPanel(page);await tap(id('order-issue'));await phase('Заказ выдан');await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
  expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='sensorService'&&e.detail?.anchor==='sensorService')).toBeTruthy();
  expect(log.some(e=>e.name==='sensorWork'&&e.detail?.origin==='popup')).toBeTruthy();
  expect(log.some(e=>e.name==='probe'&&e.detail?.origin==='world'&&e.detail?.target==='sensorAInput')).toBeTruthy();
  expect(log.filter(e=>e.name==='probe'&&e.detail?.origin==='popup')).toHaveLength(0);
 });
});
