import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {controls,openPanel,closePanel,playerSlots,watchErrors,bagTool} from '../family/support.mjs';
import {aimAtFast,aimAndUseFast,aimAndUseTouch,walkToFast,finishGroundContact,openHarnessInspection,closeHarnessInspection,selectNextOrder,acceptNormalOrderAtMaster} from '../family/spatial.mjs';

// A single normal campaign, with actual touch input in a narrow viewport at the lamp step.
test.use({hasTouch:true});
const frame=async(page,testInfo,name)=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
const data=rel=>JSON.parse(readFileSync(new URL('../../game/src/data/'+rel,import.meta.url),'utf8'));
const aliases=data('entities/legacy/orderAliasesV1.json'),relay=data('relayService.json'),ground=data('vehicleProfiles.json').serviceAnchors.ground;
const current=async page=>{const [a,b]=await playerSlots(page);return a&&a===b?JSON.parse(a):null;};
const ready=async page=>{
 await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
 await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
 expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
};
const route=async(page,points)=>{
 await closePanel(page);
 for(const [x,z] of points){await expect(page.getByTestId('diagnostic-panel')).toBeHidden();await walkToFast(page,x,z);}
 await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
};
const interact=async(page,x,y,z)=>{
 const canvas=await aimAtFast(page,x,y,z);await canvas.click();
};
test('Normal world economy: physical workshop, mechanic/customer, shop lamp purchase, Lena and real side-task reward',async({page},testInfo)=>{
 test.setTimeout(480000);
 const errors=watchErrors(page),{click,phase,measure:rawMeasure,button}=controls(page);
 const clearMeter=()=>page.getByTestId('instrument-panel').getByRole('button',{name:'Снять щупы',exact:true}).click();
 const measure=async(red,black,value)=>{await clearMeter();await rawMeasure(red,black,value,{clear:false});};
 await page.goto('/');await ready(page);expect(await playerSlots(page)).toEqual([null,null]);
 const canvas=page.getByTestId('workshop-canvas');
 await expect(canvas).toHaveAttribute('data-spawn','arrival');
 // Start with real normal travel, not the shortcut or DEBUG positioning.
 await route(page,[[21.85,7.5],[9.9,7.5],[-2.8,7.5],[-1.9,3.5]]);
 await expect(page.getByTestId('world-zone')).toContainText('Бокс');
 await interact(page,-2.95,1.98,1.9);await openPanel(page);await phase('Диагностика');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0001');
 await expect(canvas).toHaveAttribute('data-spawn','arrival');

 // Unique old marker 80: the actual mechanic/customer are in the yard and
 // the currently accepted order's physical and panel identities agree.
 await route(page,[[-2.8,7.5]]);
 await expect(page.getByTestId('world-zone')).toContainText('Двор СТО');
 await interact(page,-3.7,1.51,8.55);await expect(page.locator('.world-dialog')).toContainText('Дима');
 await route(page,[[3.7,7.8]]);
 await interact(page,4.95,1.51,8.55);await expect(page.locator('.world-dialog')).toContainText('Валентина');
 await openPanel(page);await expect(page.getByTestId('client-card')).toContainText('Валентина');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0001');
 await expect(canvas).toHaveAttribute('data-order-uid','order.0001');
 await frame(page,testInfo,'physical-yard-customer');

 // Earn the purchasing budget honestly in the current normal campaign,
 // using the short positive first-job flow. Existing family/normal tests
 // retain detailed negative evidence and all electrical variants.
 await route(page,[[-2.8,7.5],[-1.9,3.5]]);await finishGroundContact(page);await openPanel(page);await phase('Заказ выдан');
 await expect.poll(async()=>{const s=await current(page);return s?{xp:s.xp,cash:s.cash,count:s.history.length}:null;}).toEqual({xp:100,cash:1500,count:1});
 const earned=await current(page);expect(earned.completed).toEqual([aliases['order.0001'].seed]);expect(earned.history[0].orderUid).toBe('order.0001');
 const economy=async(xp,cash)=>expect.poll(async()=>{const s=await current(page);return s?{xp:s.xp,cash:s.cash,completed:s.completed,history:s.history}:null;})
  .toEqual({xp,cash,completed:earned.completed,history:earned.history});

 await click('Сумка');await expect(page.locator('.inventory')).toContainText('Каталог пока закрыт');await click('Вернуться к заказу');
 await route(page,[[-2.8,7.5],[9.9,7.5]]);await expect(page.getByTestId('world-zone')).toHaveText('Улица Мира');
 await route(page,[[17.85,7.5],[17.85,12.0]]);await expect(page.getByTestId('world-zone')).toContainText('Радиатор');
 await interact(page,19.27,1.51,13.88);await expect(page.getByTestId('message')).toContainText('Сергей');await expect(page.locator('.world-dialog')).toHaveCount(0);
 await expect(page.locator('.inventory')).toBeVisible();await click('Купить контрольную лампу · 450 ₽');
 await expect(page.getByTestId('lamp-owned')).toHaveText('Куплена');await expect(button('Уже куплена')).toHaveCount(0);await expect(button('Купить контрольную лампу · 450 ₽')).toHaveCount(0);
 await economy(100,1050);expect((await current(page)).ownedLamp).toBe(true);expect((await current(page)).shopKnown).toBe(true);
 await frame(page,testInfo,'physical-shop-lamp');

 // Actual continuous shop-to-café passage and NPC interaction (markers11/12).
 await route(page,[[17.85,7.5],[13.7,7.5],[13.7,11.65]]);
 await expect(page.getByTestId('world-zone')).toContainText('Кафе');
 await interact(page,12.52,1.51,12.55);await expect(page.getByTestId('message')).toContainText('Лена');
 await expect(page.locator('.cafe-quest')).toBeVisible();await expect(button('Помочь Лене')).toBeVisible();
 const [cafeX,,cafeZ]=(await canvas.getAttribute('data-position')).split(',').map(Number);
 expect(Math.hypot(cafeX-12.52,cafeZ-12.55)).toBeGreaterThanOrEqual(.64);
 await economy(100,1050);expect((await current(page)).cafeQuest.phase).toBe('offered');
 await frame(page,testInfo,'physical-cafe-lena');
 await page.reload();await ready(page);await openPanel(page);await phase('Заказ выдан');
 await click('Сумка');await expect(page.getByTestId('lamp-owned')).toHaveText('Куплена');await expect(button('Уже куплена')).toHaveCount(0);await expect(button('Купить контрольную лампу · 450 ₽')).toHaveCount(0);
 await economy(100,1050);expect((await current(page)).cafeQuest.phase).toBe('offered');await click('Вернуться к заказу');

 // Preserve an actual UI-exported normal save for a short alternate next-order route.
 const [ownedExport]=await Promise.all([page.waitForEvent('download'),button('Скачать сохранение').click()]);
 const ownedPath=await ownedExport.path();

 // Unique independent control-lamp experience on the next actual normal
 // supply case. Its observation does not fabricate a meter evidence row.
 await selectNextOrder(page,aliases['order.0002'].seed);await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0002');await phase('Диагностика');
 await expect(button('Проверить контрольной лампой')).toHaveCount(0);
 await route(page,[[-1.9,3.5]]);
 const id=name=>page.getByTestId(name),output=id('control-lamp-output');
 const points={lampPlus:[.42,1.10,.90,'Питание правой фары'],lampMinus:[.88,1.10,.90,'Масса правой фары'],batteryMinus:[.48,1.33,.18,'АКБ − (31)']};
 const use=async(point,touch=false)=>{const [x,y,z,label]=points[point];await (touch?aimAndUseTouch:aimAndUseFast)(page,x,y,z,label);};
 await bagTool(page,'lamp',{restore:false});await expect(output).toHaveAttribute('data-state','unconnected');await expect(canvas).toHaveAttribute('data-control-lamp','unconnected');
 await expect(id('control-lamp-mode')).toBeHidden();await id('hud-settings-lamp').click();await expect(id('control-lamp-mode')).toBeVisible();
 await use('lampPlus');await expect(output).toHaveAttribute('data-state','unconnected');await use('lampMinus');
 await expect(output).toHaveAttribute('data-state','positive');await expect(canvas).toHaveAttribute('data-control-lamp','positive');
 await id('control-lamp-clear').click();await use('lampMinus');await use('lampPlus');
 await expect(output).toHaveAttribute('data-state','negative');await expect(canvas).toHaveAttribute('data-control-lamp','negative');
 expect((await current(page)).lastLamp).toBeUndefined();

 await page.setViewportSize({width:390,height:844});await id('hud-settings-lamp').tap();await expect(id('control-lamp-mode')).toBeHidden();
 await id('hud-rail-toggle').tap();await expect(output).toBeHidden();await expect(id('hud-rail-toggle')).toHaveAttribute('aria-expanded','false');await id('hud-rail-toggle').tap();await expect(output).toBeVisible();await expect(id('control-lamp-mode')).toBeHidden();await id('hud-settings-lamp').tap();await expect(id('control-lamp-mode')).toBeVisible();await id('control-lamp-clear').tap();
 await use('lampMinus',true);await use('batteryMinus',true);await expect(output).toHaveAttribute('data-state','off');
 await id('control-lamp-mode').selectOption('load');await expect(id('control-lamp-record')).toBeDisabled();
 await use('lampPlus',true);await expect(id('control-lamp-record')).toBeDisabled();await use('lampMinus',true);
 await expect(output).toHaveAttribute('data-state','dim');await expect(id('control-lamp-record')).toBeEnabled();await id('control-lamp-record').tap();
 await expect.poll(async()=> (await current(page))?.lastLamp?.mainLoad).toBe(false);
 const first=(await current(page)).lastLamp;expect(first.condition).toBe('dim');expect(first.mainLoad).toBe(false);
 // The same attached lamp is read again with the main light on. No guessed
 // nodal load solver and no fake DMM proof, only the original modeled pair.
 await aimAndUseTouch(page,-1.25,1.13,-.05,'Выключатель нагрузки');await expect(output).toHaveAttribute('data-state','dim');await id('control-lamp-record').tap();
 await expect.poll(async()=> (await current(page))?.lastLamp?.mainLoad).toBe(true);
 const second=(await current(page)).lastLamp;expect(second.mainLoad).toBe(true);expect(second.voltage).toBeLessThan(first.voltage);
 await frame(page,testInfo,'held-control-lamp-touch');
 await bagTool(page,'lamp',{touch:true,held:false,restore:false});await expect(canvas).toHaveAttribute('data-control-lamp','stowed');
 await page.setViewportSize({width:1440,height:900});await openPanel(page);await expect(id('lamp-result')).toContainText('Тускло');
 expect((await current(page)).instrumentReadings).toEqual([]);
 await expect(page.getByTestId('harness-world-info')).toBeVisible();await expect(button('Питающий контакт')).toHaveCount(0);
 const previous=await current(page);expect(previous.readings).toEqual([]);await economy(100,1050);
 await openHarnessInspection(page);await page.getByTestId('harness-retry').click();await phase('Диагностика');await closeHarnessInspection(page);await openPanel(page);
 const retried=await current(page);expect(retried.history).toEqual(previous.history);expect(retried.ownedLamp).toBe(true);expect(retried.cafeQuest).toEqual(previous.cafeQuest);expect(retried.lastLamp).toBeUndefined();await economy(100,1050);

 // The already physically discovered optional task can be continued from
 // КПК. Actual separate 5 V lab observations, correct conclusion, repeated
 // after-control and one real reward (old marker61), no main-case progress.
 await click('КПК');await click('Задача Лены · пропадает питание');await click('Помочь Лене');
 const cafe=page.getByTestId('cafe-message');
 await click('Обосновать дефект кабеля');await expect(cafe).toContainText('Нужны');
 const probe=async(red,black,value)=>{
  await page.getByTestId('lab-mode-V').click();await page.getByTestId('lab-point-'+red).click();
  await expect(page.getByTestId('lab-record')).toBeDisabled();await page.getByTestId('lab-point-'+black).click();
  await expect(page.getByTestId('lab-meter-reading')).toContainText(value);await page.getByTestId('lab-record').click();
 };
 await click('Осмотреть кабель');await probe('source','load','0.00');await probe('load','gnd','5.00');
 await click('Обосновать дефект кабеля');await expect(cafe).toContainText('Нужны');await economy(100,1050);
 await probe('source','gnd','5.00');await click('Положение кабеля B');await probe('load','gnd','2.10');
 await click('Обосновать дефект кабеля');await click('Заменить кабель');
 await click('Положение кабеля A');await probe('load','gnd','5.00');await click('Закрыть задачу Лены');await expect(cafe).toContainText('Нужны');await economy(100,1050);
 await click('Положение кабеля B');await probe('load','gnd','5.00');await click('Закрыть задачу Лены');
 await expect(page.getByTestId('cafe-complete')).toBeVisible();await economy(180,1550);
 const records=(await current(page)).cafeQuest.records;
 for(const [kind,value,after] of [['source',5,false],['inspect',null,false],['rest',5,false],['move',2.1,false],['rest',5,true],['move',5,true]])
  expect(records).toContainEqual({kind,value,afterRepair:after});
 await expect(button('Закрыть задачу Лены')).toHaveCount(0);
 await click('КПК');await click('Задача Лены завершена');await expect(page.getByTestId('cafe-complete')).toBeVisible();
 await expect(button('Закрыть задачу Лены')).toHaveCount(0);await economy(180,1550);
 await frame(page,testInfo,'lena-real-reward');
 await page.reload();await ready(page);await openPanel(page);await phase('Диагностика');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0002');
 await economy(180,1550);expect((await current(page)).ownedLamp).toBe(true);expect((await current(page)).cafeQuest.phase).toBe('done');
 await click('КПК');await expect(page.locator('.archive-order')).toHaveCount(1);
 // Reopen the actual exported owned-lamp shift; the next relay order offers both tools.
 page.once('dialog',dialog=>dialog.accept());
 await page.getByLabel('Загрузить сохранение').setInputFiles(ownedPath);
 await phase('Заказ выдан');await economy(100,1050);
 await page.setViewportSize({width:390,height:844});await selectNextOrder(page,aliases['order.0008'].seed,{touch:true,accept:false});await phase('Знакомство');await economy(100,1050);
 await page.reload();await ready(page);await openPanel(page);await phase('Знакомство');await acceptNormalOrderAtMaster(page,{touch:true});await phase('Диагностика');await page.setViewportSize({width:1440,height:900});
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0008');
 await closePanel(page);
 const geometry=async(touch=false,labels=false)=>{
  const open=id('bag-open-world');if(touch)await open.tap();else await open.click();
  const lamp=id('bag-lamp'),jumper=id('bag-jumper');
  await expect(lamp).toBeVisible();await expect(jumper).toBeVisible();await expect(lamp).toBeEnabled();await expect(jumper).toBeEnabled();
  if(labels)for(const tool of [id('bag-meter'),lamp,jumper])await expect(tool).toHaveText('Взять');
  const a=await lamp.boundingBox(),b=await jumper.boundingBox();expect(a.y+a.height).toBeLessThan(b.y);
  await expect(id('lamp-take')).toHaveCount(0);await expect(id('jumper-take')).toHaveCount(0);
  if(touch)await id('panel-close').tap();else await id('panel-close').click();
  await expect(id('diagnostic-panel')).toBeHidden();
 };
 await geometry();
 await page.setViewportSize({width:390,height:844});await geometry(true,true);
 await id('bag-open-world').tap();await frame(page,testInfo,'relay-tool-bag-mobile');await id('panel-close').tap();
 await bagTool(page,'lamp',{touch:true,restore:false});await expect(id('hud-control-lamp')).toBeVisible();await expect(id('control-lamp-return')).toHaveCount(0);
 await id('bag-open-world').tap();await expect(id('bag-lamp')).toHaveText('Убрать');await bagTool(page,'lamp',{touch:true,held:false,restore:false});await geometry(true);
 // Same normal-owned lamp, attached virtual jumper and actual native physical targets.
 await expect(canvas).toHaveAttribute('data-spawn','workshop');
 if(!await id('touch-clear').isVisible())await page.getByRole('button',{name:'Мобильное управление',exact:true}).tap();
 const touchAim=point=>aimAndUseTouch(page,...point.position,point.label);
 const lampPositive=relay.jumper.extraPoint,lampNegative=ground.probe;
 const pair=async(a,b,expected)=>{await touchAim(a);await touchAim(b);await expect(output).toHaveAttribute('data-state',expected);await expect(canvas).toHaveAttribute('data-control-lamp',expected);};
 const jumperSettings=id('hud-settings-jumper'),lampSettings=id('hud-settings-lamp'),power=id('jumper-power'),clear=id('touch-clear'),rail=id('hud-rail-toggle');
 await bagTool(page,'jumper',{touch:true,restore:false});await expect(id('hud-jumper')).toBeVisible();await expect(id('jumper-return')).toHaveCount(0);
 await jumperSettings.tap();await power.tap();await expect(id('jumper-output')).toHaveText('Без питания');
 await touchAim(relay.probes.relayIn);
 await id('bag-open-world').tap();await expect(id('bag-lamp')).toBeDisabled();await id('panel-close').tap();
 await touchAim(relay.probes.relayOut);await expect(canvas).toHaveAttribute('data-jumper','connected');
 if(!await power.isVisible())await jumperSettings.tap();await power.tap();await expect(id('jumper-output')).toHaveText('Обе фары горят');
 await expect(id('left-headlamp-status')).toHaveClass('on');await expect(id('right-headlamp-status')).toHaveClass('on');
 await bagTool(page,'lamp',{touch:true,restore:false});await expect(canvas).toHaveAttribute('data-jumper','connected');await expect(id('hud-meter')).toHaveCount(0);
 await expect(output).toHaveAttribute('data-state','unconnected');await expect(id('control-lamp-mode')).toBeHidden();
 await pair(lampPositive,lampNegative,'positive');await expect(output).toHaveAttribute('data-polarity','positive');
 await rail.tap();await expect(output).toBeHidden();await expect(canvas).toHaveAttribute('data-jumper','connected');await rail.tap();
 await lampSettings.tap();await expect(id('control-lamp-mode')).toBeVisible();await expect(power).toBeHidden();
 const compactGeometry=async()=>{
  const options=id('hud-options'),row=id('touch-use');await expect(options).toBeVisible();await expect(row).toBeVisible();
  await expect.poll(async()=>{const b=await options.boundingBox(),r=await row.boundingBox();return b&&r?b.y+b.height<=r.y+1:false;}).toBe(true);
  await expect.poll(()=>canvas.evaluate(el=>{const r=el.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el;})).toBe(true);
  for(const card of [id('hud-jumper'),id('hud-control-lamp')]){await expect(card).toBeVisible();const b=await card.boundingBox(),r=await row.boundingBox();expect(b.y+b.height).toBeLessThanOrEqual(r.y+1);}
  for(const control of [id('touch-use'),id('touch-record'),clear])expect(await control.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit===el||el.contains(hit);})).toBe(true);
 };
 await compactGeometry();await jumperSettings.tap();await expect(lampSettings).toHaveAttribute('aria-expanded','false');await expect(power).toBeDisabled();await expect(id('jumper-clear')).toBeDisabled();
 await compactGeometry();await lampSettings.tap();
 // Normal save really restores both instrument states and the selected leads.
 await expect.poll(async()=>{const s=await current(page);return s?[s.lampMode,s.red,s.black,s.jumper?.first,s.jumper?.second]:null;}).toEqual(['indicator','lampPlus','lampMinus','relayIn','relayOut']);
 await page.reload();await ready(page);await expect(canvas).toHaveAttribute('data-jumper','connected');await expect(output).toHaveAttribute('data-state','positive');
 if(!await clear.isVisible())await page.getByRole('button',{name:'Мобильное управление',exact:true}).tap();
 await clear.tap();await expect(output).toHaveAttribute('data-state','unconnected');await expect(canvas).toHaveAttribute('data-jumper','connected');
 await pair(lampNegative,lampPositive,'negative');await expect(output).toHaveAttribute('data-polarity','negative');
 if(!await id('control-lamp-mode').isVisible())await lampSettings.tap();
 await id('control-lamp-mode').selectOption('load');await pair(lampPositive,lampNegative,'bright');
 await id('control-lamp-record').tap();await expect.poll(async()=> (await current(page))?.lastLamp).toEqual({voltage:12.4,relative:100,condition:'bright',mainLoad:true});
 await frame(page,testInfo,'jumper-plus-control-lamp-load');await clear.tap();
 if(!await power.isVisible())await jumperSettings.tap();await power.tap();await expect(id('jumper-output')).toHaveText('Без питания');
 if(!await id('control-lamp-mode').isVisible())await lampSettings.tap();await id('control-lamp-mode').selectOption('indicator');await pair(lampPositive,lampNegative,'off');
 await jumperSettings.tap();await expect(id('jumper-clear')).toBeEnabled();await id('jumper-clear').tap();await expect(canvas).toHaveAttribute('data-jumper','stowed');
 await expect(output).toHaveAttribute('data-state','off');await expect.poll(async()=>{const s=await current(page);return s?[s.lampMode,s.red,s.black,s.jumper??null]:null;}).toEqual(['indicator','lampPlus','lampMinus',null]);
 await clear.tap();await touchAim(relay.targets.K1);const relayPopup=page.getByRole('dialog',{name:relay.targets.K1.dialog});await relayPopup.getByTestId('relay-power').tap();await relayPopup.getByRole('button',{name:'Вернуться к машине',exact:true}).tap();
 await pair(lampPositive,lampNegative,'off');await expect(id('right-headlamp-status')).toHaveClass('');await expect(id('left-headlamp-status')).toHaveClass('');
 await bagTool(page,'lamp',{touch:true,held:false,restore:false});await expect(canvas).toHaveAttribute('data-control-lamp','stowed');await geometry(true);
 expect((await current(page)).ownedLamp).toBe(true);await economy(100,1050);
 const events=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
 expect(events.some(e=>e.detail?.publicAfter?.stage==='connected'&&e.detail?.publicAfter?.lamp?.stage==='positive')).toBeTruthy();
 expect(events.some(e=>e.name==='popup-open'&&e.detail?.popup==='orderBoard'&&e.detail?.anchor==='notice')).toBeTruthy();
 const chosenEvents=events.filter(e=>e.name==='nextOrder'&&e.detail?.outcome==='applied');expect(chosenEvents).toHaveLength(2);expect(chosenEvents.every(e=>e.detail?.origin==='popup'&&e.detail?.tab==='orderBoard')).toBeTruthy();
 expect(events.some(e=>e.name==='start'&&e.context?.orderUid==='order.0008'&&e.detail?.origin==='world'&&e.detail?.target==='master'&&e.detail?.input==='touch')).toBeTruthy();
 expect(errors).toEqual([]);
});
