import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,closePanel,openPanel} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';
import {aimAndUseTouch} from './spatial.mjs';
const service=JSON.parse(readFileSync(new URL('../../game/src/data/vehicleProfiles.json',import.meta.url),'utf8')).serviceAnchors.fuse;
const SCENARIO=scenarioRef('light','L1-004');
test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
test('L1-004: fuse physical box, premature replacement trips, isolated branch repair without required records',async({page},testInfo)=>{
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,SCENARIO),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 const press=async id=>page.getByTestId(id).tap({timeout:15000}),short=id=>press('short-'+id),fuse=id=>press('fuse-'+id);
 const popup=page.getByRole('dialog',{name:service.dialog}),message=page.getByTestId('message');
 const canvas=page.getByTestId('workshop-canvas'),lamp=async on=>{await expect(page.getByTestId('right-headlamp-status')).toHaveAttribute('class',on?'on':'');await expect(canvas).toHaveAttribute('data-right-headlamp',on?'on':'off');};
 const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 await expect(page.getByTestId('fuse-world-info')).toBeVisible();await expect(page.getByTestId('order-checklist')).toHaveCount(0);
 await expect(page.getByRole('button',{name:'Разрыв в F1',exact:true})).toHaveCount(0);
 await press('order-scheme-open');await expect(page.getByTestId('short-map')).toBeVisible();
 await short('link-junction');await short('link-front');await expect(page.getByTestId('short-sheet-title')).toContainText('Лист 3');
 await expect(page.getByTestId('short-connector-load')).toHaveCount(0);await expect(page.getByTestId('short-record')).toHaveCount(0);
 await page.getByRole('button',{name:'Вернуться к заказу',exact:true}).tap();await closePanel(page);
 const open=async()=>{await aimAndUseTouch(page,...service.position,service.label);await expect(popup).toBeVisible();};
 const close=async()=>{await popup.getByRole('button',{name:'Вернуться к машине',exact:true}).tap({timeout:15000});await expect(popup).toHaveCount(0);};
 await open();await expect(page.getByTestId('short-sheet-title')).toContainText('Лист 1'); // reference browsing did not change physical work
 await fuse('load');await lamp(false);await short('remove-fuse');await expect(message).toContainText('Выключи фары');
 await fuse('load');await fuse('power');await short('remove-fuse');await phase('Ремонт');
 await short('fuse-larger');await expect(message).toContainText('Нельзя повышать');
 // A safe nominal replacement alone is not proof of repair: it can actually trip.
 await short('fuse-specified');await phase('Контроль результата');await fuse('finish');await expect(message).toContainText('включи фары');
 await fuse('power');await fuse('load');await lamp(false);await expect(page.getByTestId('fuse-result')).toContainText('снова сработал');
 await fuse('finish');await expect(message).toContainText('не выдержал');await phase('Контроль результата');await frame('fuse-trips-again');
 await fuse('retry');await phase('Диагностика');await expect(page.locator('.status')).toContainText('0 XP');
 // Locate on the actual isolated branch schematic: one live reading, no journal
 // completion flags or diagnosis button. All repair actions use this close-up.
 await fuse('power');await short('remove-fuse');await short('link-junction');await short('link-side');
 await short('connector-source');await short('connector-load');await short('connector-split');
 await short('probe-down');await short('probe-ground');await expect(page.getByTestId('short-reading')).toContainText('0.30 Ω');
 await short('clear');await short('select-down');await short('remove-section');
 await short('part-bare');await expect(message).toContainText('не соответствует');
 await short('part-shielded');await short('mount');
 await short('probe-down');await short('probe-ground');await expect(page.getByTestId('short-reading')).toContainText('OL');
 await short('clear');await expect(page.getByTestId('short-records').locator('li')).toHaveCount(0);
 await short('connector-split');await short('connector-load');await short('connector-source');
 await short('link-junction');await short('link-power');await short('fuse-specified');await phase('Контроль результата');
 await fuse('power');await fuse('load');await lamp(true);await frame('fuse-restored-light');
 await fuse('finish');await phase('Заказ выдан');await close();await openPanel(page);await debugDone(page,order.uid,normal);
 expect(errors).toEqual([]);
});
