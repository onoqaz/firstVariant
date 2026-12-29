import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {aimAt,aimAndUse,walkTo} from '../family/spatial.mjs';
import {watchErrors} from '../family/support.mjs';
import {installIdleProfile,profileIdle,profileMovement} from './idle-profile.mjs';
const source=rel=>JSON.parse(readFileSync(new URL('../../game/src/data/'+rel,import.meta.url),'utf8'));
const projection=source('workbenchProjection.json'),home=source('scenes/home.json'),text=source('text/ru.world.json');
const ready=async page=>{
 const canvas=page.getByTestId('workshop-canvas');
 await expect(canvas).toHaveAttribute('data-ready','true');
 await expect(canvas).toHaveAttribute('data-workbench-model-state','ready');
 await expect(canvas).toHaveAttribute('data-workbench-models',String(projection.imports.length));
 await expect(canvas).toHaveAttribute('data-workbench-props',String(projection.entities.length));
 return canvas;
};
const frame=async(page,testInfo,name)=>{const p=testInfo.outputPath(name+'.png');await page.screenshot({path:p});await testInfo.attach(name,{path:p,contentType:'image/png'});};
test('Compact world: actual GLB bench, continuous route, room journal, bus map and return to street',async({page},testInfo)=>{
 test.setTimeout(360000);
 const errors=watchErrors(page);await installIdleProfile(page);await page.goto('/');await ready(page);
 await profileIdle(page,testInfo,'workshop-initial',{drag:true});
 await profileMovement(page,testInfo,'workshop-moving',async()=>{await walkTo(page,-1.9,3.5);await walkTo(page,-1.9,-1.8);});
 await aimAt(page,-3.23,1.1,-2.45);await page.waitForTimeout(350);await frame(page,testInfo,'workbench-glb');
 await walkTo(page,-1.9,3.5);await walkTo(page,-2.8,7.5);await walkTo(page,9.9,7.5);
 await expect(page.getByTestId('world-zone')).toHaveText(text['text.place.street.name']);
 await walkTo(page,18.35,7.5);
 for(const key of ['street','entry','room']){const [x,,z]=home.anchors[key].position;await walkTo(page,x,z);}
 await expect(page.getByTestId('world-zone')).toHaveText(text['text.place.home.name']);
 await walkTo(page,18.5,1.5);
 const [jx,jy,jz]=home.anchors.journal.position;await aimAt(page,jx,jy,jz);await page.waitForTimeout(350);await frame(page,testInfo,'room-journal');
 await profileIdle(page,testInfo,'home-stationary');
 await aimAndUse(page,jx,jy,jz,text['text.world.object.homeJournal.scene']);
 await expect(page.getByTestId('story-panel')).toBeVisible();
 for(const key of ['room','entry','street']){const [x,,z]=home.anchors[key].position;await walkTo(page,x,z);}
 await walkTo(page,18.35,7.5);await walkTo(page,21.85,7.5);await walkTo(page,21.85,10.05);
 await aimAt(page,21.86,1.78,11.01);await page.waitForTimeout(350);await frame(page,testInfo,'bus-stop-map');
 await profileIdle(page,testInfo,'bus-stop');
 await aimAndUse(page,21.86,1.78,11.01,text['text.world.object.busStop.scene']);
 await expect(page.locator('.world-dialog')).toContainText(text['text.world.object.busStop.line.read']);
 await walkTo(page,21.85,7.5);await walkTo(page,10,7.5);await walkTo(page,10,8.7);
 await aimAndUse(page,10,1.4,9.56,text['text.world.object.streetNotice.scene']);
 await expect(page.locator('.world-dialog')).toContainText(text['text.world.object.streetNotice.line.read']);
 // The workshop-to-street route was physically traversed at the start.
 // No duplicate long unchanged corridor after proving the home exit.
 await expect(page.getByTestId('world-zone')).toHaveText(text['text.place.street.name']);
 await frame(page,testInfo,'returned-street');expect(errors).toEqual([]);
});
test.describe('mobile visual baseline',()=>{
 test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
 test('actual local workbench assets load in mobile renderer',async({page},testInfo)=>{
  const errors=watchErrors(page);await installIdleProfile(page);await page.goto('/');await ready(page);await frame(page,testInfo,'mobile-workbench');
  await profileIdle(page,testInfo,'mobile-initial');expect(errors).toEqual([]);
 });
});
