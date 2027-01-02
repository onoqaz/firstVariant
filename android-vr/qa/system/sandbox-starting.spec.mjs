import {test,expect} from '@playwright/test';
import {watchErrors,playerSlots} from '../family/support.mjs';
import {debugSandboxCase,sandboxControls,observeEngineAudio,audioObservation} from './sandboxSupport.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
const meter=async({tap})=>{await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-V');};
const pair=async({id,tap},a,b,value)=>{await tap('lab-mode-V');await tap('lab-diagram-'+a);await tap('lab-diagram-'+b);await expect(id('lab-meter-reading')).toHaveText(value);};
const clamp=async({id,tap},value)=>{await tap('lab-mode-clamp');await tap('sandbox-clamp-starter');await expect(id('lab-meter-reading')).toHaveText(value);};
const replace=async({tap,message})=>{await tap('contact-method-replace');await tap('contact-part-B');await message('Не совпадает');await tap('contact-part-A');await tap('contact-area-face');await tap('contact-area-seat');await tap('contact-assemble');};
test('Whole vehicle starting: engine ground voltage drop and actual contact replacement',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,21,'Не заводится');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-zone-starting');await tap('sandbox-start');await state('noCrank');
 await pair(c,'starterControl','starterMinus','7.88 В');await pair(c,'starterMotor','starterMinus','7.88 В');await pair(c,'batteryPlus','batteryMinus','11.42 В');await pair(c,'starterPlus','starterMinus','7.88 В');await pair(c,'batteryPlus','starterPlus','0.00 В');await pair(c,'starterMinus','batteryMinus','3.54 В');
 await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('starter-ground-loaded-drop',{body:await page.screenshot(),contentType:'image/png'});
 await pair(c,'engineGround','batteryMinus','3.54 В');await clamp(c,'78.75 А');
 await tap('sandbox-zone-starting');await tap('sandbox-ground-detach');await message('Останови двигатель');await expect(id('contact-inspection')).toHaveCount(0);
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 await tap('sandbox-feed-detach');await tap('contact-area-face');await message('Видимых повреждений');await tap('sandbox-ground-detach');await message('Соедини снятые детали');await tap('contact-method-reseat');await tap('contact-assemble');
 await tap('sandbox-ground-detach');await tap('contact-area-face');await message('Питтинг');await tap('contact-area-seat');await id('contact-inspection').scrollIntoViewIfNeeded();await testInfo.attach('starter-ground-contact',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-power');await message('Соедини снятые детали');await tap('contact-method-reseat');await tap('contact-assemble');
 await tap('sandbox-power');await tap('sandbox-start');await state('noCrank');await pair(c,'starterMinus','batteryMinus','3.54 В');await tap('lab-mode-off');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-ground-detach');await replace(c);
 // Reopening and reseating the installed compatible terminal must not resurrect the fault.
 await tap('sandbox-ground-detach');await tap('contact-area-face');await message('Видимых повреждений');await tap('contact-method-reseat');await tap('contact-assemble');await tap('sandbox-power');await tap('sandbox-start');await state('running');
 await pair(c,'starterMinus','batteryMinus','0.00 В');await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('starter-ground-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
test('Whole vehicle starting: positive cable remains an independent repair',async({page})=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,3,'Не заводится');const normal=await playerSlots(page);await meter(c);await tap('sandbox-start');await state('noCrank');
 await pair(c,'starterMinus','batteryMinus','0.00 В');await pair(c,'batteryPlus','starterPlus','3.54 В');await clamp(c,'78.75 А');
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-zone-starting');
 await tap('sandbox-ground-detach');await tap('contact-area-face');await message('Видимых повреждений');await tap('contact-method-reseat');await tap('contact-assemble');await tap('sandbox-feed-detach');await tap('contact-area-face');await message('перегрев');await replace(c);
 await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle starting: command 50 open with intact main circuit',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,22,'Не заводится');const normal=await playerSlots(page);await meter(c);await tap('sandbox-zone-starting');
 await pair(c,'starterControl','batteryMinus','0.00 В');await tap('sandbox-start');await state('noCrank');
 await pair(c,'batteryPlus','batteryMinus','12.60 В');await pair(c,'starterPlus','starterMinus','12.60 В');await pair(c,'startRequest','batteryMinus','12.60 В');await pair(c,'starterControl','starterMinus','0.00 В');await clamp(c,'0.00 А');
 await id('sandbox-starting').scrollIntoViewIfNeeded();await testInfo.attach('starter-command-zone',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-feed-detach');await tap('contact-area-face');await message('Видимых повреждений');await tap('contact-method-reseat');await tap('contact-assemble');
 await tap('sandbox-control-detach');await tap('contact-area-face');await message('Клемма деформирована');await tap('contact-method-reseat');await tap('contact-assemble');await tap('sandbox-power');await tap('sandbox-start');await state('noCrank');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-control-detach');await id('contact-inspection').scrollIntoViewIfNeeded();await testInfo.attach('starter-command-connector',{body:await page.screenshot(),contentType:'image/png'});await replace(c);
 await tap('sandbox-power');await tap('sandbox-start');await state('running');await pair(c,'starterControl','batteryMinus','0.00 В');await pair(c,'startRequest','batteryMinus','0.00 В');await clamp(c,'0.00 А');await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle starting: main solenoid contacts separate from command 50',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await observeEngineAudio(page);await debugSandboxCase(page,23,'Не заводится');const normal=await playerSlots(page);await tap('bag-open-panel');await tap('bag-meter');
 const toggle=id('lab-meter-toggle');await expect(toggle).toHaveAttribute('aria-expanded','false');await expect(id('lab-meter-reading')).toHaveCount(1);await expect(id('lab-mode-V')).toBeHidden();await toggle.tap();await expect(toggle).toHaveAttribute('aria-expanded','true');await expect(id('lab-mode-V')).toBeVisible();await id('lab-mode-V').tap();await expect(toggle).toHaveAttribute('aria-expanded','false');await tap('sandbox-zone-starting');await tap('sandbox-sound');await tap('sandbox-start');await state('noCrank');
 await expect.poll(async()=>(await audioObservation(page)).started.at(-1)?.duration??0).toBeCloseTo(.16,2);
 expect((await audioObservation(page)).started.at(-1).loop).toBe(false);
 await pair(c,'starterControl','starterMinus','12.60 В');await pair(c,'starterPlus','starterMinus','12.60 В');await pair(c,'starterMotor','starterMinus','0.00 В');await pair(c,'starterPlus','starterMotor','12.60 В');await clamp(c,'0.00 А');
 await pair(c,'starterPlus','starterMotor','12.60 В');await id('sandbox-solenoid').scrollIntoViewIfNeeded();
 await expect(id('lab-meter-reading')).toBeInViewport();await expect(id('lab-meter-reading')).toHaveCount(1);await expect(id('lab-meter-reading')).toHaveText('12.60 В');await expect(id('lab-diagram-starterMotor')).toBeInViewport();await expect(id('lab-mode-V')).toBeHidden();
 const geometry=await id('lab-meter-reading').evaluate(el=>{const r=el.getBoundingClientRect(),nav=el.closest('nav').getBoundingClientRect(),consoleRect=document.querySelector('#diagnostic-panel .console').getBoundingClientRect(),probe=document.querySelector('[data-testid="lab-diagram-starterMotor"]').getBoundingClientRect(),bag=document.querySelector('[data-testid="bag-open-panel"]').getBoundingClientRect();return {lcd:r.top>=nav.top&&r.bottom<=nav.bottom&&r.right<=innerWidth,header:nav.bottom<=consoleRect.top+1,probe:probe.top>=consoleRect.top&&probe.bottom<=innerHeight,bag:bag.bottom<=r.top+1}});expect(geometry).toEqual({lcd:true,header:true,probe:true,bag:true});
 await testInfo.attach('solenoid-terminal-local',{body:await page.screenshot(),contentType:'image/png'});
 await toggle.tap();await expect(id('lab-record')).toBeVisible();await id('lab-record').tap();await expect(id('lab-meter')).toContainText('12.60 В');await toggle.tap();await expect(id('lab-record')).toBeHidden();
 await tap('sandbox-solenoid-remove');await message('Останови двигатель');await expect(id('sandbox-solenoid-inspect')).toHaveCount(0);
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 await tap('sandbox-control-detach');await tap('contact-area-face');await message('Видимых повреждений');await tap('contact-method-reseat');await tap('contact-assemble');
 await tap('sandbox-solenoid-remove');await tap('sandbox-solenoid-inspect');await message('силовые контакты не замыкаются');await id('sandbox-solenoid').scrollIntoViewIfNeeded();await testInfo.attach('solenoid-removed',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-power');await message('Соедини снятые детали');await tap('sandbox-solenoid-original');await tap('sandbox-solenoid-install');await tap('sandbox-power');await tap('sandbox-start');await state('noCrank');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-solenoid-remove');await tap('sandbox-solenoid-replacement');await tap('sandbox-solenoid-install');await tap('sandbox-solenoid-remove');await tap('sandbox-solenoid-inspect');await message('силовые контакты замыкаются');await tap('sandbox-solenoid-original');await tap('sandbox-solenoid-install');
 // Refitting the removed, now healthy, assembly must retain its identity.
 await tap('sandbox-power');await tap('sandbox-start');await state('running');await pair(c,'starterMotor','starterMinus','0.00 В');await pair(c,'starterControl','starterMinus','0.00 В');await clamp(c,'0.00 А');await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
