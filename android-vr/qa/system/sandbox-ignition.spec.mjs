import {test,expect} from '@playwright/test';
import {watchErrors,playerSlots} from '../family/support.mjs';
import {debugSandboxCase,sandboxControls} from './sandboxSupport.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
const meter=async({tap})=>{await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-V');};
const pair=async({id,tap},a,b,value)=>{await tap('lab-mode-V');await tap('lab-diagram-'+a);await tap('lab-diagram-'+b);await expect(id('lab-meter-reading')).toHaveText(value);};
const coilReplace=async({tap})=>{await tap('sandbox-ignition-remove-coil');await tap('sandbox-ignition-replacement');await tap('sandbox-ignition-install');};
const stopIsolate=async({tap})=>{await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');};
const start=async({tap})=>{await tap('sandbox-power');await tap('sandbox-start');};

test('Whole vehicle ignition: upstream feed open with intact coil',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,24,'Не заводится');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-zone-ignition');await tap('sandbox-start');await state('cranking');
 await pair(c,'batteryPlus','batteryMinus','10.96 В');
 await pair(c,'ignitionSupplyIn','batteryMinus','10.96 В');
 await pair(c,'coilFeed','batteryMinus','0.00 В');
 await pair(c,'ignitionSupplyIn','coilFeed','10.96 В');
 await expect(id('lab-meter-reading')).toBeInViewport();
 await testInfo.attach('ignition-supply-difference',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-spark-1');await message('устойчивого разряда в модели нет');
 await tap('sandbox-zone-air');await tap('sandbox-air');await message('воздух поступает ко всем цилиндрам');
 await tap('sandbox-zone-fuel');await tap('sandbox-fuel');await message('подача топлива присутствует');
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression');await message('четырёх цилиндров');
 await tap('sandbox-zone-ignition');await tap('sandbox-ignition-feed-detach');await message('Останови двигатель');
 await stopIsolate(c);await coilReplace(c);await start(c);await state('cranking');
 await stopIsolate(c);await tap('sandbox-ignition-feed-detach');await tap('contact-area-face');await message('Клемма деформирована');await tap('sandbox-power');await message('Соедини снятые детали');
 await tap('contact-method-reseat');await tap('contact-assemble');await start(c);await state('cranking');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await stopIsolate(c);await tap('sandbox-ignition-feed-detach');await tap('contact-method-replace');await tap('contact-part-A');await tap('contact-area-face');await tap('contact-area-seat');await tap('contact-assemble');
 await start(c);await state('running');await pair(c,'ignitionSupplyIn','coilFeed','0.00 В');
 await pair(c,'coilFeed','batteryMinus','14.00 В');await tap('sandbox-spark-1');await message('разряд в модели есть');
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
test('Whole vehicle ignition: coil winding fault despite supply present',async({page})=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,1,'Не заводится');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-zone-ignition');await tap('sandbox-start');await state('cranking');
 await pair(c,'coilFeed','batteryMinus','10.96 В');await pair(c,'ignitionSupplyIn','coilFeed','0.00 В');
 await stopIsolate(c);await tap('sandbox-ignition-feed-detach');await tap('contact-area-face');await message('Видимых повреждений');await tap('contact-method-reseat');await tap('contact-assemble');await start(c);await state('cranking');
 await stopIsolate(c);await tap('sandbox-ignition-cap');await tap('sandbox-ignition-remove-breaker');await tap('lab-mode-ohm');await tap('lab-diagram-ignitionBenchA');await tap('lab-diagram-ignitionBenchB');await expect(id('lab-meter-reading')).toHaveText('0.10 Ом');await tap('sandbox-ignition-cam');await expect(id('sandbox-ignition-cam-state')).toHaveText('Контакты разведены');await expect(id('lab-meter-reading')).toContainText('OL');await tap('lab-mode-off');await tap('sandbox-ignition-original');await tap('sandbox-ignition-install');await tap('sandbox-ignition-cap');await tap('sandbox-ignition-remove-coil');await tap('lab-mode-ohm');await tap('lab-diagram-ignitionBenchA');await tap('lab-diagram-ignitionBenchB');await expect(id('lab-meter-reading')).toContainText('OL');await tap('lab-mode-off');
 await tap('sandbox-ignition-replacement');await tap('sandbox-ignition-install');await start(c);await state('running');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle ignition: failed breaker has no continuity with contacts closed',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,25,'Не заводится');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-zone-ignition');await tap('sandbox-start');await state('cranking');
 await pair(c,'coilFeed','batteryMinus','10.96 В');await tap('sandbox-spark-1');await message('устойчивого разряда в модели нет');
 await tap('sandbox-zone-fuel');await tap('sandbox-fuel');await message('подача топлива присутствует');
 await tap('sandbox-zone-air');await tap('sandbox-air');await message('воздух поступает ко всем цилиндрам');
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression');await message('четырёх цилиндров');
 await tap('sandbox-zone-ignition');await stopIsolate(c);await tap('sandbox-ignition-remove-coil');await tap('lab-mode-ohm');await tap('lab-diagram-ignitionBenchA');await tap('lab-diagram-ignitionBenchB');await expect(id('lab-meter-reading')).toHaveText('3.20 Ом');await tap('lab-mode-off');await tap('sandbox-ignition-original');await tap('sandbox-ignition-install');
 await tap('sandbox-ignition-cap');await tap('sandbox-ignition-remove-breaker');
 await tap('lab-mode-ohm');await tap('lab-diagram-ignitionBenchA');await tap('lab-diagram-ignitionBenchB');await expect(id('sandbox-ignition-cam-state')).toHaveText('Контакты сведены');await expect(id('lab-meter-reading')).toHaveText('OL');
 await expect(id('lab-meter')).toHaveCount(1);await expect(id('lab-meter-reading')).toHaveCount(1);await expect(id('sandbox-ignition-reading')).toHaveCount(0);
 await id('lab-diagram-ignitionBenchA').scrollIntoViewIfNeeded();await expect(id('lab-meter-reading')).toBeInViewport();await testInfo.attach('breaker-closed-open-circuit',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-ignition-cam');await expect(id('sandbox-ignition-cam-state')).toHaveText('Контакты разведены');await expect(id('lab-meter-reading')).toHaveText('OL');await tap('sandbox-ignition-cam');await tap('sandbox-ignition-original');await message('Сними щупы');
 await tap('lab-clear');await expect(id('lab-meter-reading')).toHaveText('— —');await tap('lab-meter-toggle');await tap('sandbox-ignition-original');await tap('sandbox-ignition-install');await tap('sandbox-ignition-cap');await start(c);await state('cranking');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await stopIsolate(c);await tap('sandbox-ignition-cap');await tap('sandbox-ignition-remove-breaker');await tap('sandbox-ignition-replacement');await tap('sandbox-ignition-install');
 // Re-open the installed, healthy part: former specimen did not reappear.
 await tap('sandbox-ignition-remove-breaker');await tap('lab-mode-ohm');await tap('lab-diagram-ignitionBenchA');await tap('lab-diagram-ignitionBenchB');await expect(id('lab-meter-reading')).toHaveText('0.10 Ом');await tap('sandbox-ignition-cam');await expect(id('lab-meter-reading')).toHaveText('OL');await tap('lab-mode-off');await tap('sandbox-ignition-original');await tap('sandbox-ignition-install');
 await tap('sandbox-ignition-cap');await start(c);await state('running');await tap('sandbox-spark-1');await message('разряд в модели есть');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
