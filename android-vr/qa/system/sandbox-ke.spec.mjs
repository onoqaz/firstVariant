import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {watchErrors,playerSlots} from '../family/support.mjs';
import {debugSandboxCase,sandboxControls} from './sandboxSupport.mjs';
test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
test('Mercedes W201 KE: cold start, hot pressure loss and independent repair',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const index=data.cases.findIndex(row=>row.uid==='sandbox.w201.hotStart.retention');
 await debugSandboxCase(page,index,'На горячую не заводится','vehicle.model.mb-w201-190e');const normal=await playerSlots(page);
 await tap('sandbox-zone-fuel');await expect(id('sandbox-ke-service')).toBeVisible();await expect(id('sandbox-mono-service')).toHaveCount(0);await expect(id('sandbox-fuel-service')).toHaveCount(0);
 await tap('bag-open-panel');await expect(id('bag-injector')).toHaveCount(0);await expect(id('bag-strobe')).toHaveCount(0);await tap('bag-ke');
 const reading=async n=>expect(id('ke-reading')).toContainText(String(n));
 const start=async mode=>{await tap('sandbox-start');await state(mode);};
 const gauge=()=>tap('ke-gauge-connect');
 await gauge();await reading(12);await start('cranking');await reading(12);await testInfo.attach('w201-hot-no-start',{body:await page.screenshot(),contentType:'image/png'});
 // Spark and compression coexist with a no-start; no contact breaker or carb UI.
 await tap('sandbox-zone-ignition');await tap('sandbox-spark-1');await message('разряд в модели есть');await expect(id('sandbox-ignition-cap')).toHaveCount(0);
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression-cylinder-1');await message('100%');await tap('sandbox-zone-fuel');
 await start('stopped');await tap('ke-cool');await start('running');await reading(100);await tap('ke-warm');await state('running');
 await start('stopped');await reading(72);await tap('ke-soak');await reading(12);
 await gauge();await tap('sandbox-power');await tap('ke-part-checkValve');await gauge();await reading(61);
 await gauge();await tap('ke-replace');await tap('sandbox-power');
 // Replacing the healthy check valve cannot restore retention; normal running supply remains.
 await start('running');await start('stopped');await tap('ke-soak');await start('cranking');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await start('stopped');await tap('sandbox-power');await tap('ke-part-accumulator');await gauge();await reading(12);await testInfo.attach('w201-removed-accumulator',{body:await page.screenshot(),contentType:'image/png'});
 await gauge();await tap('ke-replace');await tap('sandbox-power');await start('running');await start('stopped');await gauge();await tap('ke-soak');await reading(61);await testInfo.attach('w201-retention-restored',{body:await page.screenshot(),contentType:'image/png'});
 await start('running');await reading(100);await gauge();await tap('bag-open-panel');await tap('bag-ke');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Горячий пуск восстановлен');await expect(id('sandbox-done')).toContainText('без награды');
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
