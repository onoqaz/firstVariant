import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {aimAndUseTouch,walkToTouch,openMixtureInspection,closeMixtureInspection} from './spatial.mjs';
import {controls,debugDone,openDebug,playerSlots,watchErrors,bagTool,openPanel,closePanel} from './support.mjs';
import {worldMeter} from './world-meter.mjs';
import {scenarioRef} from './projectRegistry.mjs';
const cases=[
 {...scenarioRef('mixture','L2-017'),part:'intake',wrong:'feed',leak:true,baseline:{idle:['+18 %','+8 %','0.99','40 у. е.'],load:['+3 %','+4 %','1.00','100 у. е.']}},
 {...scenarioRef('mixture','L2-018'),part:'feed',wrong:'intake',leak:false,baseline:{idle:['+4 %','+3 %','1.00','40 у. е.'],load:['+17 %','+9 %','1.02','100 у. е.']}}
];
const layout=JSON.parse(readFileSync(new URL('../../game/src/data/sleepScene.json',import.meta.url),'utf8'));
const points={trimSource:[...layout.trimPoints.trimSource,'Источник 12 В'],trimFeed:[...layout.trimPoints.trimFeed,'Вход нагрузки подачи'],trimGround:[...layout.trimPoints.trimGround,'Масса нагрузки подачи']};
const pids=['stft','ltft','upstream','request'],smoke=JSON.parse(readFileSync(new URL('../../game/src/data/smokeScene.json',import.meta.url),'utf8')),labels={port:'Порт трассера',cap:'Свободный порт',power:'Выключатель трассера',joint:'Впускной стык',vacuum:'Вакуумная ветвь',filter:'Корпус фильтра'};
for(const scenario of cases)test.describe(scenario.caseId,()=>{
 test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('native mixture: separate scanner, actual world probes and tracer, local repair',async({page},testInfo)=>{
  test.setTimeout(300000);
  const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);expect(normal).toEqual([null,null]);await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model',scenario.part==='intake'?'vehicle.model.nissan-sentra-b14-ga16de':'vehicle.model.skoda-octavia-a4-bfq');await expect(page.getByTestId('vehicle-passport')).toBeVisible();
  const w=worldMeter(page,points),{id,act}=w,click=name=>act(page.getByRole('button',{name,exact:true})),open=()=>openMixtureInspection(page,{touch:true}),close=()=>closeMixtureInspection(page,{touch:true});
  const service=()=>act(id('mixture-service-mode')),run=()=>act(id('hud-mixture')),engine=id('scanner-block-engine'),loop=id('trim-loop');
  const scanner=async()=>{await act(id('scheme-open-world'));await act(id('scheme-inspect-scannerCabin'));await expect(id('scanner-cabin')).toBeVisible();};
  const scannerClose=async()=>{await click('Вернуться к схеме');await click('Вернуться к машине');};
  const connect=async()=>{if(await id('scanner-dlc').getAttribute('aria-pressed')!=='true')await act(id('scanner-dlc'));if(await id('scanner-ignition').getAttribute('aria-pressed')!=='true')await act(id('scanner-ignition'));await act(engine);await expect(id('scanner-link-status')).toContainText('Связь с ЭБУ двигателя установлена');};
  const mode=async wanted=>{const target={warmup:'Прогрев',idle:'ХХ',load:'Нагрузка'}[wanted],button=id('hud-mixture-mode');for(let i=0;i<3&&!(await button.textContent()).includes(target);i++)await act(button);await expect(button).toContainText(target);};
  await expect(id('mixture-summary')).toBeVisible();await act(id('order-scheme-open'));const ref=page.getByRole('img',{name:'Низковольтная модель цепи подачи, точки мультиметра'});await expect(ref).toBeVisible();await expect(ref.locator('[role="button"], [tabindex]')).toHaveCount(0);await click('Вернуться к заказу');await closePanel(page);
  await aimAndUseTouch(page,-.98,1.36,-1.15,'Салон · диагностический разъём');await expect(id('scanner-cabin')).toBeVisible();await connect();await close();
  await run();await bagTool(page,'meter',{touch:true,restore:false});await w.mode('V');await mode('warmup');await scanner();await expect(loop).toContainText('OPEN LOOP');await scannerClose();
  // Walk to the actual low-voltage connector by the car, then use its actual markers.
  await walkToTouch(page,1.9,2.8);await expect(id('workshop-canvas')).toHaveAttribute('data-diagnostic-fixture','feed');
  const check=async repaired=>{
   for(const regime of ['idle','load']){
    await mode(regime);await scanner();await expect(loop).toContainText('CLOSED LOOP');
    const expected=repaired?(regime==='idle'?['+1 %','+1 %','1.00','40 у. е.']:['0 %','+2 %','1.00','100 у. е.']):scenario.baseline[regime];
    if(repaired)await act(id('trim-adapt'));
    for(const [i,pid] of pids.entries())await expect(id('trim-pid-'+pid)).toContainText(expected[i]);
    await scannerClose();
    const bad=!repaired&&!scenario.leak&&regime==='load';
    await w.sample('trimSource','trimGround','12.40');await w.sample('trimFeed','trimGround',bad?'9.80':'12.40');if(regime==='load')await w.sample('trimSource','trimFeed',bad?'2.60':'0.00');
    await open();await expect(id('trim-flow')).toContainText(regime==='idle'?'Запрос 40 / факт 40':bad?'Запрос 100 / факт 64':'Запрос 100 / факт 100');await expect(id('instrument-panel')).toHaveCount(0);await close();
   }
  };
  const tracer=async leak=>{
   const use=key=>aimAndUseTouch(page,...smoke[key],labels[key]);
   await use('port');await use('cap');await use('power');await use('joint');await expect(id('hud-smoke-observation')).toContainText(leak?'виден след трассера':'выход не наблюдается');
   await use('vacuum');await expect(id('hud-smoke-observation')).toContainText('выход не наблюдается');await use('filter');await expect(id('hud-smoke-observation')).toContainText('выход не наблюдается');await use('power');
  };
  const repair=async part=>{await act(id('mixture-part-'+part));await phase('Ремонт');await act(id('mixture-install-new'));await phase('Контроль результата');};
  const restart=async()=>{await service();await close();await scanner();await connect();await scannerClose();await run();};
  await check(false);
  await open();await act(id('mixture-part-'+scenario.part));await expect(id('message')).toContainText('Останови двигатель');await service();await close();await tracer(scenario.leak);await open();await repair(scenario.wrong);await restart();
  await mode(scenario.leak?'idle':'load');await scanner();await expect(id('trim-pid-stft')).toContainText(scenario.leak?'+18 %':'+17 %');await scannerClose();
  await openPanel(page);await act(id('order-issue'));await phase('Контроль результата');await expect(id('message')).toContainText('Можно начать заявку заново');await closePanel(page);
  await open();await service();await repair(scenario.part);await close();await tracer(false);await open();await restart();await check(true);
  await testInfo.attach('mixture-world-repaired',{body:await page.screenshot(),contentType:'image/png'});
  await openPanel(page);await act(id('order-issue'));await phase('Заказ выдан');await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
  const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
  expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='mixtureService'&&e.detail?.anchor==='mixtureService')).toBeTruthy();
  expect(log.some(e=>e.name==='popup-open'&&e.detail?.popup==='mixtureService'&&e.detail?.anchor==='scannerCabin')).toBeTruthy();
  expect(log.some(e=>e.name==='probe'&&e.detail?.origin==='world'&&e.detail?.target==='trimFeed')).toBeTruthy();
  expect(log.filter(e=>e.name==='probe'&&e.detail?.origin==='popup')).toHaveLength(0);
 });
});
