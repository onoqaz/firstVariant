import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const SCENARIOS=[
 {...scenarioRef('sleep','L1-015A'),answer:'Паразитная нагрузка при спящей сети',wrong:'Аудиомодуль не засыпает',repair:'Устранить паразитную нагрузку',waited:'150',status:'спит',drops:['0.100','0.075','1.080']},
 {...scenarioRef('sleep','L1-015B'),answer:'Аудиомодуль не засыпает',wrong:'Паразитная нагрузка при спящей сети',repair:'Восстановить штатное засыпание',waited:'260',status:'активна',drops:['0.100','3.600','0.080']}
];
for(const scenario of SCENARIOS)test(scenario.caseId+': '+scenario.answer+' — active versus sleep and fuse-drop evidence',async({page},testInfo)=>{
 const errors=watchErrors(page),{click,phase,chooseMode,measure}=controls(page);
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 const instrument=page.getByTestId('meter-reading');
 const clamp=async value=>{
  await chooseMode('clamp');await page.getByTestId('wire-batteryCable').click();
  await expect(instrument).toContainText(value);
  await page.getByTestId('measure').click();await click('Снять щупы');
 };
 const observeSleep=async(total,status,drops)=>{
  await click('Подождать 20 минут');await clamp(total);await click('Сканер · записать статус сна');
  await expect(page.locator('.journal').filter({hasText:'Статус сети · '+status}).first()).toBeVisible();
  for(const [index,branch] of ['Body','Audio','Comfort'].entries()){
   await chooseMode('mV');await measure('sleep'+branch+'In','sleep'+branch+'Out',drops[index],{clear:false});await click('Снять щупы');
  }
 };
 await expect(page.getByTestId('sleep-checklist')).toContainText('0/6');
 await clamp('420');await click(scenario.answer);await phase('Диагностика');
 await expect(page.getByTestId('order-feedback')).toContainText('Общий ток после ожидания');
 await expect(page.getByTestId('order-feedback')).toContainText('20 минут');
 await observeSleep(scenario.waited,scenario.status,scenario.drops);
 await expect(page.getByTestId('sleep-checklist')).toContainText('6/6');
 await click(scenario.wrong);await phase('Диагностика');
 await click(scenario.answer);await phase('Согласованный ремонт');
 await click('Отключить питание цепи');await click(scenario.repair);await phase('Контроль результата');
 await click('Подключить питание цепи');await observeSleep('25','спит',['0.100','0.075','0.080']);
 await expect(page.getByTestId('sleep-checklist')).toContainText('5/5');
 // Even after a good measured retest, issuing the car while awake must fail.
 await click('Пробудить сеть');await click('Выдать автомобиль');await phase('Контроль результата');
 await expect(page.getByTestId('order-feedback')).toContainText('Подожди 20 минут');
 await click('Подождать 20 минут');await click('Выдать автомобиль');
 await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
});
