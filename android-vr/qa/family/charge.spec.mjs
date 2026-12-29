import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {aimAndUse} from './spatial.mjs';

const SCENARIOS=[
 {...scenarioRef('charge','L1-014A'),answer:'Низкое DC при нормальных пульсациях',wrong:'Избыточная переменная составляющая',repair:'Восстановить работу регулятора',idle:'12.90',load:['12.30','12.40','0.12'],feedback:'0,12 В',physical:true},
 {...scenarioRef('charge','L1-014B'),answer:'Избыточная переменная составляющая',wrong:'Низкое DC при нормальных пульсациях',repair:'Восстановить выпрямитель',idle:'13.70',load:['12.80','12.90','0.75'],feedback:'0,75 В'}
];
for(const scenario of SCENARIOS)test(scenario.caseId+': '+scenario.answer+' — rest/idle/load DC, ripple and complete retest',async({page},testInfo)=>{
 const errors=watchErrors(page),{button,click,phase,chooseMode,measure}=controls(page);
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 await expect(page.getByTestId('charge-checklist')).toContainText('0/5');
 await expect(button('Записать DC на АКБ')).toHaveCount(0);
 if(scenario.physical){
  await chooseMode('V');
  await aimAndUse(page,-.26,1.35,.67,'Генератор B+');
  await expect(page.locator('.meter-probes .red')).toContainText('Генератор B+');
  await expect(page.getByTestId('measure')).toBeDisabled();
  await page.getByTestId('point-generatorCase').click();
  await expect(page.getByTestId('meter-reading')).toContainText('12.40');
  await click('Снять щупы');
 }
 const sample=async(mode,red,black,expected)=>{await chooseMode(mode);await measure(red,black,expected,{clear:false});await click('Снять щупы');};
 const battery=expected=>sample('V','batteryPlus','batteryMinus',expected);
 const generator=expected=>sample('V','generatorPlus','generatorCase',expected);
 const ripple=expected=>sample('AC','generatorPlus','generatorCase',expected);
 await click('Двигатель остановлен');await battery('12.40');
 await click('Холостой ход');await battery(scenario.idle);
 await click('Работа под нагрузкой');await battery(scenario.load[0]);await generator(scenario.load[1]);await ripple(scenario.load[2]);
 await expect(page.getByTestId('charge-checklist')).toContainText('5/5');
 await click(scenario.wrong);await phase('Диагностика');
 await expect(page.getByTestId('charge-feedback')).toContainText(scenario.feedback);
 await click(scenario.answer);await phase('Согласованный ремонт');
 await click('Двигатель остановлен');await click('Отключить питание цепи');await click(scenario.repair);
 await phase('Контроль результата');await click('Подключить питание цепи');
 // Regression for actual playtest: idle+load readings alone do not satisfy the
 // resting battery evidence requirement, even with all three instrument readings.
 await click('Холостой ход');await battery('14.00');await generator('14.10');await ripple('0.08');
 await click('Работа под нагрузкой');await battery('13.80');await generator('13.90');await ripple('0.12');
 await expect(page.getByTestId('charge-checklist')).toContainText('4/5');
 await click('Выдать автомобиль');await phase('Контроль результата');
 await expect(page.getByTestId('message')).toContainText('АКБ DC · Двигатель остановлен');
 await click('Двигатель остановлен');await battery('12.40');
 await expect(page.getByTestId('charge-checklist')).toContainText('5/5');
 await click('Выдать автомобиль');await debugDone(page,order.uid,normal);
 expect(errors).toEqual([]);
});
