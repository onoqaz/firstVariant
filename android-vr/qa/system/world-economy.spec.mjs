import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {controls,openPanel,closePanel,playerSlots,watchErrors,bagTool} from '../family/support.mjs';
import {aimAndUseFast,aimAndUseTouch,walkToFast,finishGroundContact,acceptFirstOrder,selectNextOrder,acceptNormalOrderAtMaster} from '../family/spatial.mjs';

// Two actual normal orders. The first earns the real purchase; the second
// checks physical selection/acceptance, persistence and simultaneous tools.
// Previously qualified yard/café/supply/retry routes are not replayed here.
test.use({hasTouch:true});
const frame=async(page,testInfo,name)=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
const data=rel=>JSON.parse(readFileSync(new URL('../../game/src/data/'+rel,import.meta.url),'utf8'));
const aliases=data('entities/legacy/orderAliasesV1.json'),relay=data('relayService.json'),ground=data('vehicleProfiles.json').serviceAnchors.ground;
const shop=data('entities/npcs.json')['npc.shopkeeper'],worldText=data('text/ru.world.json');
const current=async page=>{const [a,b]=await playerSlots(page);return a&&a===b?JSON.parse(a):null;};
const ready=async page=>{
 await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
 await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
 expect(await page.evaluate(()=>typeof window.contactDebug)).toBe('undefined');
};
const route=async(page,points)=>{
 await closePanel(page);for(const [x,z] of points)await walkToFast(page,x,z);
 await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
};
async function tapSchemeRelay(page,dialog){await page.getByTestId('scheme-open-world').tap({timeout:15000});await expect(page.getByRole('dialog',{name:'Схема текущего заказа'})).toBeVisible();await page.getByRole('button',{name:'Осмотр реле K1',exact:true}).tap({timeout:15000});await expect(page.getByRole('dialog',{name:dialog})).toBeVisible();await page.getByRole('button',{name:'Вернуться к схеме',exact:true}).tap({timeout:15000});await expect(page.getByRole('dialog',{name:'Схема текущего заказа'})).toBeVisible();await page.getByRole('button',{name:'Осмотр реле K1',exact:true}).tap({timeout:15000});await expect(page.getByRole('dialog',{name:dialog})).toBeVisible();}
test('Normal board and purchased lamp: first order, physical shop, persisted next relay and simultaneous tools',async({page},testInfo)=>{
 test.setTimeout(360000);
 const started=Date.now(),timing=label=>console.log('Focused world economy '+label+': '+(Date.now()-started)+' ms');
 const errors=watchErrors(page),{click,phase,button}=controls(page),id=name=>page.getByTestId(name),output=id('control-lamp-output');
 await page.goto('/');await ready(page);expect(await playerSlots(page)).toEqual([null,null]);
 const canvas=id('workshop-canvas');await expect(canvas).toHaveAttribute('data-spawn','arrival');
 await acceptFirstOrder(page);await expect(id('client-card')).toHaveAttribute('data-order-uid','order.0001');
 await finishGroundContact(page);await openPanel(page);await phase('Заказ выдан');
 await expect.poll(async()=>{const s=await current(page);return s?{xp:s.xp,cash:s.cash,count:s.history.length}:null;}).toEqual({xp:100,cash:1500,count:1});
 const earned=await current(page);expect(earned.completed).toEqual([aliases['order.0001'].seed]);expect(earned.history[0].orderUid).toBe('order.0001');
 const economy=async(xp,cash)=>expect.poll(async()=>{const s=await current(page);return s?{xp:s.xp,cash:s.cash,completed:s.completed,history:s.history}:null;}).toEqual({xp,cash,completed:earned.completed,history:earned.history});
 timing('first real order and payment');

 await click('Сумка');await expect(page.locator('.inventory')).toContainText('Каталог пока закрыт');
 await route(page,[[-2.8,7.5],[9.9,7.5],[17.85,7.5],[17.85,12.0]]);
 await expect(id('world-zone')).toContainText('Радиатор');
 await aimAndUseFast(page,shop.visual.x,1.51,shop.visual.z,worldText[shop.sceneTextUid]);
 await expect(id('message')).toContainText('Сергей');await expect(page.locator('.world-dialog')).toHaveCount(0);
 await expect(page.locator('.inventory')).toBeVisible();await click('Купить контрольную лампу · 450 ₽');
 await expect(id('lamp-owned')).toHaveText('Куплена');await expect(button('Уже куплена')).toHaveCount(0);await expect(button('Купить контрольную лампу · 450 ₽')).toHaveCount(0);
 await economy(100,1050);expect((await current(page)).ownedLamp).toBe(true);expect((await current(page)).shopKnown).toBe(true);
 await frame(page,testInfo,'physical-shop-lamp');timing('actual shop and purchase');
 // Normal reload (not a synthetic ownership fixture) returns to the workshop.
 await page.reload();await ready(page);await openPanel(page);await phase('Заказ выдан');await economy(100,1050);expect((await current(page)).ownedLamp).toBe(true);
 await page.setViewportSize({width:390,height:844});await selectNextOrder(page,aliases['order.0008'].seed,{touch:true,accept:false});
 await phase('Знакомство');await economy(100,1050);await expect(id('client-card')).toHaveAttribute('data-order-uid','order.0008');
 await page.reload();await ready(page);await openPanel(page);await phase('Знакомство');await acceptNormalOrderAtMaster(page,{touch:true});
 await phase('Диагностика');await economy(100,1050);await expect(id('client-card')).toHaveAttribute('data-order-uid','order.0008');
 await closePanel(page);timing('native board selection and master after reload');
 await id('panel-toggle').tap();await id('bag-open-panel').tap();
 const lamp=id('bag-lamp'),jumper=id('bag-jumper'),meter=id('bag-meter');
 for(const tool of [meter,lamp,jumper]){await expect(tool).toBeVisible();await expect(tool).toBeEnabled();await expect(tool).toHaveText('Взять');}
 const lb=await lamp.boundingBox(),jb=await jumper.boundingBox();expect(lb.y+lb.height).toBeLessThan(jb.y);
 await expect(id('lamp-take')).toHaveCount(0);await expect(id('jumper-take')).toHaveCount(0);await frame(page,testInfo,'relay-tool-bag-mobile');await id('panel-close').tap();
 // Same normal-owned lamp, attached virtual jumper and actual native physical targets.
 await expect(canvas).toHaveAttribute('data-spawn','workshop');
 if(!await id('touch-clear').isVisible())await page.getByRole('button',{name:'Мобильное управление',exact:true}).tap();
 const touchAim=point=>aimAndUseTouch(page,...point.position,point.label);
 const lampPositive=relay.jumper.extraPoint,lampNegative=ground.probe;
 const pair=async(a,b,expected)=>{await touchAim(a);await touchAim(b);await expect(output).toHaveAttribute('data-state',expected);await expect(canvas).toHaveAttribute('data-control-lamp',expected);};
 const jumperSettings=id('hud-settings-jumper'),lampSettings=id('hud-settings-lamp'),power=id('jumper-power'),clear=id('touch-clear'),rail=id('hud-rail-toggle');
 await bagTool(page,'jumper',{touch:true,restore:false});await expect(id('hud-jumper')).toBeVisible();await expect(id('jumper-return')).toHaveCount(0);
 const loadSwitch=id('hud-load-switch');await expect(loadSwitch).toBeVisible();await expect(loadSwitch).toHaveAttribute('aria-pressed','false');
 await jumperSettings.tap();await power.tap();await expect(id('jumper-output')).toHaveText('Без питания');await expect(loadSwitch).toBeDisabled();
 await touchAim(relay.probes.relayIn);
 await id('panel-toggle').tap();await id('bag-open-panel').tap();await expect(id('bag-lamp')).toBeDisabled();await id('panel-close').tap();
 await touchAim(relay.probes.relayOut);await expect(canvas).toHaveAttribute('data-jumper','connected');
 if(!await power.isVisible())await jumperSettings.tap();await power.tap();await expect(id('jumper-output')).toHaveText('Обе фары горят');
 await expect(id('left-headlamp-status')).toHaveClass('on');await expect(id('right-headlamp-status')).toHaveClass('on');
 // The switch reports the command, not light produced by the attached jumper.
 await expect(loadSwitch).toBeEnabled();await expect(loadSwitch).toHaveAttribute('aria-pressed','false');await loadSwitch.tap();await expect(loadSwitch).toHaveAttribute('aria-pressed','true');await loadSwitch.tap();await expect(loadSwitch).toHaveAttribute('aria-pressed','false');await expect(id('right-headlamp-status')).toHaveClass('on');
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
  const b=await loadSwitch.boundingBox(),bag=await id('scheme-open-world').boundingBox();expect(b.width).toBeGreaterThanOrEqual(44);expect(b.height).toBeGreaterThanOrEqual(44);expect(b.y).toBeGreaterThanOrEqual(bag.y+bag.height);expect(b.y+b.height).toBeLessThanOrEqual((await row.boundingBox()).y+1);
  for(const control of [id('touch-use'),id('touch-record'),clear,loadSwitch])expect(await control.evaluate(el=>{const r=el.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return hit===el||el.contains(hit);})).toBe(true);
 };
 await compactGeometry();await jumperSettings.tap();await expect(lampSettings).toHaveAttribute('aria-expanded','false');await expect(power).toBeDisabled();await expect(id('jumper-clear')).toBeDisabled();
 await compactGeometry();await page.setViewportSize({width:390,height:700});await compactGeometry();await page.setViewportSize({width:390,height:844});await lampSettings.tap();
 // Normal save really restores both instrument states and the selected leads.
 await expect.poll(async()=>{const s=await current(page);return s?[s.lampMode,s.red,s.black,s.jumper?.first,s.jumper?.second]:null;}).toEqual(['indicator','lampPlus','lampMinus','relayIn','relayOut']);
 await page.reload();await ready(page);await expect(canvas).toHaveAttribute('data-jumper','connected');await expect(output).toHaveAttribute('data-state','positive');
 if(!await clear.isVisible())await page.getByRole('button',{name:'Мобильное управление',exact:true}).tap();
 await clear.tap();await expect(output).toHaveAttribute('data-state','unconnected');await expect(canvas).toHaveAttribute('data-jumper','connected');
 await pair(lampNegative,lampPositive,'negative');await expect(output).toHaveAttribute('data-polarity','negative');
 if(!await id('control-lamp-mode').isVisible())await lampSettings.tap();
 await id('control-lamp-mode').selectOption('load');await pair(lampPositive,lampNegative,'bright');
 await id('control-lamp-record').tap();await expect.poll(async()=> (await current(page))?.lastLamp).toEqual({voltage:12.4,relative:100,condition:'bright',mainLoad:true});
 await frame(page,testInfo,'jumper-plus-control-lamp-load');timing('combined live indicator, reload and load test');await clear.tap();
 if(!await power.isVisible())await jumperSettings.tap();await power.tap();await expect(id('jumper-output')).toHaveText('Без питания');
 if(!await id('control-lamp-mode').isVisible())await lampSettings.tap();await id('control-lamp-mode').selectOption('indicator');await pair(lampPositive,lampNegative,'off');
 await jumperSettings.tap();await expect(id('jumper-clear')).toBeEnabled();await id('jumper-clear').tap();await expect(canvas).toHaveAttribute('data-jumper','stowed');
 await expect(output).toHaveAttribute('data-state','off');await expect.poll(async()=>{const s=await current(page);return s?[s.lampMode,s.red,s.black,s.jumper??null]:null;}).toEqual(['indicator','lampPlus','lampMinus',null]);
 await clear.tap();await tapSchemeRelay(page,relay.targets.K1.dialog);await expect(loadSwitch).toHaveCount(0);const relayPopup=page.getByRole('dialog',{name:relay.targets.K1.dialog});await expect(relayPopup.getByTestId('relay-power')).toHaveCount(0);await relayPopup.getByTestId('relay-back-order').tap({timeout:15000});await expect(id('relay-power')).toBeEnabled();await id('relay-power').tap({timeout:15000});await closePanel(page);
 await pair(lampPositive,lampNegative,'off');await expect(id('right-headlamp-status')).toHaveClass('');await expect(id('left-headlamp-status')).toHaveClass('');
 await id('panel-toggle').tap();await id('bag-open-panel').tap();await expect(id('bag-lamp')).toHaveText('Убрать');await bagTool(page,'lamp',{touch:true,held:false,restore:false});await expect(canvas).toHaveAttribute('data-control-lamp','stowed');
 expect((await current(page)).ownedLamp).toBe(true);await economy(100,1050);
 const events=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
 expect(events.some(e=>e.detail?.publicAfter?.stage==='connected'&&e.detail?.publicAfter?.lamp?.stage==='positive')).toBeTruthy();
 expect(events.some(e=>e.name==='popup-open'&&e.detail?.popup==='orderBoard'&&e.detail?.anchor==='notice')).toBeTruthy();
 const chosenEvents=events.filter(e=>e.name==='nextOrder'&&e.detail?.outcome==='applied');expect(chosenEvents).toHaveLength(1);expect(chosenEvents.every(e=>e.detail?.origin==='popup'&&e.detail?.tab==='orderBoard')).toBeTruthy();
 expect(events.some(e=>e.name==='start'&&e.context?.orderUid==='order.0008'&&e.detail?.origin==='world'&&e.detail?.target==='master'&&e.detail?.input==='touch')).toBeTruthy();
 timing('independent removal and final fault observation');expect(errors).toEqual([]);
});
