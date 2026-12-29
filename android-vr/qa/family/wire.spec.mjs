import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,closePanel} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const sceneLayout=JSON.parse(readFileSync(new URL('../../game/src/data/harnessScene.json',import.meta.url),'utf8'));
const positionBetween=(a,b,t)=>sceneLayout.nodes[a].map((value,i)=>value+(sceneLayout.nodes[b][i]-value)*t);
const SCENARIOS=[
 {...scenarioRef('wire','L1-002'),opened:false,answer:'Питающий контакт',repair:'Восстановить согласованный контакт',a:'X3',b:'X4',section:'s3'},
 {...scenarioRef('wire','L1-003'),opened:true,answer:'Обрыв после F1',repair:'Восстановить провод',a:'X2',b:'X3',section:'s2'}
];
for(const scenario of SCENARIOS)test(scenario.caseId+': isolated cable tracing, independent segment evidence and physical splice/retest',async({page},testInfo)=>{
 const errors=watchErrors(page),{click,phase,measure}=controls(page);
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 await click('Включить фары');await click('Взять мультиметр');
 await measure('lampPlus','lampMinus',scenario.opened?'0.00':'9.20');
 if(scenario.opened){
  await measure('batteryPlus','lampPlus','12.40');await click('Питающий контакт');await phase('Диагностика');
  await measure('fuseOut','lampPlus','12.40');await click('Разрыв в F1');await phase('Диагностика');
 }else{
  await click(scenario.answer);await phase('Диагностика');await measure('batteryPlus','lampPlus','3.20');
 }
 await click(scenario.answer);await phase('Согласованный ремонт');
 await click('Выключить фары');await click('Снять щупы');
 await click(scenario.repair);await phase('Согласованный ремонт');
 await expect(page.getByTestId('message')).toContainText('Отключи питание цепи');
 await click('Отключить питание цепи');
 const stage=page.getByTestId('harness-stage'),hclick=id=>page.getByTestId('harness-'+id).click();
 const {a,b,section}=scenario;
 await click(scenario.repair);await phase('Согласованный ремонт');
 await expect(page.getByTestId('message')).toContainText('Закончи поиск секции');
 const world=async([x,y,z],label)=>{
  const started=Date.now(),canvas=page.getByTestId('workshop-canvas');
  await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
  await expect(canvas).toHaveAttribute('data-ready','true');
  await expect(canvas).toHaveAttribute('data-yaw',/^-?\d/);
  const pose=await canvas.evaluate(el=>({position:el.dataset.position.split(',').map(Number),yaw:Number(el.dataset.yaw),pitch:Number(el.dataset.pitch)}));
  const [px,py,pz]=pose.position,desired=Math.atan2(-(x-px),-(z-pz));
  const delta=Math.atan2(Math.sin(desired-pose.yaw),Math.cos(desired-pose.yaw));
  const pitchDelta=Math.atan2(y-py,Math.hypot(x-px,z-pz))-pose.pitch;
  const bounds=await canvas.boundingBox();
  if(!bounds)throw Error('World canvas is not visible');
  const cx=bounds.x+bounds.width/2,cy=bounds.y+bounds.height/2,moveX=-delta/.0032,moveY=-pitchDelta/.0032;
  // The game's drag reducer consumes the actual pointer delta; intermediate
  // samples do not change input semantics. On software-WebGL each scripted
  // 10-step drag forced many redundant render/input frames. Split only when
  // the moved pointer would leave the visible canvas.
  if(Math.abs(moveX)+Math.abs(moveY)>=3){
   const parts=Math.max(1,Math.ceil(Math.max(Math.abs(moveX)/Math.max(1,bounds.width/2-18),Math.abs(moveY)/Math.max(1,bounds.height/2-18))));
   for(let n=0;n<parts;n++){
    await page.mouse.move(cx,cy);await page.mouse.down();
    await page.mouse.move(cx+moveX/parts,cy+moveY/parts);await page.mouse.up();
   }
   // Wait for the renderer's *observed* pose, not an arbitrary sleep. The
   // next target therefore never computes its delta from a stale sample.
   await page.waitForFunction(({yaw,pitch})=>{
    const el=document.querySelector('[data-testid="workshop-canvas"]');
    const actualYaw=Number(el?.dataset.yaw),actualPitch=Number(el?.dataset.pitch);
    const angle=Math.atan2(Math.sin(actualYaw-yaw),Math.cos(actualYaw-yaw));
    return Number.isFinite(angle)&&Number.isFinite(actualPitch)&&Math.abs(angle)<.016&&Math.abs(actualPitch-pitch)<.016;
   },{yaw:pose.yaw+delta,pitch:pose.pitch+pitchDelta},{timeout:12000});
  }
  // Keep the actual raycast/crosshair label check, real center click and
  // closed-drawer assertion from the original scenario.
  await expect(page.locator('.scene-help')).toContainText(label);
  await page.mouse.click(cx,cy);
  await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
  console.log('world tracer input '+label+': '+(Date.now()-started)+' ms');
 };
 const hud=page.getByTestId('hud-harness-message'),worldNode=node=>world(sceneLayout.nodes[node],'Точка жгута '+node);
 if(scenario.opened){
  // This case performs the same trace using real 3D target selection with the
  // drawer closed. The other case retains all accessible panel actions.
  await closePanel(page);await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-harness-world','active');
  await world(sceneLayout.ends.F1,'Разъём жгута F1');
  await expect(hud).toContainText('F1 отсоединён');
  await world(sceneLayout.transmitter,'Передатчик жгута');await expect(hud).toContainText('оба конца');
  await world(sceneLayout.ends.L1,'Разъём жгута L1');
  await world(sceneLayout.transmitter,'Передатчик жгута');
  await worldNode('N1');await expect(hud).toContainText('Слабая наводка');
  await worldNode(a);await expect(hud).toContainText('Устойчивый тон');
  await worldNode(b);await expect(hud).toContainText('Тона нет');
  await expect(page.getByTestId('hud-harness-records')).toContainText('Точки 3');
  await testInfo.attach('world-tracer-receiver',{body:await page.screenshot(),contentType:'image/png'});
  await openPanel(page);
 }else{
  await hclick('end-F1');await hclick('transmitter');await expect(page.getByTestId('message')).toContainText('оба конца');
  await hclick('end-L1');await hclick('transmitter');
  await hclick('node-N1');await hclick('node-'+a);await hclick('node-'+b);
 }
 await expect(page.getByTestId('harness-tone-N1')).toContainText('Слабая наводка');
 await expect(page.getByTestId('harness-tone-'+a)).toContainText('Устойчивый тон');
 await expect(page.getByTestId('harness-tone-'+b)).toContainText(scenario.opened?'Тона нет':'Устойчивый тон');
 await hclick('segment-'+section);await click('Подтвердить повреждённую секцию');await expect(stage).toContainText('Найди');
 if(scenario.opened){
  await closePanel(page);
  await world(sceneLayout.transmitter,'Передатчик жгута');
  await world(sceneLayout.tools.tester,'Прибор проверки секции');
  await worldNode(a);await expect(hud).toContainText('Первый вывод');
  await worldNode(b);await expect(hud).toContainText('OL');
  await expect(page.getByTestId('hud-harness-records')).toContainText('секции 1');
  await openPanel(page);
 }else{await hclick('transmitter');await hclick('tool-tester');await hclick('node-'+a);await hclick('node-'+b);}
 await expect(page.getByTestId('harness-reading-'+section)).toContainText(scenario.opened?'OL':'Повышенное сопротивление');
 await hclick('segment-s0');await click('Подтвердить повреждённую секцию');await expect(stage).toContainText('Найди');
 await hclick('segment-'+section);await click('Подтвердить повреждённую секцию');await expect(stage).toContainText('Удали');
 if(!scenario.opened){
  const canvas=page.getByTestId('workshop-canvas'),tool=page.getByTestId('hud-harness-tool'),wire=page.getByTestId('hud-harness-wire');
  await closePanel(page);await expect(tool).toBeVisible();await tool.selectOption('cutters');
  // The raycast selects a physical section, including the genuine wrong
  // one; only the reducer may authorize its removal.
  await world(positionBetween('F1','X1',.5),'Участок жгута · F1 — X1');
  await expect(hud).toContainText('Не режь');await expect(canvas).toHaveAttribute('data-harness-gap','false');
  await world(positionBetween(a,b,.5),'Участок жгута · '+a+' — '+b);
  await expect(hud).toContainText('участок удалён');
  await expect(canvas).toHaveAttribute('data-harness-gap','true');await expect(canvas).toHaveAttribute('data-harness-insert','false');
  await testInfo.attach('world-cut-gap',{body:await page.screenshot(),contentType:'image/png'});
  await wire.selectOption('B');await expect(hud).toContainText('не соответствует');await expect(canvas).toHaveAttribute('data-harness-insert','false');
  await wire.selectOption('A');await expect(hud).toContainText('соответствует паспорту');
  await expect(canvas).toHaveAttribute('data-harness-insert','true');await expect(canvas).toHaveAttribute('data-harness-gap','false');
  await openPanel(page);
 }else{
  await hclick('tool-cutters');await hclick('segment-s0');await expect(stage).toContainText('Удали');
  await hclick('segment-'+section);await hclick('wire-B');await expect(page.getByTestId('message')).toContainText('не соответствует');
  await hclick('wire-A');
 }
 await hclick('tool-stripper');await hclick('joint-left');
 await expect(page.getByTestId('harness-joint-left')).toContainText('✓');
 await hclick('joint-right');await expect(stage).toContainText('термоусадку');
 await hclick('tool-crimper');await hclick('joint-left');await expect(stage).toContainText('термоусадку');
 await hclick('tool-sleeve');await hclick('joint-left');await hclick('joint-right');
 await hclick('tool-pliers');await hclick('joint-left');await expect(page.getByTestId('message')).toContainText('Пассатижи');
 await hclick('tool-crimper');await hclick('joint-left');await hclick('joint-right');
 if(!scenario.opened){
  const canvas=page.getByTestId('workshop-canvas'),tool=page.getByTestId('hud-harness-tool');
  await closePanel(page);await tool.selectOption('heater');
  await expect(canvas).toHaveAttribute('data-harness-shrunk','');
  await world(positionBetween(a,b,.22),'Левый стык жгута');await expect(hud).toContainText('Один стык готов');
  await expect(canvas).toHaveAttribute('data-harness-shrunk','left');
  await world(positionBetween(a,b,.78),'Правый стык жгута');await expect(hud).toContainText('Обе манжеты закрывают');
  await expect(canvas).toHaveAttribute('data-harness-shrunk','left,right');
  await expect.poll(async()=>{
   const boxes=JSON.parse(await canvas.getAttribute('data-harness-joint-label-boxes')||'[]');
   if(boxes.length!==2||boxes[0].joint!=='left'||boxes[1].joint!=='right')return false;
   const [a,b]=boxes;
   return boxes.every(r=>r.left>=-1&&r.right<=1&&r.bottom>=-1&&r.top<=1)&&
    (a.right<=b.left||b.right<=a.left||a.top<=b.bottom||b.top<=a.bottom);
  }).toBe(true); // both actual billboard bounds stay visible and do not overlap
  await testInfo.attach('world-shrunk-joints',{body:await page.screenshot(),contentType:'image/png'});
  await openPanel(page);await expect(stage).toContainText('Проверь качество');
 }else{await hclick('tool-heater');await hclick('joint-left');await hclick('joint-right');}
 await hclick('tool-inspect');await hclick('joint-left');await hclick('joint-right');await expect(stage).toContainText('разъёма');
 await click('Подключить питание цепи');await expect(page.getByTestId('message')).toContainText('Жгут разъединён');
 await hclick('end-F1');await hclick('end-L1');await expect(stage).toContainText('подтвердить');
 await click(scenario.repair);await phase('Контроль результата');
 await click('Выдать автомобиль');await phase('Контроль результата');
 await click('Подключить питание цепи');await click('Включить фары');
 await measure('lampPlus','lampMinus','12.40');await click('Выдать автомобиль');
 await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
});
