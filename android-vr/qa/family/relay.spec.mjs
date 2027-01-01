import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,closePanel,openPanel,bagTool} from './support.mjs';
import {aimAndUseFast,aimAndUseTouch} from './spatial.mjs';
import {scenarioRef} from './projectRegistry.mjs';
const read=path=>JSON.parse(readFileSync(new URL('../../game/src/data/'+path,import.meta.url),'utf8'));
const service=read('relayService.json');
const SCENARIOS=[
 {...scenarioRef('relay','L1-018A'),target:'K1',coil:'12.40',touch:false},
 {...scenarioRef('relay','L1-018B'),target:'S1',coil:'0.00',touch:true}
];
for(const scenario of SCENARIOS)test.describe(scenario.caseId,()=>{
 if(scenario.touch)test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
 test('K1/30–87 and 86–85, physical component work, functional result',async({page},testInfo)=>{
 test.setTimeout(300000);page.setDefaultTimeout(15000);
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model',scenario.target==='K1'?'vehicle.model.vaz-21073':'vehicle.model.vaz-21074-21');await expect(page.getByTestId('vehicle-passport')).toBeVisible();
 const use=async l=>{if(scenario.touch)await l.tap();else await l.click();};
 const aim=(position,label)=>(scenario.touch?aimAndUseTouch:aimAndUseFast)(page,...position,label);
 const button=name=>page.getByRole('button',{name,exact:true}),r=id=>page.getByTestId('relay-'+id);
 const frame=async(name,locator=page)=>{const path=testInfo.outputPath(name+'.png');await locator.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 const light=async on=>{const canvas=page.getByTestId('workshop-canvas');for(const side of ['left','right']){await expect(page.getByTestId(side+'-headlamp-status')).toHaveAttribute('class',on?'on':'');await expect(canvas).toHaveAttribute('data-'+side+'-headlamp',on?'on':'off');}};
 await expect(page.getByTestId('relay-world-info')).toBeVisible();await expect(page.getByTestId('phase')).toContainText('Заказ в работе');await expect(page.locator('.phase .steps')).toHaveCount(0);const issue=page.getByTestId('order-issue');await expect(issue).toBeVisible();await use(issue);await phase('Диагностика');await expect(page.getByTestId('message')).toContainText('включи фары');await expect(page.getByTestId('relay-location-guide')).toContainText('Разъём команды S1');
 const socket=page.getByTestId('relay-socket-reference');await expect(socket).toHaveCount(0);
 await expect(r('power')).toBeVisible();await expect(r('load')).toBeVisible();await expect(page.getByTestId('hud-load-switch')).toHaveCount(0);
 await page.getByTestId('relay-world-info').scrollIntoViewIfNeeded();await frame('relay-order-power-only');
 await expect(page.getByTestId('order-checklist')).toHaveCount(0);
 await expect(button('Взять мультиметр')).toHaveCount(0);
 await expect(button('Не замыкается контакт K1')).toHaveCount(0);
 await use(page.getByTestId('order-scheme-open'));await expect(page.getByTestId('vehicle-system-reference')).toContainText('учебный эквивалент');
 await expect(page.getByRole('dialog',{name:'Схема текущего заказа'})).toBeVisible();await expect(socket).toBeVisible();
 await expect(page.getByTestId('order-component-references').locator('[data-component-reference="relay-k1"]')).toHaveCount(1);
 for(const probe of Object.keys(service.probes)){await expect(socket.locator('[data-terminal="'+probe+'"]')).toContainText(service.probes[probe].label);}
 await expect(socket.locator('[role="button"], [tabindex]')).toHaveCount(0);
 const locator=page.getByTestId('relay-location-reference');await expect(locator).toBeVisible();for(const id of ['K1','S1'])await expect(locator.locator('[data-world-target="'+id+'"]')).toHaveCount(1);await expect(locator.locator('[role="button"]')).toHaveCount(0);
 await expect(r('power')).toHaveCount(0);await expect(r('load')).toHaveCount(0);
 await socket.scrollIntoViewIfNeeded();const socketGeometry=await socket.evaluate(el=>({width:el.getBoundingClientRect().width,right:el.getBoundingClientRect().right,viewport:innerWidth}));expect(socketGeometry.width).toBeGreaterThan(250);expect(socketGeometry.right).toBeLessThanOrEqual(socketGeometry.viewport+1);
 await frame('relay-socket-in-order-schematic');
 for(const point of Object.keys(service.probes)){const n=page.getByTestId('schematic-point-'+point);await expect(n).toBeVisible();await expect(n).not.toHaveAttribute('role','button');}
 await expect(page.getByTestId('relay-command-source')).toContainText('Выключатель S1');
 const diagram=page.locator('.wiring-diagram');
 for(const code of ['K1/30','K1/87','K1/86','K1/85'])await expect(diagram).toContainText(code);
 await expect(diagram.locator('[data-electrical-branch="command"]')).toBeVisible();
 await expect(diagram.locator('[data-mechanical-link="K1"]')).toBeVisible();
 await expect(page.getByTestId('schematic-meter')).toHaveCount(0);
 await expect(button('Взять прибор')).toHaveCount(0);
 await expect(button('Записать показание со схемы')).toHaveCount(0);
 await expect(page.locator('.console')).not.toContainText(/катушк/i);
 if(!scenario.touch){
  await frame('relay-power-and-command',diagram);
  await use(button('Справочник клемм · КПК'));await page.getByTestId('terminal-query').fill('15');await expect(page.getByTestId('terminal-15')).toContainText('зажигания');
  await page.getByTestId('terminal-query').fill('87а');await expect(page.getByTestId('terminal-87a')).toContainText('замкнутый');
  await page.getByTestId('terminal-query').fill('');await use(button('Реле'));await expect(page.locator('.terminal-row')).toHaveCount(5);
  await page.locator('.terminal-quick summary').click();await use(button('5 выводов · переключение'));await expect(page.getByTestId('relay-reference-state')).toContainText('30–87a замкнуты');await use(page.getByTestId('relay-reference-toggle'));await expect(page.getByTestId('relay-reference-state')).toContainText('30–87 замкнуты');await use(button('Назад в КПК'));await use(button('Заказ'));
 }else await use(button('Вернуться к заказу'));
 await expect(socket).toHaveCount(0);await expect(r('power')).toBeVisible();
 await closePanel(page);
 // Temporary two-contact connection uses the protected world tool, not a
 // diagnosis, and is removed before the existing physical repair.
 const j=id=>page.getByTestId('jumper-'+id),canvas=page.getByTestId('workshop-canvas');
 const reticleFree=async()=>expect.poll(()=>canvas.evaluate(el=>{const b=el.getBoundingClientRect();return document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)===el;})).toBe(true);
 await bagTool(page,'jumper',{touch:scenario.touch,restore:false});await expect(page.getByTestId('hud-jumper')).toHaveAttribute('data-state','empty');
 await expect(j('power')).toBeHidden();await use(page.getByTestId('hud-settings-jumper'));await expect(j('power')).toBeVisible();
 await use(j('power'));await expect(j('output')).toHaveText('Без питания');await light(false);await reticleFree();
 if(!scenario.touch){
  // An existing equipotential section can be bridged but cannot restore the light.
  await aim(service.probes.relayOut.position,service.probes.relayOut.label);
  await aim(service.jumper.extraPoint.position,service.jumper.extraPoint.label);
  await expect(canvas).toHaveAttribute('data-jumper','connected');
  await use(j('power'));await light(false);
  await use(j('power'));await use(j('clear'));
  // An unmodelled pair is refused and never becomes a connection.
  await aim(service.probes.relayIn.position,service.probes.relayIn.label);
  await aim(service.probes.relayReturn.position,service.probes.relayReturn.label);
  await expect(j('message')).toContainText('соединение не разрешено');
  await expect(canvas).toHaveAttribute('data-jumper','first');await use(j('clear'));
 }
 await aim(service.probes[scenario.touch?'relayOut':'relayIn'].position,service.probes[scenario.touch?'relayOut':'relayIn'].label);
 await aim(service.probes[scenario.touch?'relayIn':'relayOut'].position,service.probes[scenario.touch?'relayIn':'relayOut'].label);
 await expect(canvas).toHaveAttribute('data-jumper','connected');await light(false);
 await use(j('power'));await light(true);await expect(j('output')).toHaveText('Обе фары горят');
 await frame('jumper-live-both-headlights');await expect(j('clear')).toBeDisabled();
 if(scenario.touch){
  // Attached protected jumper remains a physical circuit link while the meter is in hand.
  await bagTool(page,'meter',{touch:true,restore:false});await expect(canvas).toHaveAttribute('data-jumper','connected');await expect(canvas).toHaveAttribute('data-handheld','true');
  await expect(page.getByTestId('hud-jumper')).toBeVisible();await expect(page.getByTestId('hud-meter')).toBeVisible();await light(true);
  const rail=page.getByTestId('hud-rail-toggle'),meterSettings=page.getByTestId('hud-settings-meter'),mode=page.getByTestId('hud-meter-mode'),hud=page.getByTestId('hud-meter');
  await use(rail);await expect(hud).toBeHidden();await expect(canvas).toHaveAttribute('data-jumper','connected');await light(true);await use(rail);await expect(hud).toBeVisible();
  await expect(mode).toBeHidden();await use(meterSettings);await expect(mode).toHaveValue('V');
  if(!await page.getByTestId('touch-clear').isVisible())await use(page.getByRole('button',{name:'Мобильное управление'}));
  const geometry=async()=>{
   await reticleFree();
   const opts=page.getByTestId('hud-options'),useRow=page.getByTestId('touch-use'),record=page.getByTestId('touch-record'),clear=page.getByTestId('touch-clear');
   await expect(opts).toBeVisible();await expect(useRow).toBeVisible();await expect(record).toBeVisible();await expect(clear).toBeVisible();
   await expect.poll(async()=>{const a=await opts.boundingBox(),b=await useRow.boundingBox();return a&&b?a.y+a.height<=b.y+1:false;}).toBe(true);
   for(const name of ['hud-meter','hud-jumper']){const card=page.getByTestId(name);await expect(card).toBeVisible();const box=await card.boundingBox(),e=await useRow.boundingBox();expect(box.y+box.height).toBeLessThanOrEqual(e.y+1);}
   for(const control of [useRow,record,clear])expect(await control.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit===el||el.contains(hit);})).toBe(true);
  };
  const jumperSettings=page.getByTestId('hud-settings-jumper');
  await geometry();await use(jumperSettings);await expect(mode).toBeHidden();await expect(meterSettings).toHaveAttribute('aria-expanded','false');await expect(jumperSettings).toHaveAttribute('aria-expanded','true');
  await geometry();await j('clear').scrollIntoViewIfNeeded();await expect.poll(async()=>{const a=await j('clear').boundingBox(),b=await page.getByTestId('touch-use').boundingBox();return a&&b?a.y+a.height<=b.y+1:false;}).toBe(true);
  await frame('instrument-toolbar-390x844');
  await page.setViewportSize({width:390,height:700});await geometry();await j('clear').scrollIntoViewIfNeeded();await expect.poll(async()=>{const a=await j('clear').boundingBox(),b=await page.getByTestId('touch-use').boundingBox();return a&&b?a.y+a.height<=b.y+1:false;}).toBe(true);await frame('instrument-toolbar-390x700');
  await page.setViewportSize({width:390,height:844});await use(meterSettings);await expect(j('power')).toBeHidden();await expect(mode).toBeVisible();await geometry();
  const clearMeter=()=>use(page.getByTestId('touch-clear'));
  const measurePair=async(a,b,expected)=>{await aim(service.probes[a]?.position||service.jumper.extraPoint.position,service.probes[a]?.label||service.jumper.extraPoint.label);await aim(service.probes[b]?.position||service.jumper.extraPoint.position,service.probes[b]?.label||service.jumper.extraPoint.label);await expect(hud).toContainText(expected);};
  await measurePair('relayIn','relayOut','0.00');await clearMeter();await expect(canvas).toHaveAttribute('data-jumper','connected');
  await measurePair('lampPlus','relayReturn','12.40');await use(page.getByTestId('touch-record'));await clearMeter();await frame('simultaneous-jumper-voltage');
  await mode.selectOption('ohm');await expect(mode).toHaveValue('V');await expect(j('message')).toContainText('отключённом');
  // Explicit protected power transition, no resistance reading on energized path.
  if(!await j('power').isVisible())await use(page.getByTestId('hud-settings-jumper'));
  await use(j('power'));await light(false);await use(meterSettings);await expect(j('power')).toBeHidden();await mode.selectOption('ohm');await expect(mode).toHaveValue('ohm');
  await measurePair('relayIn','relayOut','0.00');await expect(hud).toContainText('Ω');await use(page.getByTestId('touch-record'));
  await expect(canvas).toHaveAttribute('data-jumper','connected');await frame('simultaneous-isolated-continuity');
  await bagTool(page,'jumper',{touch:true,held:false,restore:false});await expect(canvas).toHaveAttribute('data-jumper','stowed');await expect(canvas).toHaveAttribute('data-handheld','true');
  await expect(hud).toContainText('OL');await clearMeter();await mode.selectOption('V');
  await aim(service.targets[scenario.target].position,service.targets[scenario.target].label);
  const panel=page.getByRole('dialog',{name:service.targets[scenario.target].dialog});await expect(panel).toBeVisible();
  await expect(r('power')).toHaveCount(0);await expect(r('load')).toHaveCount(0);await expect(socket).toHaveCount(0);
  await use(r('back-order'));await expect(r('power')).toBeVisible();await use(r('power'));await closePanel(page);await light(false);
 }else{
  await use(j('power'));await light(false);await canvas.focus();await page.keyboard.press('q');
  await expect(canvas).toHaveAttribute('data-jumper','empty');await use(j('power'));await light(false);await bagTool(page,'jumper',{held:false,restore:false});await expect(canvas).toHaveAttribute('data-jumper','stowed');
  await bagTool(page,'meter',{restore:false});await expect(page.getByTestId('hud-meter')).toBeVisible();
 }
 await phase('Диагностика');
 const loadSwitch=page.getByTestId('hud-load-switch');await expect(loadSwitch).toHaveAttribute('aria-pressed','false');await use(loadSwitch);await expect(loadSwitch).toHaveAttribute('aria-pressed','true');await light(false);
 const pair=async(p,q,value)=>{
  await aim(service.probes[p].position,service.probes[p].label);await aim(service.probes[q].position,service.probes[q].label);
  await expect(page.getByTestId('hud-meter')).toContainText(value);
 };
 await pair('relayIn','relayOut','12.40');await frame('relay-world-30-87');
 if(scenario.touch){if(!await page.getByTestId('touch-clear').isVisible())await use(page.getByRole('button',{name:'Мобильное управление'}));await use(page.getByTestId('touch-clear'));}else await page.keyboard.press('q');
 await pair('relayCoil','relayReturn',scenario.coil);await frame('relay-world-86-85');
 await expect.poll(async()=>{const tags=(await page.getByTestId('workshop-canvas').getAttribute('data-terminal-markings')||'').split(',');return ['K1/30','K1/87','K1/86','K1/85','30','31'].every(t=>tags.includes(t));}).toBeTruthy();
 const open=async target=>{const spec=service.targets[target];await expect(canvas).toHaveAttribute('data-relay-service-labels','K1,S1');await aim(spec.position.map((v,i)=>v+spec.labelOffset[i]),spec.label);await expect(page.getByRole('dialog',{name:service.targets[target].dialog})).toBeVisible();for(const action of ['power','load','clear','finish','retry'])await expect(r(action)).toHaveCount(0);await expect(socket).toHaveCount(0);};
 const orderControls=async()=>{await use(r('back-order'));await expect(r('power')).toBeVisible();await expect(socket).toHaveCount(0);};
 const repair=async target=>{
   const lightsOn=await loadSwitch.getAttribute('aria-pressed')==='true';await open(target);const blockers=r('live-blockers');if(lightsOn)await expect(blockers).toContainText('Фары включены');await expect(blockers).toContainText('Питание цепи подключено');await expect(r('detach')).toHaveCount(0);await frame('local-relay-without-global-controls');
   await orderControls();await expect(r('resume-part')).toBeDisabled();
   if(await r('clear').count())await use(r('clear'));
   if(await r('load').innerText()==='Выключить фары')await use(r('load'));
   if(await r('power').getAttribute('aria-pressed')==='true')await use(r('power'));
   await expect(page.getByTestId('relay-power-status')).toContainText('Питание отключено');
   await expect(r('resume-part')).toBeEnabled();await use(r('resume-part'));await expect(page.getByRole('dialog',{name:service.targets[target].dialog})).toBeVisible();await expect(r('live-blockers')).toHaveCount(0);await expect(r('physical-action')).toContainText(service.targets[target].detach);await expect(r('service-step')).toHaveAttribute('data-step','1');await expect(r('detach')).toContainText(service.targets[target].detach);await frame('relay-visible-detach-action');await use(r('detach'));await phase('Ремонт');await expect(r('service-step')).toHaveAttribute('data-step','2');await expect(r('component-test')).toBeVisible();await expect(r('inspect')).toHaveCount(0);
   await orderControls();await use(r('power'));await expect(page.getByTestId('message')).toContainText('разъединён');
   await expect(page.getByTestId('relay-power-status')).toContainText('Питание отключено');
   await expect(r('resume-part')).toBeEnabled();await use(r('resume-part'));await expect(page.getByRole('dialog',{name:service.targets[target].dialog})).toBeVisible();
   const read=r('component-reading'),pin=point=>use(r('pin-'+point)),clear=()=>use(r('component-clear'));
   await use(r('component-ohm'));await expect(r('component-ohm')).toHaveAttribute('aria-pressed','true');
   if(target==='K1'){
    await pin('relayPart85');await pin('relayPart86');await expect(read).toContainText('80.00');await expect(r('component-bench')).toBeDisabled();await use(r('component-record'));await clear();
    await pin('relayPart30');await pin('relayPart87');await expect(read).toContainText('OL');await use(r('component-bench'));await expect(read).toContainText(scenario.target==='K1'?'OL':'0.00');await expect(r('fit-compatible')).toBeDisabled();await frame('isolated-relay-contact-meter');await use(r('component-bench'));await clear();
   }else{
    await pin('relayS1Wire');await pin('relayS1Contact');await expect(read).toContainText('OL');await frame('s1-terminal-meter');await clear();
   }
   await use(r('fit-other'));await expect(page.getByTestId('message')).toContainText('несовместима');await expect(r('service-step')).toHaveAttribute('data-step','2');
   if(target==='K1'&&!scenario.touch){await use(r('reinstall'));await phase('Контроль результата');await use(r('detach'));await phase('Ремонт');}
   await use(r('fit-compatible'));await phase('Контроль результата');await expect(r('service-step')).toContainText('Узел собран');await expect(r('connect')).toHaveCount(0);await frame('relay-single-install-action');
   await orderControls();await expect(issue).toBeVisible();await use(issue);await phase('Контроль результата');await expect(page.getByTestId('message')).toContainText('включи фары');
   await use(r('power'));await use(r('load'));
 };
 if(scenario.touch){await repair('K1');await light(false);await use(issue);await phase('Контроль результата');await expect(page.getByTestId('message')).toContainText('фары');await expect(r('continue')).toHaveCount(0);await frame('relay-failed-delivery-no-phase-gate');await closePanel(page);}
 await repair(scenario.target);await light(true);await expect(issue).toBeVisible();
 await use(issue);await phase('Заказ выдан');await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 });
});
