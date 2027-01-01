import {test,expect} from '@playwright/test';
import {openPanel,playerSlots,watchErrors} from '../family/support.mjs';
import {debugSandboxCase} from './sandboxSupport.mjs';

test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
// One parameterized interaction contract; seven actual independent contexts
// are declared in the budget (not disguised as one scenario).
const contexts=[
 ['order.0002',['harness-tester']],
 ['order.0019',['connector-extractor']],
 ['order.0036',['injector']],
 ['order.0037',['ke']],
 ['order.0038',['meter','mapped-scanner']],
 ['order.0039',['ckp-scope']]
];
test('Inventory template: real take and return for seven distinct tool contexts',async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=watchErrors(page),id=x=>page.getByTestId(x),tap=el=>el.tap({timeout:15000});
 await page.goto('/?debug=1');await expect(id('debug-session')).toBeVisible();const normal=await playerSlots(page);
 const show=async()=>{if(!await id('diagnostic-panel').isVisible())await openPanel(page);if(!await page.locator('.inventory').isVisible())await tap(id('bag-open-panel'));};
 const cycle=async key=>{
  await show();const row=id('bag-'+key);await expect(row).toHaveAttribute('aria-pressed','false');await expect(page.locator('.inventory-row').filter({has:row})).toHaveAttribute('data-tool-uid',/^tool\./);
  await tap(row);await expect(page.locator('.inventory')).toHaveCount(0);
  await show();await expect(row).toHaveAttribute('aria-pressed','true');await tap(row);await expect(page.locator('.inventory')).toHaveCount(0);
  await show();await expect(row).toHaveAttribute('aria-pressed','false');
  await tap(id('panel-close'));
 };
 for(const [uid,keys] of contexts){
  await page.evaluate(uid=>window.contactDebug.loadOrder(uid,'diagnose'),uid);
  await expect(id('workshop-canvas')).toHaveAttribute('data-ready','true');await openPanel(page);await expect(id('client-card')).toHaveAttribute('data-order-uid',uid);
  for(const key of keys)await cycle(key);
 }
 await debugSandboxCase(page,0,'Не заводится');
 for(const key of ['meter','feeler','tracer','strobe'])await cycle(key);
 await expect(id('sandbox-vehicle')).toBeVisible();
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
 await testInfo.attach('inventory-template-result',{body:await page.screenshot(),contentType:'image/png'});
});
