import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,captureWorkshopSpawn} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const SCENARIOS=[
 {...scenarioRef('timing','L3-UOZ-A'),answer:'Команда реализуется, но искажён вход ограничения',wrong:'Искра не совпадает с целью: нарушение угловой опоры',repair:'Принять восстановление доказанного входа',referenceFault:false},
 {...scenarioRef('timing','L3-UOZ-B'),answer:'Искра не совпадает с целью: нарушение угловой опоры',wrong:'Команда реализуется, но искажён вход ограничения',repair:'Принять документированное восстановление опоры',referenceFault:true}
];
for(const scenario of SCENARIOS)test(scenario.caseId+': actual scope cursors, known TDC and independent source verification',async({page},testInfo)=>{
 const errors=watchErrors(page),{click,phase}=controls(page);
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 await captureWorkshopSpawn(page,testInfo,'vehicle-'+scenario.caseId+'-workshop-spawn');
 expect(normal).toEqual([null,null]);
 const cursor=async(kind,ms)=>{
  await page.getByTestId('timing-cursor-'+kind).click();
  const graph=page.getByTestId('scope-display');await graph.scrollIntoViewIfNeeded();
  const pt=await graph.evaluate((el,t)=>{const p=el.createSVGPoint();p.x=32+t/20*280;p.y=58;const q=p.matrixTransform(el.getScreenCTM());return {x:q.x,y:q.y};},ms);
  await page.mouse.click(pt.x,pt.y);
 };
 const observe=async after=>{
  for(const mode of ['idle','load']){
   await page.getByTestId('timing-mode-'+mode).click();await click('Подключить питание модели');await click('Включить просмотр архива');
   await click('Записать целевой угол');await click('Записать температуру ЭБУ');await click('Записать отдельный термометр');await click('Записать CKP/CMP и эталон');
   for(const node of ['scopeSource','scopeReceived','scopeGround'])await page.getByTestId('scope-node-'+node).click();
   await click('Записать измеренный угол');await expect(page.getByTestId('message')).toContainText('Курсоры');
   const spark=mode==='idle'?(scenario.referenceFault&&!after?9:8):scenario.referenceFault&&!after?9.5:(!after?9:8.45);
   await cursor('spark',spark);await cursor('tdc',10);
   await expect(page.getByTestId('scope-capture-status')).toContainText('можно записывать');
   await click('Записать измеренный угол');await expect(page.getByTestId('message')).toContainText('Записано');
   await click('Остановить просмотр архива');await click('Снять щупы осциллографа');await click('Отключить питание модели');await click('Принять независимый отчёт входа');
  }
 };
 await click(scenario.answer);await phase('Диагностика');
 await click('Отключить питание модели');await observe(false);
 await expect(page.getByTestId('timing-checklist')).toContainText('12/12');
 await click(scenario.wrong);await phase('Диагностика');
 await click(scenario.answer);await phase('Согласованный ремонт');
 await click(scenario.repair);await phase('Контроль результата');
 await click('Выдать автомобиль');await phase('Контроль результата');
 await observe(true);await click('Подключить питание модели');await click('Включить просмотр архива');
 await click('Выдать автомобиль');await debugDone(page,order.uid,normal);
 expect(errors).toEqual([]);
});
