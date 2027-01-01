import {readFileSync} from 'node:fs';
import {aimAndUseTouch,openNtcInspection,closeNtcInspection} from './spatial.mjs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,closePanel,bagTool} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
const layout=JSON.parse(readFileSync(new URL('../../game/src/data/ntcScene.json',import.meta.url),'utf8'));
const cases=[
 {...scenarioRef('ntc','L2-NTC-A'),part:'sensor',wrong:'return',cold:'3.33',hot:'1.05',returnCold:'0.00',ohms:['4980.00','660.00']},
 {...scenarioRef('ntc','L2-NTC-B'),part:'return',wrong:'sensor',cold:'2.92',hot:'1.74',returnCold:'0.84',ohms:['2490.00','330.00']}
];
const labels={ntcSupply:'Источник опоры ECT',ntcInput:'Вход ECT',ntcGround:'Опорная масса ЭБУ',ntcReturn:'Сигнальная масса ECT',ntcPin1:'Вывод 1 NTC',ntcPin2:'Вывод 2 NTC'};
for(const scenario of cases)test.describe(scenario.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('native ECT: real world probes, HUD temperature and power, local repair',async({page},testInfo)=>{
  test.setTimeout(240000);
  const errors=watchErrors(page),{phase}=controls(page),id=name=>page.getByTestId(name),tap=el=>el.tap({timeout:15000});
  const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);expect(normal).toEqual([null,null]);await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model',scenario.part==='sensor'?'vehicle.model.skoda-octavia-a4-bfq':'vehicle.model.vaz-2111-15');await expect(page.getByTestId('vehicle-passport')).toBeVisible();
  await expect(id('ntc-order')).toBeVisible();await expect(id('ntc-service-parts')).toHaveCount(0);
  await tap(id('order-scheme-open'));const reference=page.getByRole('img',{name:'Схема датчика температуры ECT: точки измерения'});
  await expect(reference).toBeVisible();await expect(reference).toContainText(/Сигнальная\s*масса ECT/);await expect(reference.locator('[role="button"]')).toHaveCount(0);await expect(page.locator('.order-schematic')).not.toContainText(/возврат/i);
  await tap(id('scheme-inspect'));await expect(id('ntc-caption')).toBeFocused();await expect(id('ntc-service-parts')).toBeVisible();await expect(id('instrument-panel')).toHaveCount(0);await expect(page.locator('[data-testid^="ntc-node-"]')).toHaveCount(0);
  await tap(page.getByRole('button',{name:'Вернуться к схеме',exact:true}));await expect(id('scheme-inspect')).toBeFocused();await tap(page.getByRole('button',{name:'Вернуться к заказу',exact:true}));await closePanel(page);
  await bagTool(page,'meter',{touch:true,restore:false});
  const clear=()=>tap(id('touch-clear'));
  const mode=async value=>{const toggle=id('hud-settings-meter');if(await toggle.getAttribute('aria-expanded')!=='true')await tap(toggle);await id('hud-meter-mode').selectOption(value);await tap(toggle);};
  const point=p=>aimAndUseTouch(page,...layout.points[p],labels[p]);
  const sample=async(red,black,value,record=false)=>{await clear();await point(red);await point(black);await expect(id('hud-meter')).toContainText(value);if(record)await tap(id('touch-record'));await clear();};
  const temp=async t=>{if((await id('hud-ntc-temperature').getAttribute('aria-pressed'))!==(t===80?'true':'false'))await tap(id('hud-ntc-temperature'));await expect(id('ntc-world-status')).toContainText('ТЕРМОМЕТР '+t+' °C');};
  await tap(id('hud-ntc-command'));await mode('V');await sample('ntcInput','ntcGround',scenario.cold);await sample('ntcReturn','ntcGround',scenario.returnCold);await temp(80);await sample('ntcInput','ntcGround',scenario.hot);
  await openNtcInspection(page,{touch:true});await tap(id('ntc-part-'+scenario.part));await expect(id('message')).toContainText('Выключи цепь ECT');await phase('Диагностика');
  await tap(id('ntc-service-mode'));await expect(id('ntc-service-state')).toContainText('X3 снят');await closeNtcInspection(page,{touch:true});
  await mode('ohm');await sample('ntcPin1','ntcPin2',scenario.ohms[1]);await temp(20);await sample('ntcPin1','ntcPin2',scenario.ohms[0]);await mode('V');
  const replace=async part=>{await tap(id('ntc-part-'+part));await phase('Ремонт');await tap(id('ntc-install-new'));await phase('Контроль результата');};
  const restore=async()=>{await tap(id('ntc-service-mode'));await expect(id('ntc-service-state')).toContainText('X3 соединён');await closeNtcInspection(page,{touch:true});await tap(id('hud-ntc-command'));};
  await openNtcInspection(page,{touch:true});await replace(scenario.wrong);await restore();await sample('ntcInput','ntcGround',scenario.cold,true);await tap(id('hud-ntc-record'));
  await openPanel(page);await tap(id('order-issue'));await phase('Контроль результата');await expect(id('message')).toContainText('Продолжай поиск');await expect(id('order-retry')).toBeVisible();await closePanel(page);
  await openNtcInspection(page,{touch:true});await tap(id('ntc-service-mode'));await replace(scenario.part);await restore();
  await sample('ntcInput','ntcGround','2.50');await expect(id('ntc-world-status')).toContainText('ECT 20 °C');await temp(80);await sample('ntcInput','ntcGround','0.59');await expect(id('ntc-world-status')).toContainText('ECT 80 °C');await sample('ntcReturn','ntcGround','0.00');
  const path=testInfo.outputPath('ntc-world-repaired.png');await page.screenshot({path});await testInfo.attach('ntc-world-repaired',{path,contentType:'image/png'});
  await openPanel(page);await tap(id('order-issue'));await phase('Заказ выдан');await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
  expect(log.some(e=>e.name==='ntcWork'&&e.detail?.origin==='popup')).toBeTruthy();expect(log.some(e=>e.name==='probe'&&e.detail?.origin==='world'&&e.detail?.target==='ntcPin1')).toBeTruthy();expect(log.filter(e=>e.name==='probe'&&e.detail?.origin==='popup')).toHaveLength(0);
 });
});
