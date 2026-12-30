import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,closePanel,captureWorkshopSpawn} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {readFileSync} from 'node:fs';
import {aimAndUseFast,aimAndUseTouch} from './spatial.mjs';

const SCENARIOS=[
 {...scenarioRef('starter','L1-010'),answer:'Недозаряд АКБ',repair:'Восстановить заряд АКБ',rest:'12.00',load:'7.74',clamp:true},
 {...scenarioRef('starter','L1-012'),answer:'Потери по плюсу стартера',repair:'Восстановить силовой плюс',rest:'12.60',load:'11.42',branch:['batteryPlus','starterPlus'],missing:'АКБ + ↔ плюс стартера'}
];
for(const scenario of SCENARIOS)test(scenario.caseId+': '+scenario.answer+' — loaded voltage and safety proof',async({page},testInfo)=>{
 const errors=watchErrors(page),{click,phase,chooseMode,measure}=controls(page);
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 await expect(page.locator('.order h2')).toContainText('Стартер');
 if(scenario.caseId==='L1-010'){
  await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model','vehicle.model.vaz-21073');
  await expect(page.getByTestId('client-card')).toContainText('ВАЗ-21073');
  const passport=page.getByTestId('vehicle-passport');
  await expect(passport).toHaveAttribute('data-model-uid','vehicle.model.vaz-21073');
  await passport.locator('summary').click();
  await expect(passport).toContainText('Центральный впрыск (моновпрыск)');
  await expect(passport).toContainText('две катушки (парная искра), без распределителя');
  await expect(passport).toContainText('59 кВт');await expect(passport).toContainText('128 Н·м');
  await expect(passport).toContainText('универсальный OBD-II/PID не подтверждены');
  await passport.locator('summary').click();
  await captureWorkshopSpawn(page,testInfo,'desktop-vaz-21073-workshop-spawn');
 }
 await click('Взять мультиметр');
 await measure('batteryPlus','batteryMinus',scenario.rest);
 await click('Включить пусковую нагрузку');
 if(scenario.clamp){
  const canvas=page.getByTestId('workshop-canvas'),selector=page.getByTestId('hud-meter-mode'),hud=page.getByTestId('hud-meter');
  await expect(selector).toHaveCount(0); // The open drawer retains its original controls.
  await closePanel(page);await expect(canvas).toHaveAttribute('data-handheld','true');
  await expect(selector).toBeVisible();
  expect(await selector.locator('option').evaluateAll(options=>options.map(option=>option.value))).toEqual(['V','clamp','off']);
  await expect(selector).toHaveValue('V');
  await canvas.focus();await expect(canvas).toBeFocused();
  await page.keyboard.press('KeyM');
  await expect(selector).toBeFocused();await expect(selector).toHaveValue('V'); // Keyboard shortcut never changes the mode.
  await selector.selectOption('clamp');await expect(canvas).toHaveAttribute('data-meter-mode','clamp');
  await expect(selector).toHaveValue('clamp');await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
  const records=page.getByTestId('hud-meter-records'),before=Number((await records.innerText()).match(/\d+/)[0]);
  // A mode alone cannot create an observation. Select the actual conductor
  // in the 3D world and use the ordinary record key, not a panel button.
  await expect(hud).not.toContainText('77.42');
  await aimAndUseFast(page,-.51,1.10,.50,'Силовой провод стартера');
  await expect(canvas).toHaveAttribute('data-clamp-attached','true');
  await expect(page.getByTestId('hud-clamp-status')).toContainText('ZERO нужен');
  await canvas.focus();await page.keyboard.press('r');await expect(records).toHaveText('Записей: '+before);
  // ZERO on a current-carrying wire is rejected. Detach, zero, then use real raycast again.
  await page.getByTestId('hud-clamp-zero').click();await expect(page.getByTestId('hud-clamp-status')).toContainText('ZERO нужен');
  await canvas.focus();await page.keyboard.press('q');await expect(canvas).toHaveAttribute('data-clamp-attached','false');
  await page.getByTestId('hud-clamp-zero').click();await expect(page.getByTestId('hud-clamp-status')).toContainText('ZERO ✓');
  await aimAndUseFast(page,-.51,1.10,.50,'Силовой провод стартера');
  await expect(hud).toContainText('77.42');
  await page.getByTestId('hud-clamp-reverse').click();await expect(canvas).toHaveAttribute('data-clamp-direction','-1');await expect(hud).toContainText('-77.42');
  await canvas.focus();await page.keyboard.press('r');
  await expect.poll(async()=>Number((await records.innerText()).match(/\d+/)[0])).toBe(before+1);
  await page.getByTestId('hud-clamp-reverse').click();await expect(canvas).toHaveAttribute('data-clamp-direction','1');await expect(hud).not.toContainText('-77.42');
  await canvas.focus();await page.keyboard.press('r');
  await expect.poll(async()=>Number((await records.innerText()).match(/\d+/)[0])).toBe(before+2);
  await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
  await testInfo.attach('held-meter-clamp',{body:await page.screenshot(),contentType:'image/png'});
  await openPanel(page);await expect(selector).toHaveCount(0);
  await expect(page.locator('.meter-probes')).toContainText('Силовой провод стартера');
  await expect(page.getByTestId('meter-reading')).toContainText('77.42');
  const history=page.locator('.instrument-history');await history.locator('summary').click();
  await expect(history.locator('li').filter({hasText:'Клещи: Силовой провод стартера'}).first()).toContainText('77.42 А');
  await expect(history.locator('li').filter({hasText:'Клещи: Силовой провод стартера'}).last()).toContainText('-77.42 А');
  await expect(page.getByTestId('clamp-status')).toContainText('ZERO ✓');
  await click('Снять щупы');await chooseMode('V');
 }
 await measure('batteryPlus','batteryMinus',scenario.load);
 if(scenario.branch){
  await click(scenario.answer);await phase('Диагностика');
  await expect(page.getByTestId('order-feedback')).toContainText(scenario.missing);
  if(scenario.caseId==='L1-012'){
   // Use the actual new power diagram instead of repeating the same drop in the panel.
   await click('Схема текущего заказа');await click('Снять щупы со схемы');
   const diagram=page.locator('.power-sheet');
   for(const point of scenario.branch)await diagram.getByTestId('schematic-point-'+point).click();
   await expect(page.getByTestId('schematic-meter')).toContainText('3.54');
   await click('Записать показание со схемы');
   await testInfo.attach('starter-power-diagram',{body:await diagram.screenshot(),contentType:'image/png'});
   await click('Вернуться к заказу');
  }else await measure(...scenario.branch,'3.54');
 }
 await expect(page.getByTestId('order-checklist')).toContainText('не все обязательны');
 await click(scenario.answer);await phase('Согласованный ремонт');
 // Keep this refusal explicit: loaded circuit is not a safe repair state.
 await click(scenario.repair);await phase('Согласованный ремонт');
 await click('Остановить пуск');await click('Снять щупы');await click('Отключить питание цепи');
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
 // Progressive mentor access has its own real world + reading scenario; not repeated here.
 await expect(page.getByTestId('order-feedback')).toContainText('Напряжение стартера: 30 ↔ 31 (плюс ↔ масса двигателя)');
 await click('Подключить питание цепи');await click('Включить пусковую нагрузку');
 await measure('starterPlus','starterMinus','10.96');await click('Выдать автомобиль');
 await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
});

const starterGround=JSON.parse(readFileSync(new URL('../../game/src/data/vehicleProfiles.json',import.meta.url),'utf8')).serviceAnchors.starterGround;
const physicalScenario=scenarioRef('starter','L1-013');
test.describe(physicalScenario.caseId,()=>{
 test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
 test('physical engine ground replacement and loaded pуск',async({page},testInfo)=>{
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,physicalScenario),normal=await playerSlots(page),id=name=>page.getByTestId('starter-ground-'+name),message=page.getByTestId('message');
 const use=async name=>id(name).tap({timeout:15000}),contact=async name=>page.getByTestId('contact-'+name).tap({timeout:15000});
 const result=async(state,label)=>{await expect(id('output')).toHaveAttribute('data-state',state);await expect(page.locator('[aria-label="Состояние пуска"]')).toContainText(label);};
 const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 const meter=id('service').getByTestId('instrument-panel'),ownership=meter.getByTestId('meter-ownership'),tap=async el=>el.tap({timeout:15000});
 const voltage=async(expected)=>{await expect(ownership).toBeVisible();if(await ownership.getAttribute('aria-pressed')==='false')await tap(ownership);await expect(ownership).toHaveAttribute('aria-pressed','true');await tap(meter.getByTestId('meter-mode-V'));await tap(meter.getByTestId('point-starterPlus'));await tap(meter.getByTestId('point-starterMinus'));await expect(meter.getByTestId('meter-reading')).toContainText(expected);await tap(meter.getByRole('button',{name:'Снять щупы',exact:true}));await tap(ownership);await expect(ownership).toHaveAttribute('aria-pressed','false');};
 expect(normal).toEqual([null,null]);await expect(id('world-info')).toBeVisible();await expect(page.getByTestId('order-checklist')).toHaveCount(0);
 await closePanel(page);await aimAndUseTouch(page,...starterGround.position,starterGround.label);const popup=page.getByRole('dialog',{name:starterGround.dialog});await expect(popup).toBeVisible();
 await use('load');await result('weak','ВЯЛЫЙ');await voltage('7.88');await use('detach');await expect(message).toContainText('Останови пуск');await use('load');await use('power');await use('detach');await phase('Ремонт');await contact('method-reseat');await contact('assemble');await phase('Контроль результата');await use('power');await use('load');await result('weak','ВЯЛЫЙ');await use('finish');await expect(message).toContainText('не восстановлена');await frame('wrong-reseat');
 await use('retry');await phase('Диагностика');await use('power');await use('detach');await contact('area-face');await expect(page.getByTestId('contact-inspection')).toContainText('Питтинг');await contact('method-replace');await contact('part-B');await contact('area-face');await expect(message).toContainText('совместимую деталь');await contact('part-A');await contact('area-face');await contact('area-seat');await contact('assemble');await phase('Контроль результата');await use('finish');await expect(message).toContainText('не восстановлена');await use('power');await use('load');await result('normal','НОРМА');await voltage('10.96');await frame('restored-pusk');await use('finish');await phase('Заказ выдан');
 await popup.getByRole('button',{name:'Вернуться к машине',exact:true}).tap({timeout:15000});await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});
