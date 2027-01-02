import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,bagTool,openPanel,closePanel} from './support.mjs';
import {openSleepInspection,closeSleepInspection,walkToTouch} from './spatial.mjs';
import {worldMeter} from './world-meter.mjs';
import {readFileSync} from 'node:fs';
import {scenarioRef} from './projectRegistry.mjs';
const cases=[
 {...scenarioRef('sleep','L1-015A'),part:'comfort',wrong:'audio',waited:'150',masked:'15',status:'спит',drops:['0.100','0.075','1.080']},
 {...scenarioRef('sleep','L1-015B'),part:'audio',wrong:'comfort',waited:'260',masked:'20',status:'активна',drops:['0.100','3.600','0.080']}
];
const layout=JSON.parse(readFileSync(new URL('../../game/src/data/sleepScene.json',import.meta.url),'utf8'));
const positions={batteryCable:[.65,1.13,.55,'Один провод АКБ'],...Object.fromEntries(['Body','Audio','Comfort'].flatMap((branch,i)=>['In','Out'].map(end=>['sleep'+branch+end,[...layout.points['sleep'+branch+end],['F-B','F-A','F-C'][i]+' '+(end==='In'?'вход':'выход')]])))};
for(const scenario of cases)test.describe(scenario.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('native sleep current: world clamp and fuse drop, local service, no masked fault',async({page},testInfo)=>{
  test.setTimeout(240000);
  const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
  const w=worldMeter(page,positions),{id,act}=w,click=name=>act(page.getByRole('button',{name,exact:true})),status=label=>expect(id('sleep-world-status')).toContainText(label);
  const open=()=>openSleepInspection(page,{touch:true}),close=()=>closeSleepInspection(page,{touch:true}),service=()=>act(id('sleep-service-mode')),wait=()=>act(id('hud-sleep-wait'));
  const clamp=value=>w.clamp('batteryCable',value+' мА'),drops=async values=>{await w.mode('mV');for(const [i,branch] of ['Body','Audio','Comfort'].entries())await w.sample('sleep'+branch+'In','sleep'+branch+'Out',values[i]+' мВ');};
  const fuse=b=>act(id('sleep-fuse-'+b)),repair=async part=>{await act(id('sleep-module-'+part));await phase('Ремонт');await act(id('sleep-install-part'));await phase('Контроль результата');};
  const onWait=async()=>{await service();await close();await wait();};
  const submit=async()=>{await openPanel(page);await act(id('order-issue'));},resume=async()=>{await closePanel(page);await open();};
  expect(normal).toEqual([null,null]);await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model',scenario.part==='comfort'?'vehicle.model.skoda-octavia-a4-bfq':'vehicle.model.mercedes-w210-e320');await expect(page.getByTestId('vehicle-passport')).toBeVisible();await expect(id('sleep-summary')).toBeVisible();await expect(id('sleep-parts')).toHaveCount(0);
  await act(id('order-scheme-open'));const ref=id('sleep-circuit-reference');await expect(ref).toBeVisible();await expect(ref.locator('[role="button"],[tabindex]')).toHaveCount(0);
  for(const [branch,code,value] of [['body','F-B','0.010'],['audio','F-A','0.015'],['comfort','F-C','0.008']]){const b=ref.locator('[data-branch="'+branch+'"]');await expect(b).toContainText(code);await expect(b.locator('[data-point]')).toHaveCount(2);await expect(id('sleep-reference-resistance-'+branch)).toHaveText(value+' Ом');}
  await act(id('scheme-inspect'));await expect(id('sleep-parts')).toBeVisible();await expect(id('instrument-panel')).toHaveCount(0);await click('Вернуться к схеме');await expect(id('scheme-inspect')).toBeFocused();await click('Вернуться к заказу');await closePanel(page);
  await open();await expect(id('sleepService-caption')).toBeFocused();await close();await bagTool(page,'meter',{touch:true,restore:false});await walkToTouch(page,1.9,2.8);await expect(id('workshop-canvas')).toHaveAttribute('data-diagnostic-fixture','fuses');
  await clamp('420');await wait();await clamp(scenario.waited);await status(scenario.status.toUpperCase());await drops(scenario.drops);
  await open();await fuse(scenario.part);await expect(id('message')).toContainText('отключи питание');await service();await fuse(scenario.part);await onWait();await clamp(scenario.masked);await status('СПИТ');await submit();await phase('Диагностика');await expect(id('message')).toContainText('Установи все предохранители');
  await resume();await service();await fuse(scenario.part);await repair(scenario.wrong);await onWait();await clamp(scenario.waited);await act(id('hud-sleep-record'));await submit();await phase('Контроль результата');await expect(id('message')).toContainText('Продолжай поиск');
  await resume();await service();await repair(scenario.part);await fuse('body');await onWait();await clamp('15');await submit();await phase('Контроль результата');await expect(id('message')).toContainText('Установи все предохранители');
  await resume();await service();await fuse('body');await expect(id('sleep-fuse-state')).toContainText('Все три предохранителя установлены');await onWait();await clamp('25');await drops(['0.100','0.075','0.080']);await status('СПИТ');
  await act(id('hud-sleep-wake'));await submit();await phase('Контроль результата');await expect(id('message')).toContainText('Подожди 20 минут');await closePanel(page);await wait();await clamp('25');
  await testInfo.attach('sleep-world-repaired',{body:await page.screenshot(),contentType:'image/png'});
  await submit();await phase('Заказ выдан');await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
  expect(log.some(e=>e.name==='sleepWork'&&e.detail?.origin==='popup')).toBeTruthy();
  expect(log.some(e=>e.name==='probe'&&e.detail?.origin==='world'&&e.detail?.target==='sleepAudioIn')).toBeTruthy();
  expect(log.filter(e=>e.name==='probe'&&e.detail?.origin==='popup')).toHaveLength(0);
 });
});
