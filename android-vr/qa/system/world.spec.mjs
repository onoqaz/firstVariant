import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {aimAtFast as aimAt,aimAndUseFast as aimAndUse,walkToFast as walkTo} from '../family/spatial.mjs';
import {watchErrors,openPanel,closePanel} from '../family/support.mjs';
import {mobileArrivalFlow} from '../family/mobileArrivalFlow.mjs';
import {installIdleProfile,profileIdle,profileMovement} from './idle-profile.mjs';
const source=rel=>JSON.parse(readFileSync(new URL('../../game/src/data/'+rel,import.meta.url),'utf8'));
const projection=source('workbenchProjection.json'),home=source('scenes/home.json'),village=source('scenes/village.json'),master=source('entities/npcs.json')['npc.master'].fixedAnchor,text=source('text/ru.world.json');
const ready=async page=>{
 const canvas=page.getByTestId('workshop-canvas');
 await expect(canvas).toHaveAttribute('data-ready','true');
 await expect(canvas).toHaveAttribute('data-workbench-model-state','ready');
 await expect(canvas).toHaveAttribute('data-workbench-models',String(projection.imports.length));
 await expect(canvas).toHaveAttribute('data-workbench-props',String(projection.entities.length));
 return canvas;
};
const verifyMap=async page=>{
 const panel=page.getByTestId('orientation-panel');
 await expect(panel).toBeVisible();
 await expect(panel.getByRole('heading',{name:text['text.world.orientation.open']})).toBeVisible();
 await expect(panel).toContainText(text['text.world.object.busStop.line.read']);
 await expect(panel).toContainText('боковой калитке СТО');
 const nodes=panel.getByTestId('orientation-route').locator('[data-node-uid]');
 expect(await nodes.evaluateAll(rows=>rows.map(row=>row.getAttribute('data-node-uid')))).toEqual(['world.object.busStop','place.shop','place.cafe','place.box']);
 const layout=await panel.evaluate(el=>({overflow:el.scrollWidth>el.clientWidth+1,fonts:[...el.querySelectorAll('.orientation-node')].map(n=>parseFloat(getComputedStyle(n).fontSize)),insideConsole:!!el.closest('.console'),insideCanvas:!!el.closest('.scene-frame')}));
 expect(layout.overflow).toBe(false);expect(layout.fonts.every(n=>n>=14)).toBe(true);expect(layout.insideConsole).toBe(true);expect(layout.insideCanvas).toBe(false);
 await expect(page.locator('.world-dialog')).toHaveCount(0);
 return panel;
};
const frame=async(page,testInfo,name)=>{const p=testInfo.outputPath(name+'.png');await page.screenshot({path:p});await testInfo.attach(name,{path:p,contentType:'image/png'});};
test('Arrival: actual bus map, continuous street/home route and first conversation at workshop',async({page},testInfo)=>{
 test.setTimeout(360000);
 const errors=watchErrors(page);await installIdleProfile(page);await page.goto('/');const canvas=await ready(page);
 await expect(canvas).toHaveAttribute('data-spawn','arrival');
 await expect(page.getByTestId('world-zone')).toHaveText(text['text.place.street.name']);
 await expect(page.getByTestId('world-map-toggle')).toBeVisible();
 await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
 await expect(page.getByTestId('client-card')).toHaveCount(0);
 const [ax,,az]=home.anchors.arrival.position;
 await expect(canvas).toHaveAttribute('data-position',/\d/);
 const [px,,pz]=(await canvas.getAttribute('data-position')).split(',').map(Number);
 expect(Math.hypot(px-ax,pz-az)).toBeLessThan(.1);
 await expect.poll(async()=>['owner','guarded'].includes(await page.getByTestId('save-writer').getAttribute('data-mode'))).toBe(true);
 await profileIdle(page,testInfo,'bus-stop',{drag:true});
 await aimAt(page,21.86,1.78,11.01);await page.waitForTimeout(350);await frame(page,testInfo,'arrival-bus-stop-map');
 await aimAndUse(page,21.86,1.78,11.01,text['text.world.object.busStop.scene']);
 const map=await verifyMap(page);
 await expect(map.getByRole('heading',{name:text['text.world.orientation.open']})).toBeFocused();
 await page.keyboard.press('Escape');
 await expect(map).toHaveCount(0);
 await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
 await expect(canvas).toBeFocused();
 await expect(page.getByTestId('phase')).toHaveAttribute('data-phase','intro');
 // Optional lodging; this is an actual continuous walk, not a teleport or fake save.
 await walkTo(page,21.85,7.5);await walkTo(page,18.35,7.5);
 for(const key of ['street','entry','room']){const [x,,z]=home.anchors[key].position;await walkTo(page,x,z);}
 await expect(page.getByTestId('world-zone')).toHaveText(text['text.place.home.name']);
 await walkTo(page,18.5,1.5);
 const [jx,jy,jz]=home.anchors.journal.position;await aimAt(page,jx,jy,jz);await page.waitForTimeout(350);await frame(page,testInfo,'room-journal');
 await profileIdle(page,testInfo,'home-stationary');
 await aimAndUse(page,jx,jy,jz,text['text.world.object.homeJournal.scene']);await expect(page.getByTestId('story-panel')).toBeVisible();await closePanel(page);
 for(const key of ['room','entry','street']){const [x,,z]=home.anchors[key].position;await walkTo(page,x,z);}
 // The square is a short optional branch from the same continuous street.
 await walkTo(page,18.35,7.5);await walkTo(page,12.55,7.5);await walkTo(page,12.55,5.0);
 await expect(page.getByTestId('world-zone')).toHaveText(text['text.place.square.name']);
 await aimAt(page,12.0,1.5,3.0);await frame(page,testInfo,'village-square-houses');
 // Walk into the open forecourt rather than activating props from the street.
 await walkTo(page,12.55,3.7);await expect(page.getByTestId('world-zone')).toHaveText(text['text.place.square.name']);
 await aimAt(page,12.0,1.25,1.95);await frame(page,testInfo,'village-forecourt');
 const lamp=village.anchors.villageLamp.position;
 await expect(canvas).toHaveAttribute('data-village-lamp','off');
 await aimAndUse(page,...lamp,text['text.world.object.villageLamp.scene']);
 const fixture=page.getByTestId('portable-lamp'),dialogue=page.getByRole('dialog',{name:text['text.village.lamp.dialog']});
 await expect(dialogue).toBeVisible();await expect(page.getByTestId('portableLamp-caption')).toBeFocused();await expect(fixture).toHaveAttribute('data-lit','false');
 const button=id=>fixture.getByTestId('portable-'+id),point=id=>button('point-'+id);
 const measure=async(red,black,expected)=>{
  await button('clear').click();await point(red).click();await point(black).click();
  await expect(button('volts')).toHaveText(expected+' В');await button('record').click();
 };
 // The identical physical fixture is inspected, de-energized, repaired and
 // retested, not solved via a hidden answer switch or a campaign mutation.
 await button('power').click();await expect(fixture).toHaveAttribute('data-lit','false');
 await button('seat').click();await expect(button('feedback')).toContainText(text['text.village.lamp.notice.safe']);
 await measure('feed','return','6,00'); // no mandatory drop record
 await frame(page,testInfo,'village-lamp-diagnosis');
 await button('power').click();await button('clear').click();await button('seat').click();
 await expect(button('feedback')).toContainText(text['text.village.lamp.notice.seated']);
 await button('power').click();await expect(fixture).toHaveAttribute('data-lit','true');
 await expect(fixture).toHaveAttribute('data-complete','true'); // completion precedes any after records
 await measure('load','return','6,00');await measure('feed','load','0,00');
 await expect(fixture).toHaveAttribute('data-complete','true');
 await button('close').click();await expect(dialogue).toHaveCount(0);await expect(page.getByTestId('diagnostic-panel')).toBeHidden();await expect(canvas).toBeFocused();await expect(canvas).toHaveAttribute('data-village-lamp','on');
 await frame(page,testInfo,'village-lamp-on');
 await aimAndUse(page,...lamp,text['text.world.object.villageLamp.scene']);
 await expect(fixture).toHaveAttribute('data-complete','true');
 await button('power').click();await expect(fixture).toHaveAttribute('data-lit','false');
 await button('close').click();await expect(canvas).toHaveAttribute('data-village-lamp','off');
 await walkTo(page,10.65,3.4);await aimAndUse(page,...village.anchors.villageExchange.position,text['text.world.object.villageExchange.scene']);
 const exchange=page.getByTestId('village-exchange');await expect(exchange).toBeVisible({timeout:15000});
 await expect(exchange).toContainText(text['text.world.object.villageExchange.line.read']);
 await expect(exchange.getByTestId('exchange-book-03')).toBeVisible();await exchange.getByTestId('exchange-book-06').click();
 await expect(exchange.getByTestId('course-material')).toHaveAttribute('data-module-id','06');
 await expect(exchange.getByTestId('course-source-text')).toBeVisible({timeout:15000});
 await frame(page,testInfo,'village-exchange-book');
 await exchange.getByTestId('course-mark-read').click();await expect(exchange.getByTestId('course-mark-read')).toBeDisabled();
 await exchange.getByTestId('exchange-back').click();await expect(exchange.getByTestId('exchange-book-06')).toContainText(text['text.village.exchange.read']);
 await exchange.getByTestId('exchange-close').click();await expect(exchange).toHaveCount(0);await expect(canvas).toBeFocused();
 await aimAndUse(page,...village.anchors.villageMap.position,text['text.world.object.villageMap.scene']);
 const villageMap=await verifyMap(page);await expect(villageMap).toContainText(text['text.scene.route.mapSquare']);
 await page.keyboard.press('Escape');await expect(villageMap).toHaveCount(0);
 await expect(canvas).toBeFocused();await expect(page.locator('.status')).toContainText('0 XP');
 await walkTo(page,12.55,3.7);await walkTo(page,12.55,7.5);await walkTo(page,10,7.5);await walkTo(page,10,8.7);
 await aimAndUse(page,10,1.4,9.56,text['text.world.object.streetNotice.scene']);
 await expect(page.locator('.world-dialog')).toContainText(text['text.world.object.streetNotice.line.read']);
 await profileMovement(page,testInfo,'workshop-moving',async()=>{await walkTo(page,10,7.5);await walkTo(page,-2.8,7.5);await walkTo(page,-1.9,3.5);});
 await expect(page.getByTestId('world-zone')).toHaveText(text['text.place.box.name']);
 await expect(page.getByTestId('phase')).toHaveAttribute('data-phase','intro');
 await aimAt(page,master.x,master.focusY,master.z);await frame(page,testInfo,'master-wardrobe-before-dialogue');
 await aimAndUse(page,master.x,master.markerY,master.z,text['text.npc.master.scene']);
 await expect(page.getByTestId('phase')).toHaveAttribute('data-phase','diagnose');
 await expect(page.getByTestId('client-card')).toHaveAttribute('data-order-uid','order.0001');
 await expect(page.locator('.world-dialog')).toContainText('Снимай куртку');
 await expect(canvas).toHaveAttribute('data-spawn','arrival'); // still the same camera/continuous route.
 await expect(page.locator('.status')).toContainText('0 XP');
 await frame(page,testInfo,'first-master-conversation');
 await profileIdle(page,testInfo,'workshop-initial');
 await walkTo(page,-1.9,-1.8);await aimAt(page,-3.23,1.1,-2.45);await page.waitForTimeout(350);await frame(page,testInfo,'workbench-glb');
 expect(errors).toEqual([]);
});
test.describe('mobile visual baseline',()=>{
 test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
 test('actual local workbench assets load in mobile renderer',async({page},testInfo)=>{
  const errors=watchErrors(page);await installIdleProfile(page);await page.goto('/');await ready(page);
  await mobileArrivalFlow(page,{onArrival:async()=>{
   await frame(page,testInfo,'mobile-arrival');
   await page.getByTestId('touch-use').tap();const map=await verifyMap(page);
   await expect(map.getByRole('heading',{name:text['text.world.orientation.open']})).toBeInViewport({ratio:.9});
   await frame(page,testInfo,'mobile-orientation-panel');
   await map.getByTestId('orientation-close').tap();await expect(map).toHaveCount(0);
   await expect(page.getByTestId('phase')).toHaveAttribute('data-phase','intro');
   await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
    await openPanel(page);await expect(page.getByRole('button',{name:'Принять первый заказ',exact:true})).toHaveCount(0);await expect(page.getByTestId('arrival-travel-workshop')).toHaveClass('secondary');await closePanel(page);
  },onWorkshop:async()=>{await ready(page);await frame(page,testInfo,'mobile-workbench');await profileIdle(page,testInfo,'mobile-initial');}});
  await frame(page,testInfo,'mobile-touch-movement');expect(errors).toEqual([]);
 });
});
