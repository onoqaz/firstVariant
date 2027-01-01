import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,bagTool,openPanel} from './support.mjs';
import {openSleepInspection,closeSleepInspection} from './spatial.mjs';
import {scenarioRef} from './projectRegistry.mjs';
const cases=[
 {...scenarioRef('sleep','L1-015A'),part:'comfort',wrong:'audio',waited:'150',masked:'15',status:'спит',drops:['0.100','0.075','1.080']},
 {...scenarioRef('sleep','L1-015B'),part:'audio',wrong:'comfort',waited:'260',masked:'20',status:'активна',drops:['0.100','3.600','0.080']}
];
for(const scenario of cases)test.describe(scenario.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('native sleep current: remove fuse masks fault, physical service, all branches restored',async({page},testInfo)=>{
  test.setTimeout(240000);
  const errors=watchErrors(page),{button,phase}=controls(page),id=name=>page.getByTestId(name),tap=el=>el.tap({timeout:15000}),click=name=>tap(button(name));
  const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
  expect(normal).toEqual([null,null]);await expect(id('sleep-summary')).toBeVisible();await expect(id('sleep-parts')).toHaveCount(0);await expect(button('Подождать 20 минут')).toHaveCount(0);
  await tap(id('order-scheme-open'));const reference=id('sleep-circuit-reference');await expect(reference).toBeVisible();await expect(reference.locator('[role="button"],[tabindex]')).toHaveCount(0);
  for(const [branch,code,value] of [['body','F-B','0.010'],['audio','F-A','0.015'],['comfort','F-C','0.008']]){
   const b=reference.locator('[data-branch="'+branch+'"]');await expect(b).toContainText(code);await expect(b.locator('[data-point]')).toHaveCount(2);await expect(id('sleep-reference-resistance-'+branch)).toHaveText(value+' Ом');
  }
  await expect(id('instrument-panel')).toHaveCount(0);await reference.scrollIntoViewIfNeeded();const geometry=await reference.evaluate(el=>({right:el.getBoundingClientRect().right,viewport:innerWidth}));expect(geometry.right).toBeLessThanOrEqual(geometry.viewport+1);
  await testInfo.attach('sleep-branches-readonly',{body:await page.screenshot(),contentType:'image/png'});
  await click('Вернуться к заказу');await expect(reference).toHaveCount(0);
  await openSleepInspection(page,{touch:true});await expect(id('sleepService-caption')).toBeFocused();await expect(reference).toHaveCount(0);await expect(id('sleep-reference-resistance-body')).toHaveCount(0);await expect(id('instrument-panel')).toHaveCount(0);
  const clear=()=>tap(id('instrument-panel').getByRole('button',{name:'Снять щупы',exact:true}));
  const clamp=async value=>{await tap(id('meter-mode-clamp'));if((await id('clamp-status').innerText()).includes('ZERO нужен'))await tap(id('clamp-zero'));await tap(id('wire-batteryCable'));await expect(id('meter-reading')).toHaveText(value+' мА');await clear();};
  const drops=async values=>{for(const [i,branch] of ['Body','Audio','Comfort'].entries()){await tap(id('meter-mode-mV'));await tap(id('point-sleep'+branch+'In'));await tap(id('point-sleep'+branch+'In'));await expect(id('message')).toContainText('Первый щуп остаётся');await tap(id('point-sleep'+branch+'Out'));await expect(id('meter-reading')).toHaveText(values[i]+' мВ');await clear();}};
  const off=()=>click('Отключить питание цепи');
  const onWait=async()=>{await click('Подключить питание цепи');await click('Подождать 20 минут');};
  const fuse=b=>tap(id('sleep-fuse-'+b));
  const repair=async part=>{await tap(id('sleep-module-'+part));await phase('Ремонт');await tap(id('sleep-install-part'));await phase('Контроль результата');await expect(id('sleep-install-part')).toHaveCount(0);};
  const submit=async()=>{await expect(id('order-issue')).toHaveCount(0);await tap(id('sleep-back-order'));await tap(id('order-issue'));};
  const reopen=async()=>{await tap(id('panel-close'));await openSleepInspection(page,{touch:true});};
  await bagTool(page,'meter',{touch:true});await clamp('420');await click('Подождать 20 минут');await clamp(scenario.waited);await expect(id('sleep-live')).toContainText(scenario.status);await drops(scenario.drops);
  await fuse(scenario.part);await expect(id('message')).toContainText('отключи питание');
  await off();await fuse(scenario.part);await onWait();await clamp(scenario.masked);await expect(id('sleep-live')).toContainText('спит');
  await submit();await phase('Диагностика');await expect(id('message')).toContainText('Установи все предохранители');await reopen();
  await off();await fuse(scenario.part);await repair(scenario.wrong);await onWait();await clamp(scenario.waited);
  await click('Записать статус сети');await submit();await phase('Контроль результата');await expect(id('message')).toContainText('Продолжай поиск');await expect(id('order-retry')).toBeVisible();await reopen();await expect(page.locator('details.journal summary')).toContainText('Записи · 1');await off();await repair(scenario.part);
  // A successful repair must not hide an intentionally disconnected working branch.
  await fuse('body');await onWait();await bagTool(page,'meter',{touch:true});await clamp('15');await submit();await phase('Контроль результата');await expect(id('message')).toContainText('Установи все предохранители');await reopen();
  await off();await fuse('body');await onWait();await clamp('25');await drops(['0.100','0.075','0.080']);await expect(id('sleep-live')).toContainText('спит');await expect(id('sleep-fuse-state')).toContainText('Все три предохранителя установлены');
  await click('Пробудить сеть');await submit();await phase('Контроль результата');await expect(id('message')).toContainText('Подожди 20 минут');await reopen();
  await click('Подождать 20 минут');await clamp('25');await expect(id('sleep-issue-readiness')).toHaveCount(0);await expect(page.locator('details.journal summary')).toContainText('Записи · 1');
  const screenshot=testInfo.outputPath('sleep-repaired.png');await page.screenshot({path:screenshot});await testInfo.attach('sleep-repaired',{path:screenshot,contentType:'image/png'});
  await submit();await phase('Заказ выдан');await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
  expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='sleepService'&&e.detail?.anchor==='sleepService')).toBeTruthy();
  expect(log.some(e=>e.name==='sleepWork'&&e.detail?.origin==='popup')).toBeTruthy();
 });
});
