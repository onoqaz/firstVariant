import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {watchErrors,playerSlots,openPanel} from '../family/support.mjs';
import {acceptFirstOrder} from '../family/spatial.mjs';
import {openCar,sandboxReady as ready,debugSandboxCase as debugCase,sandboxControls as controls} from './sandboxSupport.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
test('Whole vehicle focused: genuine normal award and isolated mechanical diagnosis',async({page},testInfo)=>{
 test.setTimeout(240000);page.setDefaultTimeout(15000);const errors=watchErrors(page),{id,tap,state,message}=controls(page);
 // One genuine early order, rather than reopening all six previous cases.
 await ready(page);await acceptFirstOrder(page,{touch:true});await openCar(page,true,'Не заводится',async()=>testInfo.attach('canonical-parked-vaz',{body:await page.screenshot(),contentType:'image/png'}));
 await tap('sandbox-start');await state('noCrank');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-zone-starting');await tap('sandbox-battery-detach');
 await tap('sandbox-charger-plus');await tap('sandbox-charger-minus');await tap('sandbox-charger-cycle');await tap('sandbox-charger-remove-red');await tap('sandbox-charger-remove-black');await tap('sandbox-battery-reconnect');await tap('sandbox-power');await tap('sandbox-start');await state('running');
 await tap('sandbox-finish');await expect(id('sandbox-done')).toBeVisible();
 await expect.poll(async()=>{const slots=await playerSlots(page);const s=slots[0]&&JSON.parse(slots[0]);return s&&{xp:s.xp,cash:s.cash,done:s.sandbox?.done,index:s.sandbox?.index};}).toEqual({xp:100,cash:1500,done:true,index:0});
 // Advance through the actual UI, preserving a real partially dismantled second car.
 await tap('sandbox-next');await tap('sandbox-start');await state('cranking');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-zone-ignition');await tap('sandbox-ignition-remove-coil');
 const read=async()=>JSON.parse((await playerSlots(page))[0]);
 await expect.poll(async()=>{const s=await read();return {index:s.sandbox.index,uid:typeof s.sandbox.caseUid,xp:s.xp,isolated:s.sandbox.isolated};}).toEqual({index:1,uid:'string',xp:100,isolated:true});
 const genuine=await read(),uid=genuine.sandbox.caseUid,legacy=JSON.parse(JSON.stringify(genuine));delete legacy.sandbox.caseUid;
 await tap('panel-close');await openPanel(page);
 const upload=page.getByLabel('Загрузить сохранение',{exact:true}),saveStatus=id('save-status');
 const importState=async(name,value)=>{
  page.once('dialog',dialog=>dialog.accept());
  await upload.setInputFiles({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(value))});
  await expect(saveStatus).toContainText('Сохранено');
  await expect.poll(async()=>{const s=await read();return {sandbox:s.sandbox,xp:s.xp,cash:s.cash};}).toEqual({sandbox:genuine.sandbox,xp:100,cash:1500});
 };
 await importState('legacy-v1.json',legacy);
 // Old numerical projection may differ after reordering the current catalog.
 await importState('stale-position.json',{...genuine,sandbox:{...genuine.sandbox,index:0}});
 const beforeInvalid=await playerSlots(page);
 await upload.setInputFiles({name:'unknown-uid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...genuine,sandbox:{...genuine.sandbox,caseUid:'sandbox.unknown'}}))});
 await expect(saveStatus).toContainText('Файл не является');expect(await playerSlots(page)).toEqual(beforeInvalid);
 await page.reload();await expect(id('workshop-canvas')).toHaveAttribute('data-ready','true');await openCar(page,true);
 await tap('sandbox-zone-ignition');await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-ohm');await tap('lab-diagram-ignitionBenchA');await tap('lab-diagram-ignitionBenchB');await expect(id('lab-meter-reading')).toHaveText('OL');
 await testInfo.attach('legacy-case-same-physical-part',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-ignition-replacement');await tap('sandbox-ignition-install');await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-finish');
 await expect.poll(async()=>{const s=await read();return {xp:s.xp,cash:s.cash,uid:s.sandbox.caseUid,index:s.sandbox.index,done:s.sandbox.done};}).toEqual({xp:200,cash:3000,uid,index:1,done:true});
 const normal=await playerSlots(page);
 // Direct ephemeral fixture uses the same physical world entry and reducer;
 // actual normal slots must remain byte-for-byte unchanged.
 await debugCase(page,6);await tap('sandbox-start');await state('rough');
 await tap('sandbox-zone-air');await tap('sandbox-air');await message('воздух поступает ко всем');await tap('sandbox-air-cylinder-4');await message('100%');
 await tap('sandbox-zone-fuel');await tap('sandbox-fuel');await message('подача топлива присутствует');
 await tap('sandbox-zone-ignition');await tap('sandbox-spark-4');await message('разряд в модели есть');
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression');await message('различаются');await tap('sandbox-compression-cylinder-1');await message('100%');await tap('sandbox-compression-cylinder-4');await message('45%');
 await tap('sandbox-finish');await message('Жалоба клиента осталась');await state('rough');
 await tap('sandbox-valve-cover');await message('Останови двигатель');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-valve-cover');
 await tap('bag-open-panel');await tap('bag-feeler');await expect(id('sandbox-vehicle')).toBeVisible();await tap('sandbox-zone-mechanical');await tap('sandbox-valve-cylinder-4');await tap('sandbox-valve-gauge-2');await tap('sandbox-valve-insert');await message('Щуп не проходит');
 // One adjustment is insufficient; the next running observation stays rough.
 await tap('sandbox-valve-plus');await tap('sandbox-valve-cover');await tap('sandbox-power');await tap('sandbox-start');await state('rough');await tap('sandbox-compression-cylinder-4');await message('65%');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-valve-cover');await tap('sandbox-valve-cylinder-4');await tap('sandbox-valve-plus');await tap('sandbox-valve-gauge-2');await tap('sandbox-valve-insert');await message('лёгким сопротивлением');
 await testInfo.attach('mechanical-gauge-actual-touch',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-valve-cover');await message('Сначала вынь щуп');await tap('sandbox-valve-insert');await message('Щуп вынут');await tap('sandbox-valve-cover');await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-compression-cylinder-4');await message('100%');
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');await expect.poll(()=>page.evaluate(()=>window.contactDebug.status())).toMatchObject({activity:'sandbox',sandboxIndex:6,sandboxDone:true,xp:0,cash:0});
 await expect(id('sandbox-next')).toBeVisible();expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
test('Whole vehicle focused: separate spark, air, fuel and compression',async({page},testInfo)=>{
 test.setTimeout(100000);page.setDefaultTimeout(15000);const errors=watchErrors(page),{id,tap,state,message}=controls(page);
 await debugCase(page,4);const normal=await playerSlots(page);await tap('sandbox-start');await state('rough');
 await tap('sandbox-zone-air');await tap('sandbox-air-cylinder-2');await message('100%');
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression-cylinder-2');await message('100%');
 await tap('sandbox-zone-fuel');await tap('sandbox-fuel');await message('подача топлива присутствует');
 await tap('sandbox-zone-ignition');await tap('sandbox-spark-2');await message('устойчивого разряда в модели нет');await tap('sandbox-spark-1');await message('разряд в модели есть');
 await testInfo.attach('direct-spark-observation',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-secondary-lead-2');await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-ohm');await tap('lab-diagram-secondaryLeadA');await tap('lab-diagram-secondaryLeadB');await expect(id('lab-meter-reading')).toHaveText('OL');await tap('lab-mode-off');
 await tap('sandbox-zone-ignition');await tap('sandbox-secondary-replacement');await tap('sandbox-secondary-install');await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-spark-2');await message('разряд в модели есть');
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');await expect.poll(()=>page.evaluate(()=>window.contactDebug.status())).toMatchObject({activity:'sandbox',sandboxIndex:4,sandboxDone:true,xp:0,cash:0});
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle focused: second model and compound no-start',async({page},testInfo)=>{
 test.setTimeout(130000);page.setDefaultTimeout(15000);
 const errors=watchErrors(page),{id,tap,state,message}=controls(page);
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const uid='vehicle.model.vaz-21011',index=data.cases.findIndex(c=>c.uid==='sandbox.vaz21011.noStart.batteryCoil');
 expect(index).toBeGreaterThan(33);
 await debugCase(page,index,'Не заводится',uid,async()=>testInfo.attach('vaz-21011-in-world',{body:await page.screenshot(),contentType:'image/png'}));
 const slots=await playerSlots(page);
 const passport=id('vehicle-passport');await expect(passport).toHaveAttribute('data-model-uid',uid);
 await passport.locator('summary').tap();await expect(passport).toContainText('79 × 66 мм');await expect(passport).toContainText('МКПП 4 ступени');await expect(passport).toContainText('Контактное зажигание');
 await testInfo.attach('vaz-21011-passport',{body:await page.screenshot(),contentType:'image/png'});await passport.locator('summary').tap();
 // First physical fault prevents crank; a second independent fault survives the repair.
 await tap('sandbox-start');await state('noCrank');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-zone-starting');await tap('sandbox-battery-detach');
 await tap('sandbox-charger-plus');await tap('sandbox-charger-minus');await tap('sandbox-charger-cycle');await tap('sandbox-charger-remove-red');await tap('sandbox-charger-remove-black');await tap('sandbox-battery-reconnect');await tap('sandbox-power');await tap('sandbox-start');await state('cranking');
 await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await tap('sandbox-zone-fuel');await tap('sandbox-fuel');await message('подача топлива присутствует');await tap('sandbox-zone-mechanical');await tap('sandbox-compression-cylinder-1');await message('100%');await tap('sandbox-zone-ignition');await tap('sandbox-spark-1');await message('устойчивого разряда в модели нет');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-ignition-remove-coil');await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-ohm');await tap('lab-diagram-ignitionBenchA');await tap('lab-diagram-ignitionBenchB');await expect(id('lab-meter-reading')).toHaveText('OL');
 await testInfo.attach('vaz-21011-independent-coil-test',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-ignition-replacement');await tap('sandbox-ignition-install');await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');await expect.poll(()=>page.evaluate(()=>window.contactDebug.status())).toMatchObject({activity:'sandbox',sandboxIndex:index,sandboxDone:true,xp:0,cash:0});expect(await playerSlots(page)).toEqual(slots);expect(errors).toEqual([]);
});

test('Whole vehicle focused: RP central injection independent repair',async({page},testInfo)=>{
 test.setTimeout(130000);page.setDefaultTimeout(15000);
 const errors=watchErrors(page),{id,tap,state,message}=controls(page);
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const uid='vehicle.model.vw-passat-b3-rp',index=data.cases.findIndex(c=>c.uid==='sandbox.passatB3.noStart.centralInjector');
 await debugCase(page,index,'Не заводится',uid,async()=>testInfo.attach('passat-world',{body:await page.screenshot(),contentType:'image/png'}));
 const slots=await playerSlots(page);
 await tap('sandbox-start');await state('cranking');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await tap('sandbox-zone-ignition');await expect(id('sandbox-ignition-cap')).toHaveCount(0);await tap('sandbox-spark-1');await message('разряд в модели есть');
 await tap('sandbox-zone-mechanical');await expect(id('sandbox-valve-cover')).toHaveCount(0);await tap('sandbox-compression-cylinder-1');await message('100%');
 await tap('sandbox-zone-air');await tap('sandbox-air-cylinder-1');await message('100%');
 await tap('sandbox-zone-fuel');await expect(id('sandbox-fuel-service')).toHaveCount(0);await tap('sandbox-fuel');await message('Подача к узлу впрыска есть');
 await tap('sandbox-start');await tap('sandbox-power');await tap('injector-cylinder-1');
 await tap('bag-open-panel');await expect(id('bag-feeler')).toHaveCount(0);await tap('bag-injector');await tap('injector-connect');await tap('injector-pulse');await expect(id('injector-reading')).toHaveAttribute('data-state','open');
 await testInfo.attach('passat-central-injector-test',{body:await page.screenshot(),contentType:'image/png'});
 await tap('injector-detach');await tap('injector-reconnect');await tap('sandbox-power');await tap('sandbox-start');await state('cranking');
 await tap('sandbox-start');await tap('sandbox-power');await tap('injector-cylinder-1');await tap('injector-replace');await tap('sandbox-power');await tap('sandbox-start');await state('running');
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(slots);expect(errors).toEqual([]);
});

test('Whole vehicle focused: RP rpm path independent from spark',async({page},testInfo)=>{
 test.setTimeout(140000);page.setDefaultTimeout(15000);
 const errors=watchErrors(page),{id,tap,state,message}=controls(page);
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const uid='vehicle.model.vw-passat-b3-rp',index=data.cases.findIndex(c=>c.uid==='sandbox.passatB3.noStart.rpmPath');
 await debugCase(page,index,'Не заводится',uid,async()=>{
  await expect(id('hud-load-switch')).toHaveCount(0);
  await expect(id('sandbox-world-status')).toHaveAttribute('data-state','stopped');
  await testInfo.attach('rp-context-hud',{body:await page.screenshot(),contentType:'image/png'});
 });
 const slots=await playerSlots(page);
 await tap('sandbox-start');await state('cranking');
 await tap('sandbox-zone-ignition');await tap('sandbox-spark-1');await message('разряд в модели есть');
 await tap('sandbox-zone-fuel');await tap('sandbox-fuel');await message('Подача к узлу впрыска есть');
 // Isolated central injector is healthy; replacing it would not restore missing RPM.
 await tap('sandbox-start');await tap('sandbox-power');await tap('injector-cylinder-1');await tap('bag-open-panel');await tap('bag-injector');await tap('injector-connect');await tap('injector-pulse');await expect(id('injector-reading')).toHaveAttribute('data-state','click');await tap('injector-detach');await tap('injector-reconnect');
 await tap('sandbox-power');await tap('sandbox-start');await state('cranking');
 await tap('sandbox-zone-ignition');await tap('bag-open-panel');await tap('bag-ckp-scope');await tap('ckp-point-sensor');await tap('ckp-point-ecu');
 const samples=async lead=>(await id('ckp-trace-'+lead).getAttribute('d')).match(/\d+\.\d+ \d+\.\d+/g).map(x=>x.split(' ')[1]);
 expect(new Set(await samples('A')).size).toBeGreaterThan(1);expect(new Set(await samples('B')).size).toBe(1);
 await testInfo.attach('rp-source-vs-ecu',{body:await page.screenshot(),contentType:'image/png'});
 await tap('ckp-remove-harness');await message('Останови двигатель');await tap('sandbox-start');await tap('ckp-clear');await tap('sandbox-power');await tap('ckp-remove-harness');await tap('ckp-reinstall');await tap('sandbox-power');await tap('sandbox-start');await state('cranking');
 await tap('sandbox-start');await tap('sandbox-power');await tap('ckp-remove-harness');await tap('ckp-replace');await tap('sandbox-power');await tap('sandbox-start');await state('running');
 await tap('ckp-point-sensor');await tap('ckp-point-ecu');expect(await id('ckp-trace-A').getAttribute('d')).toEqual(await id('ckp-trace-B').getAttribute('d'));
 await testInfo.attach('rp-rpm-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('ckp-clear');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(slots);expect(errors).toEqual([]);
});
