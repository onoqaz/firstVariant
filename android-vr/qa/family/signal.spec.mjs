import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,closePanel} from './support.mjs';
import {openSignalInspection,closeSignalInspection,openMechanicalInspection,closeMechanicalInspection,aimAndUseTouch,walkToTouch} from './spatial.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {readFileSync} from 'node:fs';
const layout=JSON.parse(readFileSync(new URL('../../game/src/data/sleepScene.json',import.meta.url),'utf8'));
const cases=[
 {...scenarioRef('signal','L2-026'),dropout:true,wrong:'ground'},
 {...scenarioRef('signal','L2-030'),dropout:false,wrong:'signal'}
];
for(const scenario of cases)test.describe(scenario.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('native independent signal and mechanics, wrong contact, physical remedy',async({page},testInfo)=>{
  test.setTimeout(240000);
  const errors=watchErrors(page),{button,phase}=controls(page),id=name=>page.getByTestId(name),tap=el=>el.tap({timeout:15000}),click=name=>tap(button(name));
  const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);expect(normal).toEqual([null,null]);await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model',scenario.dropout?'vehicle.model.vaz-2111-15':'vehicle.model.nissan-sentra-b14-ga16de');await expect(page.getByTestId('vehicle-passport')).toBeVisible();
  await expect(id('signal-summary')).toBeVisible();await expect(id('signal-contacts')).toHaveCount(0);await expect(id('mechanical-post')).toHaveCount(0);
  await closePanel(page);const hud=id('hud-signal');await expect(hud).toHaveAttribute('aria-pressed','false');await hud.tap();await expect(hud).toHaveAttribute('aria-pressed','true');
  await walkToTouch(page,1.9,2.8);await expect(id('workshop-canvas')).toHaveAttribute('data-diagnostic-fixture','connector');
  for(const [point,label] of [['scopeSource','Источник сигнала'],['scopeReceived','Сигнал после соединения'],['scopeGround','Опорная масса']])
   await aimAndUseTouch(page,...layout.signalPoints[point],label);
  await openSignalInspection(page,{touch:true});await expect(hud).toHaveCount(0);
  for(const [point,lead] of [['scopeSource','A'],['scopeReceived','B'],['scopeGround','ref']])
   await expect(id('scope-node-'+point)).toHaveAttribute('data-attached',lead);await expect(button('Остановить двигатель')).toHaveAttribute('aria-pressed','true');await expect(id('signalService-caption')).toBeFocused();await expect(id('signal-checklist')).toHaveCount(0);
  const connectScope=async (dropout,connect=true)=>{
   if(connect){await tap(id('scope-node-scopeSource'));await tap(id('scope-node-scopeReceived'));await tap(id('scope-node-scopeGround'));}
   await expect(id('scope-capture-status')).toContainText('можно записывать');
   const a=await id('scope-trace-A').getAttribute('d');
   if(dropout)await expect(id('scope-trace-B')).not.toHaveAttribute('d',a);else await expect(id('scope-trace-B')).toHaveAttribute('d',a);
  };
  const motor=async weak=>{
   await tap(id('motor-port-marker'));await tap(id('motor-port-contribution'));await tap(id('motor-capture'));
   await expect(id('motor-record')).toBeEnabled();
   await expect(page.locator('.motor-display')).toContainText(weak?'61':'101');
   if(!weak)await expect(page.locator('.motor-display')).not.toContainText('61');
  };
  const stop=async()=>{await click('Остановить двигатель');await click('Снять щупы осциллографа');await click('Отключить питание цепи');};
  const power=async()=>{await click('Подключить питание цепи');await click('Запустить двигатель');};
  const repair=async part=>{await tap(id('signal-contact-'+part));await phase('Ремонт');await tap(id('signal-install-new'));await phase('Контроль результата');};
  const archive=async weak=>{
   await expect(id('mechanical-safe')).toContainText('Архив доступен');
   const expected=[100,100,weak?64:100,100];for(let i=0;i<4;i++)await expect(id('mechanical-value-'+(i+1))).toContainText(expected[i]+' / 100');
  };
  await connectScope(scenario.dropout,false);await click('Записать два канала осциллографа');await motor(!scenario.dropout);
  await tap(id('signal-contact-'+scenario.wrong));await expect(id('message')).toContainText('Останови двигатель');
  await stop();await closeSignalInspection(page,{touch:true});await openMechanicalInspection(page,{touch:true});await expect(id('mechanicalService-caption')).toBeFocused();await archive(!scenario.dropout);await closeMechanicalInspection(page,{touch:true});await openSignalInspection(page,{touch:true});
  await repair(scenario.wrong);await power();await connectScope(scenario.dropout);await motor(!scenario.dropout);await click('Снять щупы осциллографа');
  await expect(id('order-issue')).toHaveCount(0);await tap(id('signal-back-order'));await tap(id('order-issue'));await phase('Контроль результата');await expect(id('message')).toContainText('Продолжай поиск');await expect(id('order-retry')).toBeVisible();
  await tap(id('panel-close'));await openSignalInspection(page,{touch:true});await expect(id('scope-captured-frame')).toHaveCount(1);await stop();
  if(scenario.dropout)await repair('signal');
  else{
   await closeSignalInspection(page,{touch:true});await openMechanicalInspection(page,{touch:true});await archive(true);
   await tap(id('mechanical-dispatch'));await phase('Контроль результата');await expect(id('mechanical-service-report')).toContainText('профильная работа завершена');await archive(false);
   await closeMechanicalInspection(page,{touch:true});await openSignalInspection(page,{touch:true});
  }
  await power();await connectScope(false);await motor(false);await expect(id('scope-captured-frame')).toHaveCount(1);await expect(id('signal-issue-readiness')).toHaveCount(0);await click('Снять щупы осциллографа');
  const screenshot=testInfo.outputPath('signal-repaired.png');await page.screenshot({path:screenshot});await testInfo.attach('signal-repaired',{path:screenshot,contentType:'image/png'});
  await tap(id('signal-back-order'));await tap(id('order-issue'));await phase('Заказ выдан');await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
  expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='signalService'&&e.detail?.anchor==='signalService')).toBeTruthy();
  expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='mechanicalService'&&e.detail?.anchor==='mechanicalService')).toBeTruthy();
  expect(log.some(e=>e.name==='signalWork'&&e.detail?.origin==='popup')).toBeTruthy();
 });
});
