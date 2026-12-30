import {readFileSync} from 'node:fs';
import {aimAndUseFast,openNtcInspection,closeNtcInspection} from './spatial.mjs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,closePanel,captureWorkshopSpawn} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const ntcLayout=JSON.parse(readFileSync(new URL('../../game/src/data/ntcScene.json',import.meta.url),'utf8'));
const NTC_LABELS={ntcSupply:'Источник опоры ECT',ntcInput:'Вход ECT',ntcGround:'Опорная масса ЭБУ',ntcReturn:'Возврат ECT',ntcPin1:'Вывод 1 NTC',ntcPin2:'Вывод 2 NTC'};
const SCENARIOS=[
 {...scenarioRef('ntc','L2-NTC-A'),answer:'Смещена характеристика NTC',wrong:'Потери в обратной цепи ECT',repair:'Заменить NTC на деталь по паспорту',before:[[20,'3.33','0.00'],[80,'1.05','0.00']],ohms:[[20,'4980.00'],[80,'660.00']],presentation:true},
 {...scenarioRef('ntc','L2-NTC-B'),answer:'Потери в обратной цепи ECT',wrong:'Смещена характеристика NTC',repair:'Восстановить обратную цепь ECT',before:[[20,'2.92','0.84'],[80,'1.74','1.31']],ohms:[[20,'2490.00'],[80,'330.00']],presentation:false}
];
for(const scenario of SCENARIOS)test(scenario.caseId+': '+scenario.answer+' — independent temperature, voltages and safe resistance/retest',async({page},testInfo)=>{
 // The expanded physical/popup scenarios previously completed close to 180s;
 // runner variation is not a failed action. Keep individual locator waits
 // unchanged, but bound each actual NTC scenario at four minutes.
 test.setTimeout(240000);
 const started=Date.now(),timing=label=>console.log('NTC '+scenario.caseId+' '+label+': '+(Date.now()-started)+' ms');
 const errors=watchErrors(page),{click,phase,chooseMode,measure}=controls(page);
 const canvas=page.locator('canvas[data-ready="true"]');
 // One representative sandbox is deliberately run beside an actual real save.
 // It verifies the console itself, text/vehicle/NPC projection and isolation.
 if(scenario.presentation){
  await page.goto('/');
  await expect(canvas).toHaveCount(1);
  expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
  await click('Принять первый заказ');await phase('Диагностика');
 }
 const normal=scenario.presentation?await playerSlots(page):[null,null];
 if(scenario.presentation)expect(normal[0]).toBeTruthy();
 const order=await openDebug(page,testInfo,scenario);
 await captureWorkshopSpawn(page,testInfo,'vehicle-'+scenario.caseId+'-workshop-spawn');
 if(scenario.presentation){
  await page.evaluate(order=>{
   const api=window.contactDebug;
   for(const [uid,p] of [['unknown-order','intro'],[order.uid,'repair']]){
    let rejected=false;try{api.loadOrder(uid,p);}catch{rejected=true;}
    if(!rejected)throw Error('Invalid start accepted');
   }
   const name=api.listTexts(order.customerUid).find(x=>x.uid.endsWith('.name'));
   if(!name)throw Error('Customer dictionary key missing');
   api.setEntityText(name.uid,'Тестовый клиент');api.setVehicleColor(order.vehicleUid,'#123456');api.setNpcName('npc.master','Тестовый мастер');
  },order);
  await expect(page.getByTestId('client-card')).toContainText('Тестовый клиент');
  await expect(canvas).toHaveAttribute('data-car-color','#123456');
  await click('КПК');
  await expect(page.locator('.known-list').filter({hasText:'Тестовый мастер'})).toHaveCount(1);
  await click('Заказ');
 }
 const thermal=async temp=>{const t=page.getByTestId('ntc-thermal');await t.scrollIntoViewIfNeeded();const box=await t.boundingBox();await page.mouse.move(box.x+box.width*(temp===20?.85:.15),box.y+box.height*.54);await page.mouse.down();await page.mouse.move(box.x+box.width*(temp===20?.15:.85),box.y+box.height*.54,{steps:4});await page.mouse.up();};
 const worldCanvas=page.getByTestId('workshop-canvas'),physical=!scenario.presentation;
 const worldSample=async(red,black,value,shot)=>{
  await click('Снять щупы');await closePanel(page);await expect(worldCanvas).toHaveAttribute('data-ntc-world','true');
  await aimAndUseFast(page,...ntcLayout.points[red],NTC_LABELS[red]);await aimAndUseFast(page,...ntcLayout.points[black],NTC_LABELS[black]);
  await expect(page.getByTestId('hud-meter')).toContainText(value);
  const records=page.getByTestId('hud-meter-records'),before=Number((await records.innerText()).match(/\d+/)[0]);
  await worldCanvas.focus();await page.keyboard.press('r');await expect.poll(async()=>Number((await records.innerText()).match(/\d+/)[0])).toBe(before+1);
  await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
  if(shot)await testInfo.attach(shot,{body:await page.screenshot(),contentType:'image/png'});
  await openNtcInspection(page);await expect(page.getByTestId('meter-reading')).toContainText(value);
 };
 const worldConnector=async(unplugged,expected)=>{
  await closePanel(page);
  await aimAndUseFast(page,...ntcLayout.connector[unplugged?'detached':'attached'],'Разъём ECT X3');
  await expect(worldCanvas).toHaveAttribute('data-ntc-connected',String(expected));
  await expect(worldCanvas).toHaveAttribute('data-ntc-pins',String(!expected));
  await openNtcInspection(page);
 };
 const powered=async(values,after=false,subset='all')=>{await chooseMode('V');for(const [temp,signal,ret] of values){await thermal(temp);if(subset!=='missing'){await page.getByTestId('ntc-thermometer').click();await page.getByTestId('ntc-scan').click();}for(const [p,value] of (subset==='input'?[['ntcInput',signal]]:subset==='missing'?[['ntcSupply','5.00'],['ntcReturn',ret]]:[['ntcSupply','5.00'],['ntcInput',signal],['ntcReturn',ret]])){
  if(physical&&temp===20&&p==='ntcInput')await worldSample(p,'ntcGround',value,after?null:'ntc-underhood-probes');else await measure(p,'ntcGround',value,{prefix:'ntc-node-',clear:false});
 }await click('Снять щупы');}};
 const resistance=async(values,after=false)=>{await chooseMode('ohm');for(const [temp,value] of values){await thermal(temp);if(physical&&after&&temp===20)await worldSample('ntcPin1','ntcPin2',value,'ntc-exposed-sensor-pins');else await measure('ntcPin1','ntcPin2',value,{prefix:'ntc-node-',clear:false});}await click('Снять щупы');};
 const info=async()=>{await closeNtcInspection(page);await openPanel(page);};
 await click(scenario.answer);await phase('Диагностика');
 await expect(page.getByTestId('ntc-scan')).toHaveCount(0);await openNtcInspection(page);
 await expect(page.getByTestId('ntc-caption')).toBeFocused();await expect(page.locator('.world')).toHaveAttribute('inert','');
 await page.getByTestId('ntc-scan').click();await expect(page.getByTestId('message')).toContainText('включи цепь ECT');
 await click('Включить цепь ECT');await powered(scenario.before,false,physical?'all':'input');
 await expect(page.getByTestId('ntc-checklist')).toContainText(physical?'10/12':'6/12');timing('powered observations');
 if(!physical){
  // Regression: differential reading is preserved as
  // supplementary data, but cannot satisfy separate reference-ground rows.
  await measure('ntcInput','ntcReturn','1.05',{prefix:'ntc-node-',clear:true});
  await expect(page.getByTestId('message')).toContainText('Вход ↔ возврат не заменяет эти три пары');
  await expect(page.getByTestId('ntc-checklist')).toContainText('6/12');await click('Снять щупы');
 }
 if(physical){await worldConnector(false,true);await expect(page.getByTestId('message')).toContainText('Останови систему');}
 await click('Выключить цепь ECT');await click('Отключить питание цепи');if(physical)await worldConnector(false,false);else await page.getByTestId('ntc-unplug').click();
 await page.getByTestId('ntc-scan').click();await expect(page.getByTestId('message')).toContainText('соедини разъём X3');await expect(page.getByTestId('message')).toContainText('подключи питание');
 await resistance(scenario.ohms);
 await expect(page.getByTestId('ntc-checklist')).toContainText(physical?'12/12':'8/12');timing('isolated resistance');
 if(!physical){
  for(const t of [20,80])for(const kind of ['source','return'])await expect(page.getByTestId('ntc-cell-'+t+'-'+kind)).toHaveAttribute('data-recorded','false');
  // Compare each actual cell (not innerText table formatting vs textContent).
  const matrix=async()=>({heading:await page.getByTestId('ntc-checklist').locator('h4').textContent(),
   cells:await page.getByTestId('ntc-checklist').locator('[data-testid^="ntc-cell-"]').evaluateAll(els=>els.map(el=>({id:el.dataset.testid,recorded:el.dataset.recorded,value:el.textContent})))});
  const snapshot=await matrix();expect(snapshot.cells).toHaveLength(12);expect(snapshot.cells.filter(c=>c.recorded==='true')).toHaveLength(8);
  await info();await expect.poll(matrix).toEqual(snapshot);
  await openNtcInspection(page);await expect.poll(matrix).toEqual(snapshot);
  await page.getByTestId('ntc-temp-80').click();await expect(page.getByTestId('ntc-state')).toContainText('80 °C');
  await testInfo.attach('ntc-eight-observations-retained',{body:await page.screenshot(),contentType:'image/png'});
  await page.getByTestId('ntc-unplug').click();await click('Подключить питание цепи');await click('Включить цепь ECT');
  await powered(scenario.before,false,'missing');await expect(page.getByTestId('ntc-checklist')).toContainText('12/12');timing('four missing observations completed');
  await click('Выключить цепь ECT');await click('Отключить питание цепи');await page.getByTestId('ntc-unplug').click();
 }
 await info();await click(scenario.wrong);await phase('Диагностика');
 await click(scenario.answer);await phase('Согласованный ремонт');
 await click(scenario.repair);await phase('Контроль результата');timing('agreed repair');await openNtcInspection(page);
 await resistance([[20,'2490.00'],[80,'330.00']],true);
 await info();await click('Выдать автомобиль');await phase('Контроль результата');await openNtcInspection(page);
 if(physical)await worldConnector(true,true);else await page.getByTestId('ntc-unplug').click();await click('Подключить питание цепи');await click('Включить цепь ECT');
 await powered([[20,'2.50','0.00'],[80,'0.59','0.00']],true);await info();await click('Выдать автомобиль');
 await debugDone(page,order.uid,normal);timing('independent retest and issue complete');
 if(physical){const events=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);const probes=events.filter(e=>e.kind==='world'&&e.name==='interact').map(e=>e.detail.target);expect(probes.filter(p=>p==='ntcInput')).toHaveLength(2);expect(probes.filter(p=>p==='ntcGround')).toHaveLength(2);expect(probes).toContain('ntcPin1');expect(probes).toContain('ntcPin2');expect(probes.filter(p=>p==='ntcConnector')).toHaveLength(3);
  const connectors=events.filter(e=>e.kind==='action'&&e.name==='ntcUnplug'&&e.detail?.origin==='world');expect(connectors).toHaveLength(3);
  expect(connectors[0].detail).toMatchObject({target:'ntcConnector',publicBefore:{disconnected:false}});expect(connectors[0].feedback).toContain('Останови систему');expect(connectors[0].detail.publicAfter).toBeUndefined();
  expect(connectors[1].detail.publicAfter.disconnected).toBe(true);expect(connectors[2].detail.publicAfter.disconnected).toBe(false);
  expect(events.some(e=>e.name==='popup-open'&&e.detail?.popup==='ntc'&&e.detail?.anchor==='ntcService')).toBeTruthy();
  expect(events.some(e=>e.name==='ntcRecord'&&e.detail?.origin==='popup'&&e.detail?.publicAfter?.recordCount>e.detail?.publicBefore?.recordCount&&e.detail?.publicAfter?.checklist?.total===12)).toBeTruthy();}
 if(scenario.presentation){
  await page.reload();await phase('Знакомство');
  await expect(page.getByTestId('client-card')).not.toContainText('Тестовый клиент');
  expect(await playerSlots(page)).toEqual(normal);
  await page.goto('/');await expect(canvas).toHaveCount(1);await phase('Диагностика');
  expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
  expect(await playerSlots(page)).toEqual(normal);
 }
 expect(errors).toEqual([]);
});
