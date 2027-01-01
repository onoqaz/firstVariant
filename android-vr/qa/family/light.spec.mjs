import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,closePanel,openPanel,bagTool} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {aimAndUseTouch} from './spatial.mjs';
const service=JSON.parse(readFileSync(new URL('../../game/src/data/vehicleProfiles.json',import.meta.url),'utf8')).serviceAnchors.fuse;
const SCENARIO=scenarioRef('light','L1-004');
test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
test('L1-004: fuse physical box, premature replacement trips, isolated branch repair without required records',async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,SCENARIO),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-car-model','vehicle.model.vw-passat-b3-rp');await expect(page.getByTestId('vehicle-passport')).toBeVisible();
 const press=async id=>page.getByTestId(id).tap({timeout:15000}),short=id=>press('short-'+id),fuse=id=>press('fuse-'+id);
 const popup=page.getByRole('dialog',{name:service.dialog}),message=page.getByTestId('message');
 const canvas=page.getByTestId('workshop-canvas'),lamp=async on=>{await expect(page.getByTestId('right-headlamp-status')).toHaveAttribute('class',on?'on':'');await expect(canvas).toHaveAttribute('data-right-headlamp',on?'on':'off');};
 const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 await expect(page.getByTestId('fuse-world-info')).toBeVisible();await expect(page.getByTestId('order-checklist')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Разрыв в F1',exact:true})).toHaveCount(0);
 await press('order-scheme-open');await expect(page.getByTestId('vehicle-system-reference')).toBeVisible();await expect(page.getByTestId('short-map')).toBeVisible();
 await short('link-junction');await short('link-front');await expect(page.getByTestId('short-sheet-title')).toContainText('Лист 3');
 await expect(page.getByTestId('short-connector-load')).toHaveCount(0);await expect(page.getByTestId('short-record')).toHaveCount(0);
 await page.getByRole('button',{name:'Вернуться к заказу',exact:true}).tap();await closePanel(page);
 const open=async()=>{await aimAndUseTouch(page,...service.position,service.label);await expect(popup).toBeVisible();};
 const toOrder=()=>fuse('back-order'),issue=()=>press('order-issue'),reopen=async()=>{await closePanel(page);await open();};
 await open();await expect(page.getByTestId('short-sheet-title')).toContainText('Лист 1'); // reference browsing did not change physical work
 await fuse('load');await lamp(false);await short('remove-fuse');await expect(message).toContainText('Выключи фары');
 await fuse('load');await fuse('power');await short('remove-fuse');await phase('Ремонт');
 await short('probe-fuseA');await expect(message).toContainText('сумке');await bagTool(page,'meter',{touch:true});await short('meter-ohm');await short('probe-fuseA');await short('probe-fuseB');await expect(page.getByTestId('short-meter-reading')).toContainText('OL');await frame('removed-fuse-ohm');await short('fuse-clear');
 await short('fuse-larger');await expect(message).toContainText('Нельзя повышать');
 // A safe nominal replacement alone is not proof of repair: it can actually trip.
 await short('fuse-specified');await phase('Контроль результата');await toOrder();await issue();await expect(message).toContainText('включи фары');await reopen();
 await fuse('power');await fuse('load');await lamp(false);await expect(page.getByTestId('fuse-result')).toContainText('снова сработал');
 await toOrder();await issue();await expect(message).toContainText('не выдержал');await phase('Контроль результата');await frame('fuse-trips-again');
 await expect(page.locator('.status')).toContainText('0 XP');await reopen();await fuse('load');
 // Locate on the actual isolated branch schematic: one live reading, no journal
 // completion flags or diagnosis button. All repair actions use this close-up.
 await fuse('power');await short('remove-fuse');await short('probe-fuseA');await short('probe-fuseB');await expect(page.getByTestId('short-meter-reading')).toContainText('OL');await short('fuse-clear');
 // Safe but unnecessary section replacement must not lock the next repair.
 await short('link-front');await short('connector-source');await short('connector-load');await short('connector-split');await short('select-up');await short('part-shielded');await short('connector-split');await short('connector-load');await short('connector-source');
 await short('link-side');
 await short('connector-source');await short('connector-load');await short('connector-split');
 await short('probe-down');await short('probe-ground');await expect(page.getByTestId('short-reading')).toContainText('0.30 Ω');
 await short('clear');await short('select-down');await expect(page.getByTestId('short-remove-section')).toHaveCount(0);
 await short('part-bare');await expect(message).toContainText('не соответствует');
 await short('part-shielded');await expect(page.getByTestId('short-mount')).toHaveCount(0);
 await short('probe-down');await short('probe-ground');await expect(page.getByTestId('short-reading')).toContainText('OL');
 await short('clear');await expect(page.getByTestId('short-records').locator('li')).toHaveCount(0);
 await short('connector-split');await short('connector-load');await short('connector-source');
 await short('link-junction');await short('link-power');await short('fuse-specified');await phase('Контроль результата');
 await fuse('power');await fuse('load');await lamp(true);await frame('fuse-restored-light');
 await toOrder();await issue();await phase('Заказ выдан');await debugDone(page,order.uid,normal);
 expect(errors).toEqual([]);
});
