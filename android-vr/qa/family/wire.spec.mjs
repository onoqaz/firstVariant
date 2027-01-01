import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,closePanel,bagTool} from './support.mjs';
import {openHarnessInspection,closeHarnessInspection,aimAndUseFast,aimAndUseTouch} from './spatial.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const sceneLayout=JSON.parse(readFileSync(new URL('../../game/src/data/harnessScene.json',import.meta.url),'utf8'));
const between=(a,b,t)=>sceneLayout.nodes[a].map((value,i)=>value+(sceneLayout.nodes[b][i]-value)*t);
const SCENARIOS=[
 {...scenarioRef('wire','L1-002'),opened:false,a:'X3',b:'X4',section:'s3'},
 {...scenarioRef('wire','L1-003'),opened:true,a:'X2',b:'X3',section:'s2'}
];
for(const scenario of SCENARIOS)test.describe(scenario.caseId,()=>{
 const touch=scenario.opened;
 if(touch)test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
 test('physical section replacement, real outcome, no evidence gate',async({page},testInfo)=>{
  const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
  expect(normal).toEqual([null,null]);
  await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model',scenario.opened?'vehicle.model.vw-passat-b3-rp':'vehicle.model.vaz-2101');
  await expect(page.getByTestId('vehicle-passport')).toBeVisible();
  await expect(page.getByTestId('harness-world-info')).toBeVisible();
  await expect(page.getByTestId('order-checklist')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Взять мультиметр',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Подтвердить повреждённую секцию',exact:true})).toHaveCount(0);
  const schemeAction=async locator=>{if(touch)await locator.tap();else await locator.click();};
  await schemeAction(page.getByTestId('order-scheme-open'));await expect(page.getByTestId('vehicle-system-reference')).toBeVisible();
  const sheet=page.getByTestId('schematic-point-batteryPlus');
  await expect(sheet).toBeVisible();await expect(sheet).not.toHaveAttribute('role','button');await expect(sheet).not.toHaveAttribute('tabindex','0');
  await expect(page.getByTestId('schematic-meter')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Взять прибор',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Записать показание со схемы',exact:true})).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Снять щупы со схемы',exact:true})).toHaveCount(0);
  await schemeAction(page.getByRole('button',{name:'Вернуться к заказу',exact:true}));
  await expect(page.getByTestId('harness-world-info')).toBeVisible();await closePanel(page);
  const canvas=page.getByTestId('workshop-canvas'),popup=page.getByRole('dialog',{name:'Жгут под капотом'}),stage=page.getByTestId('harness-stage'),feedback=page.getByTestId('message');
  const h=key=>page.getByTestId('harness-'+key);
  const use=async locator=>{if(touch)await locator.tap();else await locator.click();};
  const hc=key=>key.startsWith('tool-')?bagTool(page,'harness-'+key.slice(5),{touch}):use(h(key));
  const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
  const open=()=>openHarnessInspection(page,{touch}),close=()=>closeHarnessInspection(page,{touch});
  const world=async(a,b,label)=>{await close();await (touch?aimAndUseTouch:aimAndUseFast)(page,...between(a,b,.5),'Участок жгута · '+label);await expect(popup).toBeVisible();};
  const disconnect=async()=>{
   await hc('power');await hc('end-F1');await hc('transmitter');await expect(feedback).toContainText('оба конца');
   await hc('end-L1');
  };
  const splice=async()=>{
   await phase('Ремонт');await expect(canvas).toHaveAttribute('data-harness-gap','true');
   await hc('wire-B');await expect(feedback).toContainText('не соответствует');
   await hc('wire-A');await expect(canvas).toHaveAttribute('data-harness-insert','true');
   await hc('tool-stripper');await expect(popup.getByRole('button',{name:'Обработать левый стык',exact:true})).toHaveCount(0);await hc('joint-left');await hc('joint-right');await expect(stage).toContainText('термоусадку');
   await hc('tool-crimper');await hc('joint-left');await expect(stage).toContainText('термоусадку');
   await hc('tool-sleeve');await hc('joint-left');await hc('joint-right');
   await hc('tool-pliers');await hc('joint-left');await expect(feedback).toContainText('Пассатижи');
   await hc('tool-crimper');await hc('joint-left');await hc('joint-right');
   await hc('tool-heater');await hc('joint-left');await hc('joint-right');
   await expect(canvas).toHaveAttribute('data-harness-shrunk','left,right');
   await expect(stage).toContainText('разъёма');await expect(h('tool-inspect')).toHaveCount(0);
   await hc('power');await expect(feedback).toContainText('Жгут разъединён');
   await hc('end-F1');await hc('end-L1');await phase('Контроль результата');
   await hc('power');await hc('load');
  };
  await open();await expect(popup).toBeVisible();await expect(canvas).toHaveAttribute('data-harness-world','active');
  await disconnect();
  if(!scenario.opened){
   // An unmeasured wrong section is an actual legal physical attempt. It
   // doesn't trigger a hidden correct-answer check before cutting.
   await hc('tool-cutters');await expect(h('node-X1')).toHaveAttribute('role','img');await expect(h('segment-s0')).toHaveAttribute('role','button');await world('F1','X1','F1 — X1');await expect(feedback).toContainText('удалён');
   await frame('wrong-section-real-gap');
   await splice();await expect(page.getByTestId('right-headlamp-status')).toHaveClass('dim');
   await hc('back-order');await page.getByTestId('order-issue').click();await phase('Контроль результата');await expect(feedback).toContainText('тусклее');
   expect(await page.evaluate(()=>window.contactDebug.status())).toMatchObject({uid:order.uid,phase:'retest',xp:0,cash:0});
   await closePanel(page);await open();await hc('load');await disconnect();
   // The wrong repair remains installed; testing again needs the actual held tester.
   await hc('tool-tester');await hc('node-F1');await hc('node-X1');await expect(h('meter-display')).toContainText('0.00 Ω');
   await hc('node-'+scenario.a);await hc('node-'+scenario.b);await expect(h('meter-display')).toContainText('Ω');await expect(h('meter-display')).not.toContainText('0.00 Ω');
   await hc('tool-tester');await expect(h('node-'+scenario.a)).toHaveAttribute('role','img');
  }else{
   // Optional trace and two-point measurement stay useful on actual touch
   // input, with no required record on another branch.
   await hc('transmitter');await expect(h('node-N1')).toHaveAttribute('role','img');await hc('tool-receiver');await expect(h('node-N1')).toHaveAttribute('role','button');await expect(h('segment-'+scenario.section)).toHaveAttribute('role','img');await hc('node-N1');await hc('node-'+scenario.a);await hc('node-'+scenario.b);
   await expect(h('tone-N1')).toContainText('Слабая наводка');await expect(h('tone-'+scenario.b)).toContainText('Тона нет');
   await hc('transmitter');await hc('tool-tester');
   await hc('node-'+scenario.a);await expect(h('node-'+scenario.a)).toHaveAttribute('data-probe-role','first');await expect(h('node-'+scenario.b)).toHaveAttribute('data-probe-role','partner');await hc('node-N1');await expect(h('first-probe')).toHaveText(scenario.a);await expect(h('node-'+scenario.a)).toHaveAttribute('aria-pressed','true');
   await hc('node-'+scenario.b);await expect(h('reading-'+scenario.section)).toContainText('OL');await expect(h('meter-display')).toContainText('OL');await expect(h('first-probe')).toHaveText('не выбран');await expect(h('node-'+scenario.a)).toHaveAttribute('aria-pressed','false');
   await frame('optional-touch-trace');
  }
  await hc('tool-cutters');
  const segment=h('segment-'+scenario.section);await expect(segment).toHaveAttribute('role','button');await expect(segment).toHaveAttribute('tabindex','0');
  await expect(h('select-'+scenario.section)).toHaveCount(0);await expect(popup.getByText('Альтернативное управление точками и секциями')).toHaveCount(0);
  if(touch){
   // Tap the actual visible wire, not its label or a detached selection button.
   await segment.scrollIntoViewIfNeeded();const target=segment.locator('path[data-wire-hit]');
   const p=await target.evaluate(el=>{const point=el.getPointAtLength(el.getTotalLength()/2),screen=point.matrixTransform(el.getScreenCTM());return {x:screen.x,y:screen.y};});
   await page.touchscreen.tap(p.x,p.y);
  }else{await segment.focus();await expect(segment).toBeFocused();await segment.press('Enter');}
  await expect(feedback).toContainText('удалён');await splice();
  await expect(page.getByTestId('right-headlamp-status')).toHaveClass('on');
  await hc('back-order');await schemeAction(page.getByTestId('order-issue'));await phase('Заказ выдан');
  await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});
