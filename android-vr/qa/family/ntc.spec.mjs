import {readFileSync} from 'node:fs';
import {aimAndUseTouch,openNtcInspection,closeNtcInspection} from './spatial.mjs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,bagTool} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
const layout=JSON.parse(readFileSync(new URL('../../game/src/data/ntcScene.json',import.meta.url),'utf8'));
const cases=[
 {...scenarioRef('ntc','L2-NTC-A'),part:'sensor',wrong:'return',cold:'3.33',hot:'1.05',returnCold:'0.00',ohms:['4980.00','660.00']},
 {...scenarioRef('ntc','L2-NTC-B'),part:'return',wrong:'sensor',cold:'2.92',hot:'1.74',returnCold:'0.84',ohms:['2490.00','330.00']}
];
for(const scenario of cases)test.describe(scenario.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('native ECT: manual probes, wrong part, physical repair and two temperature references',async({page},testInfo)=>{
  test.setTimeout(240000);
  const errors=watchErrors(page),{button,phase}=controls(page),id=name=>page.getByTestId(name),tap=el=>el.tap({timeout:15000}),click=name=>tap(button(name));
  const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
  expect(normal).toEqual([null,null]);
  await expect(id('ntc-order')).toBeVisible();await expect(id('ntc-service-parts')).toHaveCount(0);
  await expect(button('Смещена характеристика NTC')).toHaveCount(0);
  await tap(id('order-scheme-open'));const reference=page.getByRole('img',{name:'Схема датчика температуры ECT: точки измерения'});await expect(reference).toBeVisible();await expect(reference).toContainText(/Сигнальная\s*масса ECT/);await expect(reference.locator('[role="button"]')).toHaveCount(0);await expect(page.locator('.order-schematic')).not.toContainText(/возврат/i);await click('Вернуться к заказу');await expect(reference).toHaveCount(0);
  await openNtcInspection(page,{touch:true});await expect(id('ntc-caption')).toBeFocused();await expect(id('ntc-node-ntcReturn')).toHaveAttribute('aria-label','Сигнальная масса ECT');await expect(id('instrument-panel')).toHaveCount(0);await expect(id('ntc-unplug')).toHaveAttribute('aria-label','Разъединить разъём ECT');
  const clear=()=>tap(id('instrument-panel').getByRole('button',{name:'Снять щупы',exact:true}));
  const temp=t=>tap(id('ntc-temp-'+t));
  const measure=async(mode,red,black,value,record=false)=>{await tap(id('meter-mode-'+mode));await tap(id('ntc-node-'+red));await tap(id('ntc-node-'+black));await expect(id('meter-reading')).toContainText(value);if(record)await tap(id('measure'));await clear();};
  const powered=async()=>{await tap(id('ntc-unplug'));await click('Подключить питание цепи');await click('Включить цепь ECT');};
  const disconnect=async()=>{await click('Выключить цепь ECT');await click('Отключить питание цепи');await tap(id('ntc-unplug'));};
  const replace=async part=>{await tap(id('ntc-part-'+part));await phase('Ремонт');await expect(id('ntc-install-new')).toBeVisible();await tap(id('ntc-install-new'));await phase('Контроль результата');};
  await click('Включить цепь ECT');await bagTool(page,'meter',{touch:true});
  if(scenario.part==='return'){
   await closeNtcInspection(page,{touch:true});await aimAndUseTouch(page,...layout.points.ntcInput,'Вход ECT');await aimAndUseTouch(page,...layout.points.ntcGround,'Опорная масса ЭБУ');await expect(id('hud-meter')).toContainText(scenario.cold);
   await openNtcInspection(page,{touch:true});await clear();
  }else await measure('V','ntcInput','ntcGround',scenario.cold);
  await measure('V','ntcReturn','ntcGround',scenario.returnCold);
  await temp(80);await measure('V','ntcInput','ntcGround',scenario.hot);
  await tap(id('ntc-part-'+scenario.part));await expect(id('message')).toContainText('Выключи цепь ECT');await phase('Диагностика');
  await disconnect();
  await measure('ohm','ntcPin1','ntcPin2',scenario.ohms[1]);await temp(20);await measure('ohm','ntcPin1','ntcPin2',scenario.ohms[0]);
  await replace(scenario.wrong);await powered();await measure('V','ntcInput','ntcGround',scenario.cold,true);
  await expect(id('order-issue')).toHaveCount(0);await tap(id('ntc-back-order'));await tap(id('order-issue'));await phase('Контроль результата');await expect(id('message')).toContainText('Продолжай поиск');
  await expect(id('order-retry')).toBeVisible();
  await tap(id('panel-close'));await openNtcInspection(page,{touch:true});
  await tap(page.getByText('Записанные наблюдения (по желанию)',{exact:true}));await expect(id('ntc-checklist')).toContainText('1/12');await tap(page.getByText('Записанные наблюдения (по желанию)',{exact:true}));
  await disconnect();await replace(scenario.part);
  await powered();await measure('V','ntcInput','ntcGround','2.50');await expect(id('ntc-live')).toContainText('ECT сканера: 20 °C');
  await temp(80);await measure('V','ntcInput','ntcGround','0.59');await expect(id('ntc-live')).toContainText('ECT сканера: 80 °C');
  await measure('V','ntcReturn','ntcGround','0.00');
  await expect(id('ntc-issue-readiness')).toHaveCount(0);
  await tap(page.getByText('Записанные наблюдения (по желанию)',{exact:true}));await expect(id('ntc-checklist')).toContainText('0/12');
  const screenshot=testInfo.outputPath('ntc-repaired.png');await page.screenshot({path:screenshot});await testInfo.attach('ntc-repaired',{path:screenshot,contentType:'image/png'});
  await tap(id('ntc-back-order'));await tap(id('order-issue'));await phase('Заказ выдан');await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
  expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='ntc'&&e.detail?.anchor==='ntcService')).toBeTruthy();
  expect(log.some(e=>e.name==='ntcWork'&&e.detail?.origin==='popup')).toBeTruthy();
 });
});
