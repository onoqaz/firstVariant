import {test,expect} from '@playwright/test';
import {watchErrors,playerSlots} from '../family/support.mjs';
import {debugSandboxCase,sandboxControls,observeEngineAudio,audioObservation} from './sandboxSupport.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
test('Whole vehicle compression: equal low pressures, individual measurement and physical correction',async({page},testInfo)=>{
 test.setTimeout(240000);page.setDefaultTimeout(15000);
 const errors=watchErrors(page),c=sandboxControls(page),{tap,id,state,message}=c;
 await observeEngineAudio(page);await debugSandboxCase(page,33,'Не заводится');const normal=await playerSlots(page);
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression');await message('нужно, чтобы стартер');
 await expect(id('sandbox-sound')).toHaveAttribute('aria-pressed','false');
 await tap('sandbox-sound');await expect(id('sandbox-sound')).toHaveAttribute('aria-pressed','true');
 await tap('sandbox-start');await state('cranking');
 await expect.poll(async()=>{const a=await audioObservation(page);return a.started.at(-1)?.energy??0;}).toBeGreaterThan(.01);
 const crankSound=(await audioObservation(page)).started.at(-1);expect(crankSound.loop).toBe(true);expect(crankSound.duration).toBe(2);
 await tap('sandbox-compression');await message('100 / 100 / 100 / 100%');await message('не проверка давления по эталону');
 for(const cylinder of [1,2,3,4]){await tap('sandbox-compression-cylinder-'+cylinder);await message('давление сжатия от эталона модели 45%');}
 await id('sandbox-message').scrollIntoViewIfNeeded();await testInfo.attach('equal-but-low-compression',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-zone-air');await tap('sandbox-air');await message('воздух поступает ко всем');
 await tap('sandbox-zone-fuel');await tap('sandbox-fuel');await message('подача топлива присутствует');
 await tap('sandbox-zone-ignition');await tap('sandbox-spark-1');await message('разряд в модели есть');
 await tap('sandbox-start');await tap('bag-open-panel');await tap('bag-strobe');await tap('sandbox-strobe-lead-1');await tap('sandbox-strobe-aim');await tap('sandbox-start');await state('cranking');await expect(id('sandbox-strobe-reading')).toHaveText('+5° · до ВМТ');
 await tap('sandbox-start');await tap('sandbox-strobe-clear');await tap('bag-open-panel');await tap('bag-strobe');await tap('sandbox-power');await tap('sandbox-zone-ignition');
 await tap('sandbox-ignition-remove-coil');await tap('sandbox-ignition-replacement');await tap('sandbox-ignition-install');
 await tap('sandbox-power');await tap('sandbox-start');await state('cranking');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await tap('sandbox-zone-mechanical');await tap('sandbox-valve-cover');await message('Останови двигатель');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-valve-cover');await tap('bag-open-panel');await tap('bag-feeler');await tap('sandbox-zone-mechanical');
 async function adjust(cylinder){
  await tap('sandbox-valve-cylinder-'+cylinder);await tap('sandbox-valve-gauge-2');await tap('sandbox-valve-insert');await message('Щуп не проходит');
  await tap('sandbox-valve-plus');await tap('sandbox-valve-plus');await tap('sandbox-valve-insert');await message('лёгким сопротивлением');await tap('sandbox-valve-insert');
 }
 await adjust(1);await tap('sandbox-valve-cover');await tap('sandbox-power');await tap('sandbox-start');await state('rough');
 await expect.poll(async()=>{const a=await audioObservation(page);return a.started.at(-1)?.energy??0;}).toBeGreaterThan(.01);
 const roughSound=(await audioObservation(page)).started.at(-1);expect(roughSound.energy).not.toBe(crankSound.energy);
 await tap('sandbox-compression');await message('100 / 45 / 45 / 45%');
 await tap('sandbox-compression-cylinder-1');await message('100%');await tap('sandbox-compression-cylinder-2');await message('45%');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-valve-cover');for(const cylinder of [2,3,4])await adjust(cylinder);
 await tap('sandbox-valve-cover');await tap('sandbox-power');await tap('sandbox-start');await state('running');
 await expect.poll(async()=>(await audioObservation(page)).started.at(-1)?.energy??0).not.toBe(roughSound.energy);
 const idleSound=(await audioObservation(page)).started.at(-1);expect(idleSound.loop).toBe(true);
 await tap('sandbox-regime-raised');await expect.poll(async()=>(await audioObservation(page)).started.at(-1)?.energy??0).not.toBe(idleSound.energy);
 const beforeMute=await audioObservation(page);await tap('sandbox-sound');await expect(id('sandbox-sound')).toHaveAttribute('aria-pressed','false');
 await expect.poll(async()=>(await audioObservation(page)).stopped.length).toBeGreaterThan(beforeMute.stopped.length);
 await tap('sandbox-regime-idle');expect((await audioObservation(page)).started.length).toBe(beforeMute.started.length);
 await testInfo.attach('engine-audio-observation',{body:JSON.stringify(await audioObservation(page)),contentType:'application/json'});
 await tap('sandbox-compression');await message('100 / 100 / 100 / 100%');for(const cylinder of [1,2,3,4]){await tap('sandbox-compression-cylinder-'+cylinder);await message('100%');}
 await id('sandbox-message').scrollIntoViewIfNeeded();await testInfo.attach('restored-reference-compression',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
