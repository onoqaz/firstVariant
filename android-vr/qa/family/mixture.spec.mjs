import {readFileSync} from 'node:fs';
import {aimAndUseFast} from './spatial.mjs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,closePanel} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const smokeLayout=JSON.parse(readFileSync(new URL('../../game/src/data/smokeScene.json',import.meta.url),'utf8'));
const SCENARIOS=[
 {...scenarioRef('mixture','L2-017'),answer:'Неучтённый воздух во впуске',wrong:'Подтверждена потеря подачи под нагрузкой',repair:'Восстановить подтверждённый участок впуска',supplyFault:false,baseline:{idle:['+18 %','+8 %','0.99','40 у. е.'],load:['+3 %','+4 %','1.00','100 у. е.']}},
 {...scenarioRef('mixture','L2-018'),answer:'Подтверждена потеря подачи под нагрузкой',wrong:'Неучтённый воздух во впуске',repair:'Восстановить доказанную питающую ветвь',supplyFault:true,baseline:{idle:['+4 %','+3 %','1.00','40 у. е.'],load:['+17 %','+9 %','1.02','100 у. е.']}}
];
const pids=['stft','ltft','upstream','request'];
const leakPoints=['joint','vacuum','filter'];
for(const scenario of SCENARIOS)test(scenario.caseId+': '+scenario.answer+' — selected PIDs, closed loop, independent supply and intake tests',async({page},testInfo)=>{
 const errors=watchErrors(page),{click,phase,chooseMode,measure}=controls(page);
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 const capture=page.getByTestId('trim-capture'),loop=page.getByTestId('trim-loop');
 await capture.click();await expect(page.getByTestId('message')).toContainText('активный');
 if(!scenario.supplyFault){
  await closePanel(page);
  await aimAndUseFast(page,-.98,1.36,-1.15,'Салон · диагностический разъём');
  await expect(page.getByTestId('diagnostic-panel')).toBeVisible();
  await expect(page.getByTestId('scanner-cabin')).toBeVisible();
 }
 const link=page.getByTestId('scanner-link-status'),engine=page.getByTestId('scanner-block-engine');
 await expect(link).toContainText('не подключён');
 await engine.click();await expect(page.getByTestId('message')).toContainText('Сначала подключи');
 await page.getByTestId('scanner-dlc').click();await expect(link).toContainText('Зажигание выключено');
 await engine.click();await expect(page.getByTestId('message')).toContainText('Сначала подключи');
 await page.getByTestId('scanner-ignition').click();await expect(link).toContainText('выбери блок');
 await page.getByTestId('scanner-block-body').click();await expect(link).toContainText('не отвечает');
 await expect(page.getByTestId('trim-pid-stft')).toContainText('—');
 await capture.click();await expect(page.getByTestId('message')).toContainText('активный сеанс');
 await engine.click();await expect(link).toContainText('Связь с ЭБУ двигателя установлена');
 await expect(loop).toContainText('двигатель остановлен');
 await capture.click();await expect(page.getByTestId('message')).toContainText('замкнутого контура');
 if(!scenario.supplyFault)await testInfo.attach('scan-driver-footwell',{body:await page.getByTestId('scanner-cabin').screenshot(),contentType:'image/png'});
 await click('Запустить двигатель');
 await page.getByTestId('trim-bank-B2').click();await expect(loop).toContainText('не поддерживается');
 await capture.click();await expect(page.getByTestId('message')).toContainText('банк');
 await page.getByTestId('trim-bank-B1').click();await page.getByTestId('trim-mode-warmup').click();
 await expect(loop).toContainText('OPEN LOOP');await capture.click();
 await expect(page.getByTestId('message')).toContainText('замкнутого контура');
 const observe=async after=>{
  await chooseMode('V');
  for(const mode of ['idle','load']){
   await page.getByTestId('trim-mode-'+mode).click();await expect(loop).toContainText('CLOSED LOOP');
   if(after){
    // Retained LTFT is an actual displayed value; the model learns one cell only
    // after the documented cycle, not by a diagnostic shortcut.
    await expect(page.getByTestId('trim-pid-ltft')).toContainText(scenario.baseline[mode][1]);
    await page.getByTestId('trim-adapt').click();
   }
   const expected=after?(mode==='idle'?['+1 %','+1 %','1.00','40 у. е.']:['0 %','+2 %','1.00','100 у. е.']):scenario.baseline[mode];
   for(const [index,pid] of pids.entries()){
    const key=page.getByTestId('trim-pid-'+pid);await expect(key).toContainText(expected[index]);
    await key.click();await capture.click();
   }
   const bad=!after&&scenario.supplyFault&&mode==='load';
   await expect(page.getByTestId('trim-flow')).toContainText(mode==='idle'?'Запрос 40 / факт 40':bad?'Запрос 100 / факт 64':'Запрос 100 / факт 100');
   await click('Записать независимый отчёт подачи');
   for(const [red,black,value] of [['trimSource','trimGround','12.40'],['trimFeed','trimGround',bad?'9.80':'12.40'],['trimSource','trimFeed',bad?'2.60':'0.00']]){
    await measure(red,black,value,{prefix:'trim-node-',clear:false});await click('Снять щупы');
   }
  }
 };
 await observe(false);await click(scenario.answer);await phase('Диагностика');
 await expect(page.getByTestId('mixture-checklist')).toContainText('6/9');
 await expect(page.getByTestId('order-feedback')).toContainText('Трассер: впускной стык');
 await expect(page.getByTestId('order-feedback')).toContainText('двигатель остановлен, питание отключено');
 await click('Записать независимый отчёт подачи');
 await expect(page.getByTestId('mixture-checklist')).toContainText('6/9');
 const tracer=async after=>{
  const record=page.getByTestId('tracer-record');
  await expect(record).toBeDisabled();await page.getByTestId('tracer-power').click();await expect(page.getByTestId('tracer-message')).toContainText('Нужны');
  await page.getByTestId('tracer-tool-hose').click();await page.getByTestId('tracer-target-wrong').click();await expect(page.getByTestId('tracer-message')).toContainText('только');
  const physical=!after&&!scenario.supplyFault;
  if(physical){
   const canvas=page.getByTestId('workshop-canvas'),hud=page.getByTestId('hud-smoke-message');
   await closePanel(page);
   await expect(canvas).toHaveAttribute('data-smoke-hose','false');
   await expect(canvas).toHaveAttribute('data-smoke-plume','false');
   await aimAndUseFast(page,...smokeLayout.port,'Порт трассера');await expect(hud).toContainText('состыкован');await expect(canvas).toHaveAttribute('data-smoke-hose','true');
   await aimAndUseFast(page,...smokeLayout.cap,'Свободный порт');await expect(hud).toContainText('заглушён');await expect(canvas).toHaveAttribute('data-smoke-cap','true');
   await aimAndUseFast(page,...smokeLayout.power,'Выключатель трассера');await expect(hud).toContainText('Осмотри');await expect(canvas).toHaveAttribute('data-smoke-plume','false');
   await aimAndUseFast(page,...smokeLayout.joint,'Впускной стык');
   await expect(page.getByTestId('hud-smoke-observation')).toContainText('виден след');
   await expect(canvas).toHaveAttribute('data-smoke-plume','true');
   await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
   await testInfo.attach('world-smoke-plume',{body:await page.screenshot(),contentType:'image/png'});
   const worldRecord=page.getByTestId('hud-smoke-record');await expect(worldRecord).toBeHidden();await page.getByTestId('hud-settings-smoke').click();await expect(worldRecord).toBeVisible();
   await expect(worldRecord).toBeEnabled();
   expect(await worldRecord.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit===el||el.contains(hit);})).toBe(true);
   await worldRecord.click({timeout:15000});
   await openPanel(page);
   // Identical shared session and real record survive presentation switch.
   await expect(page.getByTestId('tracer-station')).toContainText('Записано 1/3');
   await expect(page.getByTestId('tracer-plume')).toBeVisible();
  }else{
   await page.getByTestId('tracer-target-port').click();await page.getByTestId('tracer-target-cap').click();await page.getByTestId('tracer-power').click();
  }
  for(const point of physical?leakPoints.slice(1):leakPoints){await page.getByTestId('tracer-target-'+point).click();await expect(record).toBeEnabled();await expect(page.getByTestId('tracer-plume')).toHaveCount(!after&&!scenario.supplyFault&&point==='joint'?1:0);if(!after&&!scenario.supplyFault&&point==='joint')await testInfo.attach('tracer-station',{body:await page.getByTestId('tracer-station').screenshot(),contentType:'image/png'});await record.click();}
  await page.getByTestId('tracer-power').click();await expect(record).toBeDisabled();
 };
 await page.getByTestId('tracer-power').click();await expect(page.getByTestId('tracer-message')).toContainText('Останови двигатель');
 await click('Остановить двигатель');await click('Отключить питание цепи');await expect(link).toContainText('Питание цепи отключено');await tracer(false);
 await click(scenario.wrong);await phase('Диагностика');
 await expect(page.getByTestId('order-feedback')).toContainText('выбранная гипотеза не подтверждается');
 await expect(page.getByTestId('mixture-checklist')).toContainText('9/9');
 await click(scenario.answer);await phase('Согласованный ремонт');
 await click(scenario.repair);await phase('Контроль результата');
 await expect(page.getByTestId('mixture-checklist')).toContainText('0/9');
 await tracer(true);
 await click('Выдать автомобиль');await phase('Контроль результата');
 await expect(page.getByTestId('order-feedback')).toContainText('STFT/LTFT');
 await click('Подключить питание цепи');await click('Запустить двигатель');
 await expect(link).toContainText('выбери блок');await engine.click();await expect(link).toContainText('Связь с ЭБУ двигателя установлена');
 await observe(true);await click('Выдать автомобиль');
 await debugDone(page,order.uid,normal);
 // The same ephemeral session records actual closed-drawer and SVG actions
 // without a second persisted observation/action or a hidden variant field.
 const events=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
 const scannerEvents=events.filter(e=>e.kind==='action'&&e.name==='scannerSelect');
 expect(scannerEvents.some(e=>e.detail.action.block==='body'&&e.feedback.includes('не отвечает'))).toBe(true);
 expect(scannerEvents.filter(e=>e.detail.action.block==='engine'&&e.detail.outcome==='applied')).toHaveLength(2);
 if(!scenario.supplyFault)expect(events.some(e=>e.kind==='world'&&e.name==='interact'&&e.detail.target==='scannerCabin')).toBe(true);
 const ephemeral=events.filter(e=>e.kind==='ui'&&e.name==='smoke-action');
 expect(ephemeral.some(e=>e.detail.target==='wrong'&&e.detail.outcome==='feedback-only'&&e.feedback.includes('только'))).toBe(true);
 expect(ephemeral.some(e=>e.detail.target==='port'&&e.detail.outcome==='applied')).toBe(true);
 const observed=ephemeral.filter(e=>e.detail.type==='target'&&typeof e.detail.shown==='boolean');
 expect(observed.map(e=>e.detail.target)).toEqual(['joint','vacuum','filter','joint','vacuum','filter']);
 expect(observed.filter(e=>e.detail.shown).map(e=>e.detail.target)).toEqual(scenario.supplyFault?[]:['joint']);
 const persisted=events.filter(e=>e.kind==='action'&&e.name==='smokeMixture');
 expect(persisted.map(e=>e.detail.action.zone)).toEqual(['joint','vacuum','filter','joint','vacuum','filter']);
 expect(persisted).toHaveLength(6);
 expect(ephemeral.every(e=>!('variant' in e.context)&&!('fault' in e.detail))).toBe(true);
 expect(errors).toEqual([]);
});
