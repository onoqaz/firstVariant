import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const SCENARIOS=[
 {...scenarioRef('body','L1-023'),connector:true,answer:'Потеря питания в жгуте двери',wrong:'Подтверждённое механическое препятствие',repair:'Восстановить соединение жгута'},
 {...scenarioRef('body','L1-022B'),connector:false,answer:'Подтверждённое механическое препятствие',wrong:'Потеря питания в жгуте двери',repair:'Устранить механическое препятствие'}
];
for(const scenario of SCENARIOS)test(scenario.caseId+': real door positions, voltage/current/motion, mechanical proof and controlled repair',async({page},testInfo)=>{
 const errors=watchErrors(page),{button,click,phase,chooseMode,measure}=controls(page);
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 const sampleVoltage=async expected=>{await chooseMode('V');await measure('doorMotorPlus','doorMotorMinus',expected,{clear:false});await click('Снять щупы');};
 const sampleClamp=async expected=>{await chooseMode('clamp');await page.getByTestId('wire-motorWire').click();await expect(page.getByTestId('meter-reading')).toContainText(expected);await page.getByTestId('measure').click();await click('Снять щупы');};
 const observe=async after=>{for(const pos of ['A','B']){
  await click('Положение двери '+pos);
  const open=!after&&scenario.connector&&pos==='B',jam=!after&&!scenario.connector;
  await sampleVoltage(open?'0.00':'12.40');await sampleClamp(open?'0.00':jam?'10.00':'4.00');await click('Записать движение');
 }};
 await expect(page.getByTestId('body-checklist')).toContainText('0/7');
 await expect(button('Независимый контроль направляющей')).toBeDisabled();
 await click('Подать команду приводу');
 if(scenario.connector){await chooseMode('clamp');await page.getByTestId('wire-motorPair').click();await expect(page.getByTestId('meter-reading')).toContainText('0.00');await page.getByTestId('measure').click();await expect(page.getByTestId('message')).toContainText('компенсируются');await expect(page.getByTestId('body-checklist')).toContainText('0/7');await click('Снять щупы');}
 await observe(false);
 const door=page.getByTestId('door-motion');await door.scrollIntoViewIfNeeded();const db=await door.boundingBox();
 await page.mouse.move(db.x+db.width*.8,db.y+db.height*.7);await page.mouse.down();await page.mouse.move(db.x+db.width*.25,db.y+db.height*.7,{steps:5});await page.mouse.up();
 await expect(page.getByLabel('Открытие двери')).toHaveValue('0');await sampleVoltage('12.40');
 if(scenario.connector){await sampleClamp('4.00');await click('Записать движение');}
 await expect(page.getByTestId('door-trace')).toContainText('3/3');
 await expect(page.getByTestId('body-checklist')).toContainText('6/7');
 await expect(page.locator('details.journal summary')).toContainText('6 уникальных');
 await click(scenario.wrong);await phase('Диагностика');
 const explanation=await page.getByTestId('body-feedback').textContent();
 expect(explanation).toContain(scenario.connector?'0 В и 0 А':'12,4 В, повышенный ток 10 А');
 expect(explanation).toContain('Независимый контроль направляющей');
 expect(explanation).not.toContain('Измерь падение под нагрузкой');
 await click(scenario.answer);await phase('Диагностика');await expect(page.getByTestId('body-feedback')).toContainText('направляющей');
 await click('Остановить привод');await click('Отключить питание цепи');
 await expect(button('Записать напряжение привода')).toHaveCount(0);
 await expect(page.getByTestId('measure')).toBeDisabled();await expect(button('Независимый контроль направляющей')).toBeEnabled();
 await click('Независимый контроль направляющей');
 await expect(page.getByTestId('body-checklist')).toContainText('7/7');
 await click(scenario.wrong);await phase('Диагностика');await click(scenario.answer);await phase('Согласованный ремонт');
 if(scenario.connector){
  const c=id=>page.getByTestId('connector-'+id).click(),stage=page.getByTestId('connector-stage');
  await click(scenario.repair);await phase('Согласованный ремонт');await c('unplug');await c('confirm-1');await expect(page.getByTestId('message')).toContainText('четыре');
  const testContacts=async()=>{const slider=page.getByTestId('connector-bend');for(const pos of ['A','B']){await slider.press(pos==='A'?'Home':'End');await expect(slider).toHaveValue(pos==='A'?'0':'1');for(const pin of ['1','2']){await c(pin+'-front');await c(pin+'-rear');}}};
  await testContacts();await expect(page.getByTestId('connector-read-0-1-B')).toHaveText('OL');await expect(page.getByTestId('connector-read-0-2-B')).toHaveText('Замкнута');
  await c('confirm-2');await expect(stage).toContainText('выбери контакт');
  await c('confirm-1');await c('lock');await c('tool-pick');await c('1-front');await expect(stage).toContainText('экстрактор');await c('tool-extractor');await c('2-front');await c('1-front');
  await c('part-B');await expect(page.getByTestId('message')).toContainText('не соответствует');await c('part-A');
  await expect(page.getByTestId('connector-part-A')).toHaveAttribute('aria-pressed','true');
  await c('tool-stripper');await c('wire');await c('tool-pliers');await c('wire');await expect(page.getByTestId('message')).toContainText('Пассатижи');
  await c('tool-crimper');await c('wire');await c('tool-inspect');await c('wire');await c('1-front');await c('pull');
  await c('lock');await expect(page.getByTestId('message')).toContainText('четыре');
  await c('tool-tester');await testContacts();await expect(page.getByTestId('connector-read-1-1-B')).toHaveText('Замкнута');
  await click('Подключить питание цепи');await expect(page.getByTestId('message')).toContainText('X2 разъединён');
  await c('lock');await c('unplug');
 }else await expect(page.getByTestId('connector-repair')).toHaveCount(0);
 await click(scenario.connector?'Подтвердить ремонт X2':scenario.repair);await phase('Контроль результата');
 await click('Подключить питание цепи');await click('Подать команду приводу');await observe(true);
 await click('Положение двери A');await sampleVoltage('12.40');await click('Выдать автомобиль');await phase('Контроль результата');
 await expect(page.getByTestId('message')).toContainText('направляющей');
 await click('Остановить привод');await click('Отключить питание цепи');await click('Независимый контроль направляющей');
 await expect(page.getByTestId('body-checklist')).toContainText('7/7');
 await click('Выдать автомобиль');await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
});
