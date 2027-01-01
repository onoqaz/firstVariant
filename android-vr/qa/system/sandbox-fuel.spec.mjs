import {test,expect} from '@playwright/test';
import {watchErrors,playerSlots} from '../family/support.mjs';
import {debugSandboxCase,sandboxControls} from './sandboxSupport.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
const stopIsolate=async({tap})=>{await tap('sandbox-start');await tap('sandbox-power');};
const start=async({tap})=>{await tap('sandbox-power');await tap('sandbox-start');};
const pumpFit=async({tap},part)=>{await tap('sandbox-pump-remove');await tap('sandbox-pump-'+part);await tap('sandbox-pump-install');};
const needleFit=async({tap},part)=>{await tap('sandbox-carb-needle-remove');await tap('sandbox-carb-needle-'+part);await tap('sandbox-carb-needle-install');};
const level=async({id,tap,message},expected,reason)=>{await tap('sandbox-chamber-observe');await expect(id('sandbox-chamber-level')).toHaveAttribute('data-level',expected);await expect(id('sandbox-carb-float')).toHaveAttribute('data-height',expected==='normal'?'109':expected==='empty'?'137':'95');await message(reason);};
const dose=async({id,tap,message},expected)=>{await tap('sandbox-metering-observe');await expect(id('sandbox-metering-value')).toHaveAttribute('data-dose',String(expected));await message('Относительная доза топлива в этом режиме: '+expected+'%');};
const meteringFit=async({tap},part)=>{await tap('sandbox-carb-meter-remove');await tap('sandbox-carb-meter-'+part);await tap('sandbox-carb-meter-install');};
test('Whole vehicle fuel: healthy supply and empty float chamber, independent repair',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,26,'Не заводится');const normal=await playerSlots(page);
 await tap('sandbox-zone-fuel');await level(c,'unknown','Уровень оценивается после вращения');
 await tap('sandbox-start');await state('cranking');await tap('sandbox-fuel');await message('подача топлива присутствует на входе карбюратора');
 await level(c,'empty','поплавковая камера пуста');await dose(c,0);await id('sandbox-chamber-observe').scrollIntoViewIfNeeded();await testInfo.attach('empty-chamber-with-supply',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-zone-air');await tap('sandbox-air');await message('воздух поступает ко всем цилиндрам');
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression');await message('четырёх цилиндров');
 await tap('sandbox-zone-ignition');await tap('sandbox-spark-1');await message('разряд в модели есть');
 await tap('sandbox-zone-fuel');await tap('sandbox-carb-needle-remove');await message('Останови двигатель');await expect(id('sandbox-carb-needle-original')).toHaveCount(0);
 await stopIsolate(c);await pumpFit(c,'replacement');await start(c);await state('cranking');await tap('sandbox-fuel');await message('подача топлива присутствует');await level(c,'empty','поплавковая камера пуста');
 await stopIsolate(c);await tap('sandbox-carb-needle-remove');await tap('sandbox-power');await message('Соедини снятые детали');await tap('sandbox-pump-remove');await message('Соедини снятые детали');
 await tap('sandbox-carb-needle-inspect');await message('Внешний вид не доказывает');await tap('sandbox-carb-needle-original');await tap('sandbox-carb-needle-install');await start(c);await state('cranking');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await stopIsolate(c);await needleFit(c,'replacement');await start(c);await state('running');await level(c,'normal','соответствует рабочей отметке');await dose(c,100);await id('sandbox-chamber-observe').scrollIntoViewIfNeeded();await testInfo.attach('chamber-after-repair',{body:await page.screenshot(),contentType:'image/png'});
 // Refit the currently installed part: the defective original must not reappear.
 await stopIsolate(c);await needleFit(c,'original');await start(c);await state('running');
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
test('Whole vehicle fuel: empty chamber from pump failure, needle remains independent',async({page})=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,2,'Не заводится');const normal=await playerSlots(page);
 await tap('sandbox-zone-fuel');await tap('sandbox-start');await state('cranking');await tap('sandbox-fuel');await message('подача топлива отсутствует');await level(c,'empty','поплавковая камера пуста');
 await stopIsolate(c);await needleFit(c,'replacement');await start(c);await state('cranking');await level(c,'empty','поплавковая камера пуста');
 await stopIsolate(c);await pumpFit(c,'replacement');await start(c);await state('running');await tap('sandbox-fuel');await message('подача топлива присутствует');await level(c,'normal','соответствует рабочей отметке');
 await stopIsolate(c);await pumpFit(c,'original');await start(c);await state('running');
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle fuel: normal chamber with restricted metering, independent mixture repair',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,27,'Не заводится');const normal=await playerSlots(page);
 await tap('sandbox-zone-fuel');await expect(id('sandbox-metering-value')).toHaveAttribute('data-dose','unknown');await tap('sandbox-start');await state('cranking');
 await tap('sandbox-fuel');await message('подача топлива присутствует на входе карбюратора');await level(c,'normal','соответствует рабочей отметке');await dose(c,25);
 await testInfo.attach('normal-bowl-restricted-metering',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-zone-air');await tap('sandbox-air');await message('воздух поступает ко всем цилиндрам');
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression');await message('четырёх цилиндров');
 await tap('sandbox-zone-ignition');await tap('sandbox-spark-1');await message('разряд в модели есть');
 await tap('sandbox-zone-fuel');await tap('sandbox-carb-meter-remove');await message('Останови двигатель');
 await stopIsolate(c);await pumpFit(c,'replacement');await needleFit(c,'replacement');await start(c);await state('cranking');await level(c,'normal','соответствует рабочей отметке');await dose(c,25);
 await stopIsolate(c);await tap('sandbox-carb-meter-remove');await tap('sandbox-carb-needle-remove');await message('Соедини снятые детали');await tap('sandbox-power');await message('Соедини снятые детали');
 await tap('sandbox-carb-meter-inspect');await message('Внешний вид не доказывает');await tap('sandbox-carb-meter-original');await tap('sandbox-carb-meter-install');await start(c);await state('cranking');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await stopIsolate(c);await meteringFit(c,'replacement');await start(c);await state('running');await level(c,'normal','соответствует рабочей отметке');await dose(c,100);
 await testInfo.attach('metering-after-repair',{body:await page.screenshot(),contentType:'image/png'});
 await stopIsolate(c);await meteringFit(c,'original');await start(c);await state('running');await dose(c,100);await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
