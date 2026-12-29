import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {aimAndUse} from './spatial.mjs';

const SCENARIOS=[
 {...scenarioRef('starter','L1-010'),answer:'Недозаряд АКБ',repair:'Восстановить заряд АКБ',rest:'12.00',load:'7.74',clamp:true},
 {...scenarioRef('starter','L1-012'),answer:'Потери по плюсу стартера',repair:'Восстановить силовой плюс',rest:'12.60',load:'11.42',branch:['batteryPlus','starterPlus'],missing:'АКБ + ↔ плюс стартера'},
 {...scenarioRef('starter','L1-013'),answer:'Потери по массе двигателя',repair:'Восстановить массу двигателя',rest:'12.60',load:'11.42',branch:['starterMinus','batteryMinus'],missing:'масса двигателя ↔ АКБ −'}
];
for(const scenario of SCENARIOS)test(scenario.caseId+': '+scenario.answer+' — loaded voltage and safety proof',async({page},testInfo)=>{
 const errors=watchErrors(page),{click,phase,chooseMode,measure}=controls(page);
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 await expect(page.locator('.order h2')).toContainText('Стартер');
 await click('Взять мультиметр');
 await measure('batteryPlus','batteryMinus',scenario.rest);
 await click('Включить пусковую нагрузку');
 if(scenario.clamp){
  await chooseMode('clamp');
  await aimAndUse(page,-.51,1.10,.50,'Силовой провод стартера');
  await expect(page.locator('.meter-probes')).toContainText('Силовой провод стартера');
  await expect(page.getByTestId('meter-reading')).toContainText('77.42');
  await page.getByTestId('measure').click();await click('Снять щупы');await chooseMode('V');
 }
 await measure('batteryPlus','batteryMinus',scenario.load);
 if(scenario.branch){
  await click(scenario.answer);await phase('Диагностика');
  await expect(page.getByTestId('order-feedback')).toContainText(scenario.missing);
  await measure(...scenario.branch,'3.54');
 }
 await expect(page.getByTestId('order-checklist')).toContainText('не все обязательны');
 await click(scenario.answer);await phase('Согласованный ремонт');
 // Keep this refusal explicit: loaded circuit is not a safe repair state.
 await click(scenario.repair);await phase('Согласованный ремонт');
 await click('Остановить пуск');await click('Снять щупы');await click('Отключить питание цепи');
 if(scenario.caseId==='L1-013'){for(const area of ['face','seat'])await page.getByTestId('contact-area-'+area).click();await expect(page.getByTestId('contact-inspection')).toContainText('Питтинг');await page.getByTestId('contact-method-clean').click();await expect(page.getByTestId('message')).toContainText('не устраняются очисткой');await page.getByTestId('contact-method-replace').click();await page.getByTestId('contact-part-B').click();await page.getByTestId('contact-area-face').click();await expect(page.getByTestId('message')).toContainText('совместимую деталь');await page.getByTestId('contact-part-A').click();for(let i=0;i<2;i++)for(const area of ['face','seat'])await page.getByTestId('contact-area-'+area).click();}
 await click(scenario.repair);await phase('Контроль результата');
 // Real premature handover: the missing loaded retest is one status, not
 // a second copy above the mentor control. Preserve its exact actionable evidence.
 await click('Выдать автомобиль');await phase('Контроль результата');
 const missingRetest=page.getByTestId('order-feedback');
 await expect(missingRetest).toContainText('Напряжение стартера: 30 ↔ 31 (плюс ↔ масса двигателя)');
 const feedback=await missingRetest.innerText();
 await expect(page.getByText(feedback,{exact:true})).toHaveCount(1);
 await expect(page.locator('[data-testid="message"][role="status"] [data-testid="order-feedback"]')).toHaveCount(1);
 await testInfo.attach('starter-single-retest-feedback',{body:await page.locator('.console').screenshot(),contentType:'image/png'});
 for(const level of ['1','2','3']){await click('Спросить у мастера');await expect(page.getByTestId('mentor-hint-state')).toHaveAttribute('data-hint-level',level);}
 await expect(page.getByTestId('order-feedback')).toContainText('Напряжение стартера: 30 ↔ 31 (плюс ↔ масса двигателя)');
 await click('Подключить питание цепи');await click('Включить пусковую нагрузку');
 await measure('starterPlus','starterMinus','10.96');await click('Выдать автомобиль');
 await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
});
