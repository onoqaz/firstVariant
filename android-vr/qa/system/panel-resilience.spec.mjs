import {test,expect} from '@playwright/test';
import {playerSlots,watchErrors} from '../family/support.mjs';
import {aimAtFast,walkToFast} from '../family/spatial.mjs';

test('Lazy panel recovery: actual E interaction, unavailable chunk, preserved career and reopening',async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=watchErrors(page),id=name=>page.getByTestId(name),canvas=id('workshop-canvas');
 const routePath=/\/assets\/PurchasePanel-[^/]+\.js(?:\?.*)?$/;
 let blocked=0;
 await page.route(routePath,route=>{blocked++;return route.abort('failed');});
 await page.goto('/');await expect(canvas).toHaveAttribute('data-ready','true');
 const goBuyer=async()=>{
  const spawn=await canvas.getAttribute('data-spawn');
  const points=spawn==='arrival'?[[21.85,7.5],[13.7,7.5],[9.9,7.5],[-2.8,7.5],[-4.8,7.35],[-4.8,8.18]]:[[-2.8,7.35],[-4.8,7.35],[-4.8,8.18]];
  for(const [x,z] of points)await walkToFast(page,x,z);
 };
 const buyer=async()=>{await aimAtFast(page,-5,1.83,9.45);await expect(page.locator('.scene-help')).toContainText('Покупатель · осмотр');await canvas.focus();await page.keyboard.press('e');};
 const progress=async()=>{const [raw]=await playerSlots(page);const s=raw?JSON.parse(raw):{};return [s.xp??0,s.cash??0,s.completed??[]];};
 const journal=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
 await goBuyer();const before=await progress();await buyer();
 await expect(id('panel-error')).toBeVisible();expect(blocked).toBeGreaterThan(0);
 await expect(canvas).toHaveAttribute('data-ready','true');
 await expect.poll(async()=> (await journal()).some(e=>e.name==='panel-error'&&e.detail?.tab==='purchaseVisit'&&e.detail?.reason==='chunk-load')).toBeTruthy();
 await testInfo.attach('panel-chunk-fallback',{body:await page.screenshot(),contentType:'image/png'});
 await id('panel-error-dismiss').click();await expect(id('diagnostic-panel')).toBeHidden();expect(await progress()).toEqual(before);
 await buyer();await expect(id('panel-error')).toBeVisible();
 await page.unroute(routePath);
 await Promise.all([page.waitForNavigation(),id('panel-error-reload').click()]);await expect(canvas).toHaveAttribute('data-ready','true');expect(await progress()).toEqual(before);
 await goBuyer();await buyer();await expect(id('purchase-locked')).toBeVisible();
 await expect.poll(async()=> (await journal()).some(e=>e.name==='panel-ready'&&e.detail?.tab==='purchaseVisit')).toBeTruthy();
 await id('panel-close').click();await expect(id('diagnostic-panel')).toBeHidden();expect(await progress()).toEqual(before);
 // An aborted dynamic import is deliberately introduced above; never ignore an unrelated exception.
 expect(errors.filter(e=>!/dynamically imported module|importing a module script|loading chunk|chunkloaderror|unable to preload css|failed to load module script/i.test(e))).toEqual([]);
});
