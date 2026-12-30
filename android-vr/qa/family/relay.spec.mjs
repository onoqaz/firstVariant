import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,closePanel,openPanel} from './support.mjs';
import {aimAndUseFast} from './spatial.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const SCENARIOS=[
 {...scenarioRef('relay','L1-018A'),answer:'Не замыкается контакт K1',wrong:'Нет напряжения на выводе обмотки реле K1',coil:'12.40',repair:'Восстановить контакт реле',schematic:true},
 {...scenarioRef('relay','L1-018B'),answer:'Нет напряжения на выводе обмотки реле K1',wrong:'Не замыкается контакт K1',coil:'0.00',repair:'Восстановить командную цепь'}
];
for(const scenario of SCENARIOS)test(scenario.caseId+': '+scenario.answer+' — distinct contact/command evidence and DIN labels',async({page},testInfo)=>{
 const errors=watchErrors(page),{click,phase,measure}=controls(page);
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 await expect(page.locator('.order h2')).toContainText('Обе фары');
 await click('Включить фары');await click('Взять мультиметр');
 await expect(page.locator('.lights span').nth(0).locator('i')).toHaveAttribute('class','');
 if(scenario.schematic){
  await closePanel(page);
  await aimAndUseFast(page,-1.07,1.30,.62,'K1/30 · вход');
  await aimAndUseFast(page,-.49,1.30,.62,'K1/87 · выход');
  const path=testInfo.outputPath('relay-world-30-87-focused.png');
  await page.screenshot({path});await testInfo.attach('relay-world-30-87-focused',{path,contentType:'image/png'});
  await openPanel(page);await expect(page.getByTestId('meter-reading')).toContainText('12.40');
  await click('Записать показание');
 }else await measure('relayIn','relayOut','12.40');
 await click(scenario.answer);await phase('Диагностика');
 await expect(page.getByTestId('order-feedback')).toContainText('Обмотка реле K1: 86 ↔ 85');
 await expect(page.getByTestId('order-checklist')).toContainText('1/3');
 await measure('relayIn','batteryMinus','12.40');
 if(scenario.schematic){
  await click('Схема текущего заказа');
  await expect(page.getByTestId('relay-command-source')).toContainText('Выключатель S1');
  await expect(page.locator('.order-schematic')).toContainText('85 — масса обмотки реле');
  await expect(page.locator('.console')).not.toContainText(/катушк/i);
  await click('Снять щупы со схемы');
  // Scheme close returns to the order tab; only then close the drawer.
  await click('Вернуться к заказу');
  await closePanel(page);
  await aimAndUseFast(page,-1.07,1.61,.62,'K1/86 · от S1');
  await aimAndUseFast(page,-.49,1.61,.62,'K1/85 · масса обмотки');
  const path=testInfo.outputPath('relay-world-86-85-focused.png');
  await page.screenshot({path});await testInfo.attach('relay-world-86-85-focused',{path,contentType:'image/png'});
  await openPanel(page);
  await click('Схема текущего заказа');
  await expect(page.getByTestId('schematic-meter')).toBeVisible();
  await expect(page.getByTestId('schematic-meter')).toContainText(scenario.coil);
  await click('Записать показание со схемы');
  for(const point of ['relayIn','relayOut','relayCoil','relayReturn'])await expect(page.getByTestId('schematic-point-'+point)).toBeVisible();
  const diagram=page.locator('.wiring-diagram');
  for(const code of ['K1/30','K1/87','K1/86','K1/85'])await expect(diagram).toContainText(code);
  await expect(diagram.locator('[data-electrical-branch="command"]')).toBeVisible();
  await expect(diagram.locator('[data-mechanical-link="K1"]')).toBeVisible();
  await expect(diagram.getByTestId('schematic-point-relayCoil')).toHaveAttribute('data-lead','red');
  await expect(diagram.getByTestId('schematic-point-relayReturn')).toHaveAttribute('data-lead','black');
  await testInfo.attach('relay-power-and-command',{body:await diagram.screenshot(),contentType:'image/png'});
  await expect.poll(async()=>{const tags=(await page.getByTestId('workshop-canvas').getAttribute('data-terminal-markings')||'').split(',');return ['K1/30','K1/87','K1/86','K1/85','30','31'].every(t=>tags.includes(t));}).toBeTruthy();
  await click('Справочник клемм · КПК');
  await page.getByTestId('terminal-query').fill('15');await expect(page.getByTestId('terminal-15')).toContainText('зажигания');
  await page.getByTestId('terminal-query').fill('87а');await expect(page.getByTestId('terminal-87a')).toContainText('замкнутый');
  await page.getByTestId('terminal-query').fill('');await click('Реле');
  await expect(page.locator('.terminal-row')).toHaveCount(5);
  await page.locator('.terminal-quick summary').click();await click('5 выводов · переключение');
  await expect(page.getByTestId('relay-reference-state')).toContainText('30–87a замкнуты');
  await page.getByTestId('relay-reference-toggle').click();
  await expect(page.getByTestId('relay-reference-state')).toContainText('30–87 замкнуты');
  await click('Назад в КПК');await click('Заказ');
  await expect(page.getByTestId('order-checklist')).toContainText('3/3');
 }else await measure('relayCoil','relayReturn',scenario.coil);
 await expect(page.locator('.console')).not.toContainText(/катушк/i);
 await click(scenario.wrong);await phase('Диагностика');
 await click(scenario.answer);await phase('Согласованный ремонт');
 await click('Выключить фары');await click('Снять щупы');await click('Отключить питание цепи');
 await click(scenario.repair);await phase('Контроль результата');
 await click('Подключить питание цепи');await click('Включить фары');
 await measure('lampPlus','lampMinus','12.40');
 for(const i of [0,1])await expect(page.locator('.lights span').nth(i).locator('i')).toHaveAttribute('class','on');
 await click('Выдать автомобиль');await debugDone(page,order.uid,normal);
 expect(errors).toEqual([]);
});
