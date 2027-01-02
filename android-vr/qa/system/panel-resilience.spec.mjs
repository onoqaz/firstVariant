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

test('Lazy sandbox recovery: cold chunk, actual E, preserved progress and real repair',async({page},testInfo)=>{
 test.setTimeout(240000);page.setDefaultTimeout(15000);
 const {approachCar,sandboxControls}=await import('./sandboxSupport.mjs');
 const {acceptFirstOrder}=await import('../family/spatial.mjs');
 const errors=watchErrors(page),{id,state}=sandboxControls(page),tap=n=>id(n).click(),canvas=id('workshop-canvas');
 const routePath=/\/assets\/SandboxVehicle-[^/]+\.js(?:\?.*)?$/;
 let requested=0,blocked=0;
 page.on('request',request=>{if(routePath.test(request.url()))requested++;});
 await page.route(routePath,route=>{blocked++;return route.abort('failed');});
 await page.goto('/');await expect(canvas).toHaveAttribute('data-ready','true');expect(requested).toBe(0);
 await acceptFirstOrder(page,{touch:false,openAfter:false});const {title,anchor}=await approachCar(page,false);
 expect(requested).toBe(0);
 const use=async()=>{await aimAtFast(page,anchor.x,anchor.y,anchor.z);await expect(page.locator('.scene-help')).toContainText(title);await canvas.focus();const began=performance.now();await page.keyboard.press('e');return began;};
 const progress=async()=>{const [raw]=await playerSlots(page),s=raw?JSON.parse(raw):{};return [s.xp??0,s.cash??0,s.completed??[]];};
 const journal=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
 const before=await progress();await use();
 await expect(id('panel-error')).toBeVisible();expect(blocked).toBeGreaterThan(0);await expect(canvas).toHaveAttribute('data-ready','true');await expect(id('sandboxDrive-caption')).toBeFocused();
 await expect.poll(async()=> (await journal()).some(e=>e.name==='panel-error'&&e.detail?.tab==='sandboxDrive'&&e.detail?.reason==='chunk-load')).toBeTruthy();
 await testInfo.attach('sandbox-chunk-fallback',{body:await page.screenshot(),contentType:'image/png'});
 await id('panel-error-dismiss').click();await expect(id('diagnostic-panel')).toBeHidden();expect(await progress()).toEqual(before);
 await use();await expect(id('panel-error')).toBeVisible();await page.unroute(routePath);requested=0;
 await Promise.all([page.waitForNavigation(),id('panel-error-reload').click()]);await expect(canvas).toHaveAttribute('data-ready','true');expect(await progress()).toEqual(before);expect(requested).toBe(0);
 await approachCar(page,false);const began=await use();await expect(id('sandbox-vehicle')).toBeVisible();const elapsed=Math.round(performance.now()-began);
 await expect(id('sandboxDrive-caption')).toBeFocused();await expect(id('sandbox-complaint')).toHaveText('Не заводится');expect(requested).toBeGreaterThan(0);
 await expect.poll(async()=> (await journal()).some(e=>e.name==='panel-ready'&&e.detail?.tab==='sandboxDrive')).toBeTruthy();const ready=(await journal()).filter(e=>e.name==='panel-ready'&&e.detail?.tab==='sandboxDrive').at(-1);
 console.log('Sandbox first playable: '+elapsed+' ms after E; panel-ready '+ready.detail.delayMs+' ms after opening');
 await testInfo.attach('sandbox-loaded-after-reload',{body:await page.screenshot(),contentType:'image/png'});
 // Real normal repair after missing-chunk recovery, no debug or bypass.
 await tap('sandbox-start');await state('noCrank');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-zone-starting');await tap('sandbox-battery-detach');
 await tap('sandbox-charger-plus');await tap('sandbox-charger-minus');await tap('sandbox-charger-cycle');await tap('sandbox-charger-remove-red');await tap('sandbox-charger-remove-black');await tap('sandbox-battery-reconnect');await tap('sandbox-power');await tap('sandbox-start');await state('running');
 await tap('sandbox-finish');await expect(id('sandbox-done')).toBeVisible();
 await expect.poll(progress).toEqual([before[0]+100,before[1]+1500,before[2]]);
 await id('panel-close').click();await expect(id('diagnostic-panel')).toBeHidden();
 expect(errors.filter(e=>!/dynamically imported module|importing a module script|loading chunk|chunkloaderror|unable to preload css|failed to load module script/i.test(e))).toEqual([]);
});
