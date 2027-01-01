import {test,expect} from '@playwright/test';
import {aimAndUseTouch,openMixtureInspection,closeMixtureInspection} from './spatial.mjs';
import {controls,debugDone,openDebug,playerSlots,watchErrors,bagTool,openPanel} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
const cases=[
 {...scenarioRef('mixture','L2-017'),part:'intake',wrong:'feed',leak:true,baseline:{idle:['+18 %','+8 %','0.99','40 у. е.'],load:['+3 %','+4 %','1.00','100 у. е.']}},
 {...scenarioRef('mixture','L2-018'),part:'feed',wrong:'intake',leak:false,baseline:{idle:['+4 %','+3 %','1.00','40 у. е.'],load:['+17 %','+9 %','1.02','100 у. е.']}}
];
const pids=['stft','ltft','upstream','request'];
for(const scenario of cases)test.describe(scenario.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('native mixture: scanner, independent smoke and feed, wrong part then actual repair',async({page},testInfo)=>{
  test.setTimeout(240000);
  const errors=watchErrors(page),{button,phase}=controls(page),id=name=>page.getByTestId(name),tap=el=>el.tap(),click=name=>tap(button(name));
  const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);expect(normal).toEqual([null,null]);
  await expect(id('mixture-summary')).toBeVisible();await expect(id('mixture-parts')).toHaveCount(0);await expect(button('Запустить двигатель')).toHaveCount(0);
  await tap(id('order-scheme-open'));const reference=page.getByRole('img',{name:'Низковольтная модель цепи подачи, точки мультиметра'});await expect(reference).toBeVisible();await expect(reference.locator('[role="button"], [tabindex]')).toHaveCount(0);await expect(id('instrument-panel')).toHaveCount(0);await click('Вернуться к заказу');await expect(reference).toHaveCount(0);
  if(scenario.leak){
   await tap(id('panel-close'));await aimAndUseTouch(page,-.98,1.36,-1.15,'Салон · диагностический разъём');await expect(id('scanner-cabin')).toBeVisible();
  }else await openMixtureInspection(page,{touch:true});
  await expect(id('mixture-checklist')).toHaveCount(0);
  const link=id('scanner-link-status'),engine=id('scanner-block-engine'),loop=id('trim-loop');
  const connect=async()=>{await tap(id('scanner-dlc'));await tap(id('scanner-ignition'));await tap(engine);await expect(link).toContainText('Связь с ЭБУ двигателя установлена');};
  const start=async()=>{await click('Запустить двигатель');await tap(engine);};
  const stop=async()=>{await click('Остановить двигатель');await click('Отключить питание цепи');};
  const clear=()=>tap(id('instrument-panel').getByRole('button',{name:'Снять щупы',exact:true}));
  const voltage=async(red,black,value)=>{await tap(id('meter-mode-V'));await tap(id('trim-node-'+red));await tap(id('trim-node-'+black));await expect(id('meter-reading')).toContainText(value);await clear();};
  const check=async repaired=>{
   for(const mode of ['idle','load']){
    await tap(id('trim-mode-'+mode));await expect(loop).toContainText('CLOSED LOOP');const expected=repaired?(mode==='idle'?['+1 %','+1 %','1.00','40 у. е.']:['0 %','+2 %','1.00','100 у. е.']):scenario.baseline[mode];
    if(repaired)await tap(id('trim-adapt'));
    for(const [i,pid] of pids.entries()){await tap(id('trim-pid-'+pid));await expect(id('trim-pid-'+pid)).toHaveAttribute('aria-pressed','true');await expect(id('trim-pid-'+pid)).toContainText(expected[i]);}
    const bad=!repaired&&!scenario.leak&&mode==='load';
    await expect(id('trim-flow')).toContainText(mode==='idle'?'Запрос 40 / факт 40':bad?'Запрос 100 / факт 64':'Запрос 100 / факт 100');
    await voltage('trimSource','trimGround','12.40');await voltage('trimFeed','trimGround',bad?'9.80':'12.40');
    if(mode==='load')await voltage('trimSource','trimFeed',bad?'2.60':'0.00');
   }
  };
  const tracer=async leak=>{
   await tap(id('tracer-tool-hose'));await tap(id('tracer-target-port'));await tap(id('tracer-target-cap'));await tap(id('tracer-power'));await tap(id('tracer-target-joint'));await expect(id('tracer-plume')).toHaveCount(leak?1:0);
   await tap(id('tracer-target-vacuum'));await expect(id('tracer-plume')).toHaveCount(0);await tap(id('tracer-target-filter'));await expect(id('tracer-plume')).toHaveCount(0);await tap(id('tracer-power'));
  };
  const repair=async part=>{await tap(id('mixture-part-'+part));await phase('Ремонт');await tap(id('mixture-install-new'));await phase('Контроль результата');};
  await connect();await closeMixtureInspection(page,{touch:true});const hud=id('hud-mixture');await expect(hud).toHaveAttribute('aria-pressed','false');await hud.tap();await expect(hud).toHaveAttribute('aria-pressed','true');await openMixtureInspection(page,{touch:true});await expect(hud).toHaveCount(0);await expect(button('Остановить двигатель')).toHaveAttribute('aria-pressed','true');await tap(engine);await bagTool(page,'meter',{touch:true});
  await tap(id('trim-mode-warmup'));await expect(loop).toContainText('OPEN LOOP');await check(false);
  await tap(id('mixture-part-'+scenario.part));await expect(id('message')).toContainText('Останови двигатель');
  await stop();await tracer(scenario.leak);await repair(scenario.wrong);
  await click('Подключить питание цепи');await start();await tap(id('trim-mode-'+(scenario.leak?'idle':'load')));
  await expect(id('trim-pid-stft')).toContainText(scenario.leak?'+18 %':'+17 %');await click('Выдать автомобиль');await phase('Контроль результата');await expect(id('message')).toContainText('Можно начать заявку заново');
  await click('Начать заявку заново');await phase('Диагностика');await click('Отключить питание цепи');await repair(scenario.part);await tracer(false);
  await click('Подключить питание цепи');await connect();await start();await bagTool(page,'meter',{touch:true});await check(true);
  await expect(id('mixture-issue-readiness')).toContainText('Можно выдать автомобиль');await expect(page.locator('.journal ol li')).toHaveCount(0);
  const screenshot=testInfo.outputPath('mixture-repaired.png');await page.screenshot({path:screenshot});await testInfo.attach('mixture-repaired',{path:screenshot,contentType:'image/png'});
  await click('Выдать автомобиль');await phase('Заказ выдан');await closeMixtureInspection(page,{touch:true});await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
  expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='mixtureService'&&e.detail?.anchor==='mixtureService')).toBeTruthy();
  if(scenario.leak)expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='mixtureService'&&e.detail?.anchor==='scannerCabin')).toBeTruthy();
  expect(log.some(e=>e.name==='mixtureWork'&&e.detail?.origin==='popup')).toBeTruthy();
 });
});
