import {test,expect} from '@playwright/test';
import {watchErrors,playerSlots} from '../family/support.mjs';
import {debugSandboxCase,sandboxControls} from './sandboxSupport.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
const meter=async({tap})=>{await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-V');};
const pair=async({id,tap},a,b,value,mode='V')=>{await tap('lab-mode-'+mode);await tap('lab-diagram-'+a);await tap('lab-diagram-'+b);await expect(id('lab-meter-reading')).toHaveText(value);};
const lights=async({tap})=>{await tap('sandbox-zone-lighting');await tap('sandbox-light-switch');};
test('Whole vehicle charging: manual loaded voltage and external regulator replacement',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,12,'Не хватает зарядки');const normal=await playerSlots(page);
 await meter(c);await pair(c,'batteryPlus','batteryMinus','12.60 В');await tap('sandbox-start');await state('running');await expect(id('lab-meter-reading')).toHaveText('12.90 В');
 await lights(c);await expect(id('lab-meter-reading')).toHaveText('12.30 В');await pair(c,'generatorPlus','engineGround','12.40 В');await pair(c,'engineGround','generatorPlus','0.12 В','ac');
 await tap('sandbox-finish');await message('Зарядка ещё не восстановлена');
 await tap('sandbox-zone-charging');await tap('sandbox-charge-open');await message('Останови двигатель');
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 await tap('sandbox-charge-open');await tap('sandbox-charge-remove-rectifier');await tap('sandbox-charge-replacement');
 await tap('sandbox-charge-remove-regulator');await tap('sandbox-charge-inspect');await message('По внешнему виду');
 await id('sandbox-charge-part').scrollIntoViewIfNeeded();await testInfo.attach('external-regulator-removed',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-power');await message('Сначала собери узлы зарядки');await tap('sandbox-charge-original');await tap('sandbox-charge-close');await tap('sandbox-power');await tap('sandbox-start');await lights(c);
 await pair(c,'batteryPlus','batteryMinus','12.30 В');await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 await tap('sandbox-zone-charging');await tap('sandbox-charge-open');await tap('sandbox-charge-remove-regulator');await tap('sandbox-charge-replacement');await tap('sandbox-charge-close');await tap('sandbox-power');await tap('sandbox-start');
 await tap('sandbox-finish');await message('Зарядка ещё не восстановлена');
 await lights(c);await pair(c,'batteryPlus','batteryMinus','13.80 В');await pair(c,'generatorPlus','engineGround','13.90 В');await pair(c,'batteryPlus','batteryMinus','0.12 В','ac');await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('loaded-voltage-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Зарядка восстановлена под нагрузкой');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
test('Whole vehicle charging: normal charging independent of rough running',async({page})=>{
 test.setTimeout(90000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,4);const normal=await playerSlots(page);await meter(c);await tap('sandbox-start');await state('rough');await pair(c,'generatorPlus','engineGround','14.10 В');await lights(c);await expect(id('lab-meter-reading')).toHaveText('13.90 В');await pair(c,'batteryPlus','batteryMinus','13.80 В');
 await tap('lab-mode-off');await tap('sandbox-finish');await message('Жалоба клиента осталась');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle charging: manual AC ripple and independent rectifier replacement',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,13,'Не хватает зарядки');const normal=await playerSlots(page);
 await meter(c);await pair(c,'batteryPlus','batteryMinus','0.00 В','ac');await tap('sandbox-start');await state('running');await expect(id('lab-meter-reading')).toHaveText('0.60 В');await lights(c);await expect(id('lab-meter-reading')).toHaveText('0.75 В');
 await pair(c,'engineGround','generatorPlus','0.75 В','ac');await tap('lab-record');await expect(id('lab-meter')).toContainText('V~ · 0.75 В');await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('ripple-loaded-manual',{body:await page.screenshot(),contentType:'image/png'});
 await pair(c,'starterPlus','starterMinus','— —','ac');await expect(id('lab-meter-hint')).toContainText('не смоделирована');await expect(id('lab-record')).toBeDisabled();
 await pair(c,'batteryPlus','batteryMinus','12.80 В');await pair(c,'generatorPlus','engineGround','12.90 В');await tap('sandbox-finish');await message('Зарядка ещё не восстановлена');
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-zone-charging');await tap('sandbox-charge-open');await tap('sandbox-charge-remove-regulator');await tap('sandbox-charge-replacement');
 await tap('sandbox-charge-remove-rectifier');await id('sandbox-charge-part').scrollIntoViewIfNeeded();await testInfo.attach('rectifier-removed',{body:await page.screenshot(),contentType:'image/png'});await tap('sandbox-charge-original');await tap('sandbox-charge-close');await tap('sandbox-power');await tap('sandbox-start');await lights(c);
 await pair(c,'generatorPlus','engineGround','0.75 В','ac');await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-zone-charging');await tap('sandbox-charge-open');await tap('sandbox-charge-remove-rectifier');await tap('sandbox-charge-replacement');await tap('sandbox-charge-close');await tap('sandbox-power');await tap('sandbox-start');await lights(c);
 await pair(c,'generatorPlus','engineGround','13.90 В');await pair(c,'batteryPlus','batteryMinus','13.80 В');await pair(c,'batteryMinus','batteryPlus','0.12 В','ac');await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('ripple-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Зарядка восстановлена под нагрузкой');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
