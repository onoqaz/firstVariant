import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,openPanel,playerSlots,watchErrors,bagTool} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {aimAndUseTouch,openChargeInspection,closeChargeInspection} from './spatial.mjs';

const SCENARIOS=[
 {...scenarioRef('charge','L1-014B'),answer:'Избыточная переменная составляющая',wrong:'Низкое DC при нормальных пульсациях',repair:'Восстановить выпрямитель',idle:'13.70',load:['12.80','12.90','0.75'],feedback:'0,75 В'}
];
for(const scenario of SCENARIOS)test.describe(scenario.caseId,()=>{
 const touch=true;
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('world alternator close-up: rest/idle/load, ripple, controlled repair and retest',async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=watchErrors(page),{button,phase}=controls(page),id=name=>page.getByTestId(name);
 const activate=locator=>touch?locator.tap():locator.click(),click=name=>activate(button(name));
 const clear=()=>activate(id('instrument-panel').getByRole('button',{name:'Снять щупы',exact:true}));
 const chooseMode=async mode=>{await bagTool(page,'meter',{touch});await activate(id('meter-mode-'+mode));};
 const measure=async(red,black,value)=>{await activate(id('point-'+red));await activate(id('point-'+black));await expect(id('meter-reading')).toContainText(value);await activate(id('measure'));};
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 await expect(id('charge-summary')).toBeVisible();await expect(id('charge-work')).toHaveCount(0);await expect(id('instrument-panel')).toHaveCount(0);await expect(button('Холостой ход')).toHaveCount(0);
 await activate(id('order-scheme-open'));await expect(id('charge-schematic')).toBeVisible();await expect(id('point-generatorPlus')).toHaveCount(0);await expect(id('instrument-panel')).toHaveCount(0);await click('Вернуться к заказу');
 await openChargeInspection(page,{touch});await expect(id('charge-caption')).toBeFocused();await expect(page.locator('.world')).toHaveAttribute('inert','');
 if(touch)await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await expect(page.getByTestId('charge-checklist')).toContainText('0/5');
 await expect(button('Записать DC на АКБ')).toHaveCount(0);
 const sample=async(mode,red,black,expected)=>{await chooseMode(mode);await measure(red,black,expected);await clear();};
 const battery=expected=>sample('V','batteryPlus','batteryMinus',expected);
 const generator=expected=>sample('V','generatorPlus','generatorCase',expected);
 const ripple=expected=>sample('AC','generatorPlus','generatorCase',expected);
 await click('Двигатель остановлен');await battery('12.40');
 await click('Холостой ход');await battery(scenario.idle);
 await click('Работа под нагрузкой');await battery(scenario.load[0]);await generator(scenario.load[1]);await ripple(scenario.load[2]);
 await expect(page.getByTestId('charge-checklist')).toContainText('5/5');
 await click(scenario.wrong);await phase('Диагностика');
 await expect(id('message')).toContainText(scenario.feedback);
 await click(scenario.answer);await phase('Согласованный ремонт');
 await click('Двигатель остановлен');await click('Отключить питание цепи');await click(scenario.repair);
 await phase('Контроль результата');await click('Подключить питание цепи');
 // Regression for actual playtest: idle+load readings alone do not satisfy the
 // resting battery evidence requirement, even with all three instrument readings.
 await click('Холостой ход');await battery('14.00');await generator('14.10');await ripple('0.08');
 await click('Работа под нагрузкой');await battery('13.80');await generator('13.90');await ripple('0.12');
 await expect(page.getByTestId('charge-checklist')).toContainText('4/5');
 await expect(button('Выдать автомобиль')).toBeDisabled();await expect(id('charge-cell-off-battery')).toHaveAttribute('data-recorded','false');await expect(id('charge-issue-readiness')).toContainText('АКБ DC · Двигатель остановлен');
 await closeChargeInspection(page,{touch});await openPanel(page);await expect(id('charge-summary')).toContainText('4/5');await openChargeInspection(page,{touch});await expect(id('charge-checklist')).toContainText('4/5');
 if(touch){await id('charge-issue-readiness').scrollIntoViewIfNeeded();const path=testInfo.outputPath('charge-rest-evidence-missing-touch.png');await page.screenshot({path});await testInfo.attach('charge-rest-evidence-missing-touch',{path,contentType:'image/png'});}
 await click('Двигатель остановлен');await battery('12.40');
 await expect(page.getByTestId('charge-checklist')).toContainText('5/5');
 await expect(button('Выдать автомобиль')).toBeEnabled();await click('Выдать автомобиль');await phase('Заказ выдан');await closeChargeInspection(page,{touch});await openPanel(page);await debugDone(page,order.uid,normal);
 const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='charge'&&e.detail?.anchor==='chargeService')).toBeTruthy();expect(log.some(e=>e.name==='measure'&&e.detail?.origin==='popup'&&e.detail?.publicAfter?.checklist?.recorded===5)).toBeTruthy();
 expect(errors).toEqual([]);
 });
});

const regulator=scenarioRef('charge','L1-014A');
test.describe(regulator.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('physical regulator replacement, manual readings and functional charge',async({page},testInfo)=>{
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,regulator),normal=await playerSlots(page),id=name=>page.getByTestId(name),msg=id('message');
 const tap=el=>el.tap({timeout:15000}),use=name=>tap(id(name)),click=name=>tap(page.getByRole('button',{name,exact:true}));
 const status=async value=>{await expect(id('charge-functional-output')).toHaveAttribute('data-state',value);await expect(id('charge-world-status')).toHaveAttribute('data-state',value);};
 const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 const meter=id('instrument-panel'),clear=()=>tap(meter.getByRole('button',{name:'Снять щупы',exact:true}));
 const sample=async(mode,red,black,expected)=>{await tap(meter.getByTestId('meter-mode-'+mode));await tap(meter.getByTestId('point-'+red));await tap(meter.getByTestId('point-'+black));await expect(meter.getByTestId('meter-reading')).toContainText(expected);await clear();};
 expect(normal).toEqual([null,null]);await expect(id('charge-summary')).toContainText('Записи по желанию');await expect(id('charge-checklist')).toHaveCount(0);await expect(id('charge-work')).toHaveCount(0);await expect(id('instrument-panel')).toHaveCount(0);
 await use('order-scheme-open');await expect(id('charge-schematic')).toBeVisible();await expect(id('point-generatorPlus')).toHaveCount(0);await click('Вернуться к заказу');
 await openChargeInspection(page,{touch:true});await expect(id('charge-caption')).toBeFocused();await expect(id('charge-checklist')).toHaveCount(0);await phase('Диагностика');
 await expect(page.getByRole('button',{name:'Отключить питание цепи',exact:true})).toBeVisible();
 await expect(page.getByRole('button',{name:'Низкое DC при нормальных пульсациях',exact:true})).toHaveCount(0);
 await bagTool(page,'meter',{touch:true});await expect(page.getByRole('button',{name:'Отключить питание цепи',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Работа под нагрузкой',exact:true})).toBeEnabled();await click('Работа под нагрузкой');await status('weak');
 // First electrode on the actual underhood world marker, second on the same local schematic.
 await closeChargeInspection(page,{touch:true});await aimAndUseTouch(page,-.26,1.35,.67,'Генератор B+');await openChargeInspection(page,{touch:true});
 await expect(meter.locator('.meter-probes .red')).toContainText('Генератор B+');await tap(meter.getByTestId('point-generatorCase'));await expect(meter.getByTestId('meter-reading')).toContainText('12.40');await clear();
 await sample('V','batteryPlus','batteryMinus','12.30');await sample('AC','generatorPlus','generatorCase','0.12');
 await use('charge-open');await expect(msg).toContainText('Останови двигатель');await click('Двигатель остановлен');await click('Отключить питание цепи');await use('charge-open');await phase('Ремонт');
 await use('charge-part-rectifier');await use('charge-replace');await use('charge-close');await phase('Контроль результата');await click('Подключить питание цепи');await click('Работа под нагрузкой');await status('weak');
 await click('Выдать автомобиль');await expect(msg).toContainText('не восстановлена');await frame('wrong-alternator-part');
 await use('charge-retry');await phase('Диагностика');await click('Отключить питание цепи');await use('charge-open');await use('charge-part-regulator');await use('charge-close');await expect(msg).toContainText('Установи снятую деталь');
 await use('charge-inspect');await use('charge-replace');await use('charge-close');await phase('Контроль результата');await click('Выдать автомобиль');await expect(msg).toContainText('не восстановлена');
 await click('Подключить питание цепи');await click('Работа под нагрузкой');await status('normal');
 await bagTool(page,'meter',{touch:true});await sample('V','batteryPlus','batteryMinus','13.80');await sample('V','generatorPlus','generatorCase','13.90');await sample('AC','generatorPlus','generatorCase','0.12');
 await expect(id('charge-checklist')).toHaveCount(0);await expect(id('charge-work').locator('details.journal summary')).toContainText('0 уникальных');await frame('regulator-load-restored');
 await click('Выдать автомобиль');await phase('Заказ выдан');await closeChargeInspection(page,{touch:true});await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});
