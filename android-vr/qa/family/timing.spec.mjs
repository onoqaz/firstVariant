import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,closePanel} from './support.mjs';
import {openTimingInspection,closeTimingInspection,openTimingReferenceInspection,closeTimingReferenceInspection,aimAndUseTouch,walkToTouch} from './spatial.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {readFileSync} from 'node:fs';
const layout=JSON.parse(readFileSync(new URL('../../game/src/data/sleepScene.json',import.meta.url),'utf8'));
const cases=[
 {...scenarioRef('timing','L3-UOZ-A'),referenceFault:false},
 {...scenarioRef('timing','L3-UOZ-B'),referenceFault:true}
];
for(const scenario of cases)test.describe(scenario.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('native angular archive, correct cursors and independent input, wrong service then restoration',async({page},testInfo)=>{
  test.setTimeout(240000);
  const errors=watchErrors(page),{button,phase}=controls(page),id=name=>page.getByTestId(name),tap=el=>el.tap(),click=name=>tap(button(name));
  const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);expect(normal).toEqual([null,null]);await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model','vehicle.model.skoda-octavia-a4-bfq');await expect(page.getByTestId('vehicle-passport')).toBeVisible();
  await expect(id('timing-summary')).toBeVisible();await expect(id('timing-input-part')).toHaveCount(0);
  await closePanel(page);await walkToTouch(page,1.9,2.8);await expect(id('workshop-canvas')).toHaveAttribute('data-diagnostic-fixture','adapter');
  for(const [point,label] of [['timingTdc','Адаптер ВМТ сжатия'],['timingSpark','Адаптер события искры'],['timingGround','Опорная масса архива']])
   await aimAndUseTouch(page,...layout.timingPoints[point],label);
  await openTimingInspection(page,{touch:true});await expect(id('timingService-caption')).toBeFocused();
  for(const [point,lead] of [['scopeSource','A'],['scopeReceived','B'],['scopeGround','ref']])
   await expect(id('scope-node-'+point)).toHaveAttribute('data-attached',lead);await expect(id('timing-checklist')).toHaveCount(0);
  const cursor=async(kind,ms)=>{
   await tap(id('timing-cursor-'+kind));const graph=id('scope-display');await graph.scrollIntoViewIfNeeded();
   const pt=await graph.evaluate((el,t)=>{const p=el.createSVGPoint();p.x=32+t/20*280;p.y=58;const q=p.matrixTransform(el.getScreenCTM());return {x:q.x,y:q.y};},ms);
   await page.touchscreen.tap(pt.x,pt.y);
  };
  const connect=async()=>{await tap(id('scope-lead-A'));await tap(id('scope-node-scopeSource'));await tap(id('scope-lead-B'));await tap(id('scope-node-scopeReceived'));await tap(id('scope-lead-ref'));await tap(id('scope-node-scopeGround'));};
  const observe=async repaired=>{
   for(const mode of ['idle','load']){
    await tap(id('timing-mode-'+mode));const idle=mode==='idle',thermal=!repaired&&!scenario.referenceFault&&!idle,phaseFault=!repaired&&scenario.referenceFault;
    const command=idle?12:thermal?9:14,actual=phaseFault?(idle?6:4.5):command,spark=idle?(phaseFault?9:8):phaseFault?9.5:thermal?9:8.45;
    await expect(id('timing-command')).toContainText(command+'° BTDC');await expect(id('timing-ecu-temp')).toContainText((thermal?120:idle?85:92)+'°C');await expect(id('timing-thermometer')).toContainText((idle?85:92)+'°C');
    await expect(id('timing-phase-offset')).toContainText((phaseFault?(idle?6:9.5):0)+'° от эталона');
    await cursor('spark',spark);await cursor('tdc',10);await expect(id('scope-capture-status')).toContainText('можно записывать');await expect(id('timing-measured')).toContainText(actual.toFixed(1)+'°');
   }
  };
  const stop=async()=>{await click('Остановить просмотр архива');await click('Снять щупы осциллографа');await click('Отключить питание модели');};
  const power=async()=>{await click('Подключить питание модели');await click('Включить просмотр архива');await connect();};
  const replace=async()=>{await tap(id('timing-remove-input'));await phase('Ремонт');await tap(id('timing-install-new'));await phase('Контроль результата');};
  const dispatch=async expected=>{await closeTimingInspection(page,{touch:true});await openTimingReferenceInspection(page,{touch:true});await expect(id('timingReferenceService-caption')).toBeFocused();await tap(id('timing-reference-dispatch'));await phase('Контроль результата');await expect(id('timing-reference-report')).toContainText(expected);await closeTimingReferenceInspection(page,{touch:true});await openTimingInspection(page,{touch:true});};
  await click('Включить просмотр архива');await observe(false);
  await tap(id('timing-remove-input'));await expect(id('message')).toContainText('Останови просмотр');
  await stop();await expect(id('timing-input-report')).toContainText(scenario.referenceFault?'в границах паспорта':'отклонена');
  if(scenario.referenceFault)await replace();else await dispatch('фазовая опора в норме');
  await power();await observe(false);await click('Выдать автомобиль');await phase('Контроль результата');await expect(id('message')).toContainText('Можно начать заявку заново');
  await click('Начать заявку заново');await phase('Диагностика');await click('Отключить питание модели');
  if(scenario.referenceFault)await dispatch('фазовая опора восстановлена');else await replace();
  await power();await observe(true);await expect(id('timing-issue-readiness')).toContainText('Можно выдать автомобиль');await expect(page.locator('.journal ol li')).toHaveCount(0);
  const screenshot=testInfo.outputPath('timing-repaired.png');await page.screenshot({path:screenshot});await testInfo.attach('timing-repaired',{path:screenshot,contentType:'image/png'});
  await click('Выдать автомобиль');await phase('Заказ выдан');await closeTimingInspection(page,{touch:true});await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
  expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='timingService'&&e.detail?.anchor==='timingService')).toBeTruthy();
  expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='timingReferenceService'&&e.detail?.anchor==='timingReferenceService')).toBeTruthy();
 });
});
