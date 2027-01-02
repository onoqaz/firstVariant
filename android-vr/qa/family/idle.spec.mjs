import {test,expect} from '@playwright/test';
import {scenarioRef} from './projectRegistry.mjs';
import {controls,openDebug,debugDone,watchErrors,playerSlots,closePanel,openPanel,bagTool} from './support.mjs';
import {aimAndUseTouch,walkToTouch,aimAtTouch} from './spatial.mjs';
import {readFileSync} from 'node:fs';
const connectorScene=JSON.parse(readFileSync(new URL('../../game/src/data/dryConnectorScene.json',import.meta.url),'utf8'));
import {worldMeter} from './world-meter.mjs';
test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
const variants=[
 {code:'L2-IDLE-A',name:'Geely separate bypass, intact coils, wrong TPS then free physical repair',model:'vehicle.model.geely-ck-mr479qa',style:'geely-ck',body:'sedan',gear:'manual',passport:['MR479QA','69 кВт','128','5-ступенчатая МКПП','РХХ'],diagram:'РХХ: обходной канал воздуха и две обмотки',marker:'Регулятор холостого хода',points:Object.fromEntries(Object.entries(connectorScene.idlePoints).map(([k,v])=>[k,[...v,'РХХ · '+k.slice(4)]])),first:['throttle','running','МОТОР РАБОТАЕТ'],second:['idle','stall','МОТОР ЗАГЛОХ'],after:['idle','running','МОТОР РАБОТАЕТ'],samples:[['idleA1','idleA2','53.00 Ω'],['idleB1','idleB2','53.00 Ω'],['idleA1','idleB1','OL']],safe:'Останови двигатель',issue:'не держит холостой ход',logPoint:'idleA1'},
 {code:'L2-CVT-A',name:'Qashqai RE0F10A four winding common-node circuit and archive ratio response',model:'vehicle.model.nissan-qashqai-j10-mr20de',style:'nissan-qashqai-j10',body:'suv',gear:'cvt',passport:['MR20DE','104 кВт','196','RE0F10A','передний привод'],diagram:'CVT RE0F10A: четыре обмотки и общая точка',marker:'Шаговый привод CVT · макет',points:Object.fromEntries(Object.entries(connectorScene.cvtPoints).map(([k,v])=>[k,[...v,'CVT · '+(k==='cvtCommon'?'N':k.slice(-1))]])),first:['ratioA','ratio-ok','Цель 2.00 · факт 2.00'],second:['ratioB','ratio-mismatch','Цель 0.80 · факт 2.00'],after:['ratioB','ratio-ok','Цель 0.80 · факт 0.80'],samples:[['cvtCoilA','cvtCommon','8.00 Ω'],['cvtCoilB','cvtCommon','OL'],['cvtCoilC','cvtCoilD','16.00 Ω'],['cvtCoilA','cvtCoilB','OL']],afterSample:['cvtCoilB','cvtCommon','8.00 Ω'],safe:'Останови архив',issue:'Отношение не меняется по запросу',logPoint:'cvtCoilB'}
];
for(const p of variants)test(p.code+': '+p.name,async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,scenarioRef('idle',p.code)),normal=await playerSlots(page);
 const w=worldMeter(page,p.gear==='cvt'?p.points:{...p.points,idleSupply:[...connectorScene.idlePowerPoints.idleSupply,'Драйвер РХХ · +12 В'],idleGround:[...connectorScene.idlePowerPoints.idleGround,'Драйвер РХХ · масса']}),{id,act}=w,canvas=id('workshop-canvas'),message=id('message');
 const click=name=>act(page.getByRole('button',{name,exact:true}));
 const open=async()=>{await aimAndUseTouch(page,...connectorScene.service,p.marker);await expect(id('idleService-caption')).toBeVisible();};
 const close=()=>click('Вернуться к машине'),service=()=>act(id('idle-service-mode')),run=mode=>act(id('hud-idle-'+mode));
 const state=async([mode,ph,t])=>{await run(mode);await expect(canvas).toHaveAttribute('data-idle-phase',ph);await expect(id('idle-world-status')).toContainText(t);};
 const repair=async part=>{await act(id('idle-part-'+part));await phase('Ремонт');await act(id('idle-install-new'));await phase('Контроль результата');};
 expect(normal).toEqual([null,null]);await expect(canvas).toHaveAttribute('data-car-model',p.model);await expect(canvas).toHaveAttribute('data-car-visual-style',p.style);await expect(canvas).toHaveAttribute('data-car-body-profile',p.body);await expect(canvas).toHaveAttribute('data-transmission-kind',p.gear);
 const passport=id('vehicle-passport');await act(passport.locator('summary'));for(const label of p.passport)await expect(passport).toContainText(label);await act(passport.locator('summary'));
 await act(id('order-scheme-open'));const diagram=page.getByRole('img',{name:p.diagram});await expect(diagram).toBeVisible();await expect(diagram.locator('[role="button"]')).toHaveCount(0);await act(id('scheme-inspect'));await expect(id('idle-service')).toBeVisible();await expect(id('instrument-panel')).toHaveCount(0);await click('Вернуться к схеме');await expect(id('scheme-inspect')).toBeFocused();await click('Вернуться к заказу');await closePanel(page);
 await testInfo.attach(p.style+'-vehicle',{body:await page.screenshot(),contentType:'image/png'});
 await bagTool(page,'meter',{touch:true,restore:false});await state(p.first);await state(p.second);
 const isIdle=p.gear!=='cvt';
 const clickConnector=async detached=>{
  const position=connectorScene.connector.map((v,i)=>v+(detached?connectorScene.detachedOffset[i]:0));
  await aimAndUseTouch(page,...position,'Разъём РХХ · '+(detached?'отсоединён':'соединён'));
 };
 const feedback=page.locator('.world-dialog[role="status"]');
 const dismissFeedback=()=>feedback.getByRole('button',{name:'Закрыть реплику'}).tap();
 if(isIdle){
  await state(p.first);await w.mode('V');await w.clear();await w.point('idleSupply');await expect(id('hud-idle-meter-guide')).toContainText('выбери чёрный');await w.point('idleGround');await w.read('12.00 В');await testInfo.attach('geely-powered-driver',{body:await page.screenshot(),contentType:'image/png'});await w.clear();
  await run('off');await expect(canvas).toHaveAttribute('data-idle-connector','connected');
  await clickConnector(false);await expect(feedback).toContainText('отключи питание');await expect(canvas).toHaveAttribute('data-idle-connector','connected');
  await dismissFeedback();await state(p.second);
 }
 await open();if(p.gear==='cvt')await expect(id('cvt-popup-observation')).toContainText('факт 2.00');await testInfo.attach(p.style+'-before',{body:await page.screenshot(),contentType:'image/png'});await act(id('idle-part-actuator'));await expect(message).toContainText(p.safe);await service();await expect(id('idle-service-state')).toContainText('Разъём отделён');await close();
 if(isIdle){await expect(canvas).toHaveAttribute('data-idle-connector','detached');
  await clickConnector(true);await expect(canvas).toHaveAttribute('data-idle-connector','connected');await expect(feedback).toContainText('соединён');await dismissFeedback();
  await clickConnector(false);await expect(canvas).toHaveAttribute('data-idle-connector','detached');await expect(feedback).toContainText('отделён');await dismissFeedback();
 }
 await w.mode('ohm');await expect(canvas).toHaveAttribute('data-idle-pins',isIdle?'4':'5');await walkToTouch(page,0,2.8);await aimAtTouch(page,-.375,1.49,1.02);await testInfo.attach(p.style+'-exposed-pins',{body:await page.screenshot(),contentType:'image/png'});for(const sample of p.samples)await w.sample(...sample);if(isIdle){await w.point('idleA1');await expect(id('hud-idle-meter-guide')).toContainText('A1');await w.point('idleA2');await w.read('53.00 Ω');await testInfo.attach('geely-winding-reading',{body:await page.screenshot(),contentType:'image/png'});await w.clear();}
 await open();await repair('tps');await service();await close();await state(p.second);
 await openPanel(page);await act(id('order-issue'));await expect(message).toContainText(p.issue);await closePanel(page);
 await open();await service();await repair('actuator');if(p.afterSample){await close();await w.sample(...p.afterSample);await open();}await service();await close();await state(p.first);await state(p.after);
 await testInfo.attach(p.style+'-restored',{body:await page.screenshot(),contentType:'image/png'});
 await openPanel(page);await act(id('order-issue'));await phase('Заказ выдан');await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
 expect(log.some(e=>e.name==='probe'&&e.detail?.origin==='world'&&e.detail?.target===p.logPoint)).toBeTruthy();expect(log.some(e=>e.name==='idleWork'&&e.detail?.origin==='popup')).toBeTruthy();
});
