import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,openPanel,playerSlots,watchErrors,bagTool} from './support.mjs';
import {openBodyInspection,closeBodyInspection} from './spatial.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const SCENARIOS=[
 {...scenarioRef('body','L1-022B'),connector:false,answer:'Подтверждённое механическое препятствие',wrong:'Потеря питания в жгуте двери',repair:'Устранить механическое препятствие'}
];
for(const scenario of SCENARIOS)test.describe(scenario.caseId,()=>{
 const touch=!scenario.connector;
 if(touch)test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('world door close-up, manual evidence, controlled repair and repeatability',async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=watchErrors(page),{button,phase}=controls(page);
 const activate=locator=>touch?locator.tap():locator.click(),click=name=>activate(button(name));
 const id=name=>page.getByTestId(name);
 // The mobile world has its own Q button; this action intentionally operates the instrument inside the door close-up.
 const clear=()=>activate(id('instrument-panel').getByRole('button',{name:'Снять щупы',exact:true}));
 const chooseMode=async mode=>{await bagTool(page,'meter',{touch});await activate(id('meter-mode-'+mode));if(mode==='clamp'&&(await id('clamp-status').innerText()).includes('ZERO нужен'))await activate(id('clamp-zero'));};
 const measure=async(red,black,value)=>{await activate(id('point-'+red));await activate(id('point-'+black));await expect(id('meter-reading')).toContainText(value);await activate(id('measure'));};
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 await expect(id('body-summary')).toBeVisible();await expect(id('body-work')).toHaveCount(0);await expect(button('Подать команду приводу')).toHaveCount(0);await expect(button(scenario.answer)).toHaveCount(0);
 await openBodyInspection(page,{touch});await expect(id('body-caption')).toBeFocused();await expect(page.locator('.world')).toHaveAttribute('inert','');await expect(page.getByRole('dialog',{name:'Работа у двери'})).toBeVisible();
 if(touch)await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 const sampleVoltage=async expected=>{await chooseMode('V');await measure('doorMotorPlus','doorMotorMinus',expected,{clear:false});await clear();};
 const sampleClamp=async expected=>{await chooseMode('clamp');await activate(id('wire-motorWire'));await expect(id('meter-reading')).toContainText(expected);await activate(id('measure'));await clear();};
 const observe=async after=>{for(const pos of ['A','B']){
  await click('Положение двери '+pos);
  const open=!after&&scenario.connector&&pos==='B',jam=!after&&!scenario.connector;
  await sampleVoltage(open?'0.00':'12.40');await sampleClamp(open?'0.00':jam?'10.00':'4.00');await click('Записать движение');
 }};
 await expect(page.getByTestId('body-checklist')).toContainText('0/7');
 await expect(button('Независимый контроль направляющей')).toBeDisabled();
 await click('Подать команду приводу');
 if(scenario.connector){await chooseMode('clamp');await page.getByTestId('wire-motorPair').click();await expect(page.getByTestId('meter-reading')).toContainText('0.00');await page.getByTestId('measure').click();await expect(page.getByTestId('message')).toContainText('компенсируются');await expect(page.getByTestId('body-checklist')).toContainText('0/7');await clear();}
 await observe(false);
 const door=page.getByTestId('door-motion');await door.scrollIntoViewIfNeeded();const db=await door.boundingBox();
 if(touch)await page.touchscreen.tap(db.x+db.width*.25,db.y+db.height*.7);else{await page.mouse.move(db.x+db.width*.8,db.y+db.height*.7);await page.mouse.down();await page.mouse.move(db.x+db.width*.25,db.y+db.height*.7,{steps:5});await page.mouse.up();}
 await expect(page.getByLabel('Открытие двери')).toHaveValue('0');await sampleVoltage('12.40');
 if(scenario.connector){await sampleClamp('4.00');await click('Записать движение');}
 await expect(page.getByTestId('door-trace')).toContainText('3/3');
 await expect(page.getByTestId('body-checklist')).toContainText('6/7');
 await closeBodyInspection(page,{touch});await openPanel(page);await expect(id('body-summary')).toContainText('6/7');await expect(id('body-work')).toHaveCount(0);await openBodyInspection(page,{touch});await expect(id('body-checklist')).toContainText('6/7');
 await expect(page.locator('details.journal summary')).toContainText('6 уникальных');
 await click(scenario.wrong);await phase('Диагностика');
 const explanation=await page.getByTestId('message').textContent();
 expect(explanation).toContain(scenario.connector?'0 В и 0 А':'12,4 В, повышенный ток 10 А');
 expect(explanation).toContain('Независимый контроль направляющей');
 expect(explanation).not.toContain('Измерь падение под нагрузкой');
 await click(scenario.answer);await phase('Диагностика');await expect(page.getByTestId('message')).toContainText('направляющей');
 await click('Остановить привод');await click('Отключить питание цепи');
 await expect(button('Записать напряжение привода')).toHaveCount(0);
 await expect(page.getByTestId('measure')).toBeDisabled();await expect(button('Независимый контроль направляющей')).toBeEnabled();
 await click('Независимый контроль направляющей');
 await expect(page.getByTestId('body-checklist')).toContainText('7/7');
 await click(scenario.wrong);await phase('Диагностика');await click(scenario.answer);await phase('Согласованный ремонт');
 if(scenario.connector){
  const c=id=>id.startsWith('tool-')?bagTool(page,'connector-'+id.slice(5)):page.getByTestId('connector-'+id).click(),stage=page.getByTestId('connector-stage');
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
 await expect(id('door-trace')).toContainText('2/3');await expect(id('door-trace-step-3')).toHaveAttribute('data-status','next');
 await expect(button('Выдать автомобиль')).toBeDisabled();await expect(id('body-issue-readiness')).toContainText('направляющей');
 await click('Остановить привод');await click('Отключить питание цепи');await click('Независимый контроль направляющей');
 await expect(id('body-checklist')).toContainText('7/7');
 // The user's actual loop: all seven records are present, but return A is
 // still missing. The UI must distinguish it before another issue attempt.
 await expect(button('Выдать автомобиль')).toBeDisabled();
 await expect(id('body-issue-readiness')).toContainText('положение A');
 await expect(id('door-trace-condition')).toContainText('Первый замер A не заменяет возврат в A');
 if(touch){await id('door-trace').scrollIntoViewIfNeeded();const screenshot=testInfo.outputPath('door-return-A-missing-touch.png');await page.screenshot({path:screenshot});await testInfo.attach('door-return-A-missing-touch',{path:screenshot,contentType:'image/png'});}
 await click('Подключить питание цепи');await click('Подать команду приводу');await click('Положение двери A');await sampleVoltage('12.40');
 await expect(id('door-trace')).toContainText('3/3');await expect(button('Выдать автомобиль')).toBeEnabled();
 await click('Выдать автомобиль');await phase('Заказ выдан');await closeBodyInspection(page,{touch});await openPanel(page);
 await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
 expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='body'&&e.detail?.anchor==='bodyService')).toBeTruthy();
 expect(log.some(e=>e.name==='measure'&&e.detail?.origin==='popup'&&e.detail?.publicAfter?.traceCount===3)).toBeTruthy();
 expect(log.filter(e=>e.name==='finish'&&e.detail?.origin==='popup')).toHaveLength(1);
 });
});

test.describe(scenarioRef('body','L1-023').caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('native door X2: optional readings, wrong contact and actual repair',async({page},testInfo)=>{
  test.setTimeout(240000);
  const scenario=scenarioRef('body','L1-023'),errors=watchErrors(page),{button,phase}=controls(page);
  const id=name=>page.getByTestId(name),tap=locator=>locator.tap(),click=name=>tap(button(name));
  const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
  expect(normal).toEqual([null,null]);
  await expect(id('body-summary')).toBeVisible();await expect(id('connector-repair')).toHaveCount(0);
  await openBodyInspection(page,{touch:true});await expect(id('body-caption')).toBeFocused();
  await expect(button('Потеря питания в жгуте двери')).toHaveCount(0);
  await expect(id('body-checklist')).toHaveCount(0);
  const sample=async value=>{await tap(id('meter-mode-V'));await tap(id('point-doorMotorPlus'));await tap(id('point-doorMotorMinus'));await expect(id('meter-reading')).toContainText(value);await tap(id('instrument-panel').getByRole('button',{name:'Снять щупы',exact:true}));};
  const poweredB=async()=>{await click('Подключить питание цепи');await click('Подать команду приводу');await click('Положение двери B');};
  const c=name=>tap(id('connector-'+name));
  const equip=tool=>bagTool(page,'connector-'+tool,{touch:true});
  const fix=async pin=>{
   await click('Остановить привод');await click('Отключить питание цепи');await c('unplug');
   await expect(id('connector-confirm-1')).toHaveCount(0);await expect(id('connector-confirm-2')).toHaveCount(0);
   await c('lock');await equip('extractor');await c(pin+'-front');
   await c('part-A');await equip('stripper');await c('wire');await equip('crimper');await c('wire');await equip('inspect');await c('wire');await c(pin+'-front');await c('pull');
   await c('lock');await c('unplug');await phase('Контроль результата');
  };
  await click('Подать команду приводу');await click('Положение двери B');
  await bagTool(page,'meter',{touch:true});await sample('0.00');await expect(id('body-live-status')).toContainText('не движется');
  await click('Положение двери A');await sample('12.40');await expect(id('body-live-status')).toContainText('Стекло движется');
  await fix('2');await poweredB();await sample('0.00');await expect(id('body-live-status')).toContainText('не движется');
  await click('Выдать автомобиль');await phase('Контроль результата');await expect(id('message')).toContainText('начать заявку заново');
  await click('Начать заявку заново');await phase('Диагностика');
  await click('Подать команду приводу');await click('Положение двери B');
  await fix('1');await poweredB();await bagTool(page,'meter',{touch:true});await sample('12.40');
  await expect(id('body-live-status')).toContainText('Стекло движется');
  await expect(page.locator('details.journal summary')).toContainText('0 уникальных');
  await id('body-live-status').scrollIntoViewIfNeeded();
  const screenshot=testInfo.outputPath('door-x2-native-repaired.png');await page.screenshot({path:screenshot});await testInfo.attach('door-x2-native-repaired',{path:screenshot,contentType:'image/png'});
  await click('Выдать автомобиль');await phase('Заказ выдан');await closeBodyInspection(page,{touch:true});await openPanel(page);
  await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});
