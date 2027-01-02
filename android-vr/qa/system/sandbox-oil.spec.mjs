import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {watchErrors,playerSlots} from '../family/support.mjs';
import {debugSandboxCase,sandboxControls} from './sandboxSupport.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
const level=async({id,tap},n)=>{await tap('sandbox-oil-dip');await expect(id('sandbox-oil-level')).toHaveText(n+'% шкалы модели');await tap('sandbox-oil-dip');};
test('Whole vehicle oil: level, external trace, top-up and functional repair',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,8,'Масло уходит');const normal=await playerSlots(page);
 await tap('sandbox-zone-oil');await level(c,60);await tap('sandbox-start');await state('running');
 await tap('sandbox-finish');await message('Потеря масла ещё не устранена');
 await tap('sandbox-oil-cycle');await message('Контрольный цикл окончен');await tap('sandbox-oil-exhaust');await message('Сизый след в этом цикле не наблюдается');await expect(id('sandbox-oil-plume')).toHaveCount(0);await tap('sandbox-start');await state('stopped');
 await tap('sandbox-oil-dip');await expect(id('sandbox-oil-level')).toHaveText('45% шкалы модели');await expect(id('sandbox-oil-level')).toBeInViewport();
 await testInfo.attach('oil-dipstick',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-start');await message('Верни масляный щуп');await tap('sandbox-oil-dip');
 await tap('sandbox-oil-cover');await message('свежий масляный след');await expect(id('sandbox-oil-trace')).toBeVisible();
 await testInfo.attach('oil-external-trace',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-oil-sump');await message('Свежих следов масла');await expect(id('sandbox-oil-trace')).toHaveCount(0);
 await tap('sandbox-oil-cap');await tap('sandbox-oil-topup');await tap('sandbox-oil-cap');await level(c,65);
 await tap('sandbox-power');await tap('sandbox-oil-sump');await tap('sandbox-oil-remove');await tap('sandbox-oil-replacement');
 await tap('sandbox-oil-cover');await tap('sandbox-oil-remove');await tap('sandbox-oil-original');
 await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-oil-cycle');await tap('sandbox-start');await level(c,50);
 await tap('sandbox-oil-cover');await expect(id('sandbox-oil-trace')).toBeVisible();
 await tap('sandbox-start');await tap('sandbox-oil-cycle');await tap('sandbox-oil-cycle');await state('stopped');await message('Уровень упал ниже MIN');
 await tap('sandbox-start');await message('Уровень масла ниже');await state('stopped');
 await tap('sandbox-oil-cap');await tap('sandbox-oil-topup');await tap('sandbox-oil-cap');await level(c,40);
 await tap('sandbox-power');await tap('sandbox-oil-cover');await tap('sandbox-oil-remove');
 await tap('sandbox-power');await message('Верни масляный щуп');await tap('sandbox-oil-replacement');
 await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-finish');await message('Потеря масла ещё не устранена');
 await tap('sandbox-oil-cycle');await tap('sandbox-start');await level(c,40);await tap('sandbox-oil-cover');await message('Свежих следов масла');await expect(id('sandbox-oil-trace')).toHaveCount(0);
 await tap('sandbox-start');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('потери за контрольный цикл нет');await expect(id('sandbox-done')).toContainText('без награды');
 await expect.poll(()=>page.evaluate(()=>window.contactDebug.status())).toMatchObject({activity:'sandbox',sandboxIndex:8,sandboxDone:true,xp:0,cash:0});
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
test('Whole vehicle oil: healthy system stays independent of rough running',async({page})=>{
 test.setTimeout(90000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,4);const normal=await playerSlots(page);await tap('sandbox-zone-oil');await level(c,80);
 await tap('sandbox-start');await state('rough');await tap('sandbox-oil-cycle');await tap('sandbox-start');await level(c,80);
 await tap('sandbox-oil-cover');await message('Свежих следов масла');await tap('sandbox-oil-sump');await message('Свежих следов масла');await expect(id('sandbox-oil-trace')).toHaveCount(0);
 await tap('sandbox-start');await state('rough');await tap('sandbox-finish');await message('Жалоба клиента осталась');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle oil: internal loss with normal compression and physical seal repair',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,9,'Масло уходит');const normal=await playerSlots(page);
 await tap('sandbox-zone-oil');await level(c,60);await tap('sandbox-start');await state('running');
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression-cylinder-1');await message('100%');
 await tap('sandbox-zone-ignition');await tap('sandbox-spark-1');await message('разряд в модели есть');
 await tap('sandbox-zone-fuel');await tap('sandbox-fuel');await message('подача топлива присутствует');
 await tap('sandbox-zone-oil');await tap('sandbox-oil-exhaust');await message('после контрольного цикла');
 await tap('sandbox-oil-cycle');await tap('sandbox-oil-exhaust');await expect(id('sandbox-oil-plume')).toBeVisible();await message('не доказательство конкретной детали');
 await testInfo.attach('oil-exhaust-trace',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-start');await tap('sandbox-oil-dip');await expect(id('sandbox-oil-level')).toHaveText('45% шкалы модели');await expect(id('sandbox-oil-level')).toBeInViewport();await tap('sandbox-oil-dip');
 await tap('sandbox-oil-cover');await message('Свежих следов масла');await tap('sandbox-oil-sump');await message('Свежих следов масла');await expect(id('sandbox-oil-trace')).toHaveCount(0);
 await tap('sandbox-oil-valveSeal');await message('отключи питание');await tap('sandbox-power');
 await tap('sandbox-oil-cover');await tap('sandbox-oil-remove');await tap('sandbox-oil-replacement');
 await tap('sandbox-oil-valveSeal');await tap('sandbox-oil-remove');await expect(id('sandbox-oil-seal-condition')).toContainText('виден разрыв');await expect(id('sandbox-oil-seal-damage')).toBeVisible();
 await id('sandbox-oil-seal-condition').scrollIntoViewIfNeeded();await testInfo.attach('oil-worn-seal',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-oil-original');await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-oil-cycle');await tap('sandbox-oil-exhaust');await expect(id('sandbox-oil-plume')).toBeVisible();await tap('sandbox-start');await level(c,30);
 await tap('sandbox-oil-cap');await tap('sandbox-oil-topup');await tap('sandbox-oil-cap');await level(c,50);
 await tap('sandbox-power');await tap('sandbox-oil-valveSeal');await tap('sandbox-oil-remove');await tap('sandbox-oil-replacement');await tap('sandbox-power');await tap('sandbox-start');await state('running');
 await tap('sandbox-finish');await message('Потеря масла ещё не устранена');
 await tap('sandbox-oil-cycle');await tap('sandbox-oil-exhaust');await message('Сизый след в этом цикле не наблюдается');await expect(id('sandbox-oil-plume')).toHaveCount(0);
 await tap('sandbox-start');await level(c,50);await tap('sandbox-oil-cover');await message('Свежих следов масла');
 await tap('sandbox-start');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('потери за контрольный цикл нет');await expect(id('sandbox-done')).toContainText('без награды');
 await expect.poll(()=>page.evaluate(()=>window.contactDebug.status())).toMatchObject({activity:'sandbox',sandboxIndex:9,sandboxDone:true,xp:0,cash:0});
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Passat RP oil: independent pressure and two switch thresholds',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const index=data.cases.findIndex(row=>row.uid==='sandbox.passatB3.oil.pressureF1');
 await debugSandboxCase(page,index,'Мигает лампа давления масла','vehicle.model.vw-passat-b3-rp');const normal=await playerSlots(page);
 await tap('sandbox-zone-oil');await level(c,80);await tap('sandbox-start');await state('running');
 await tap('sandbox-oil-pressure-observe');await expect(id('sandbox-oil-pressure-reading')).toHaveText('40 дел.');await expect(id('sandbox-oil-warning')).toHaveAttribute('data-warning','off');
 await tap('sandbox-regime-raised');await expect(id('sandbox-oil-pressure-reading')).toHaveText('80 дел.');await expect(id('sandbox-oil-warning')).toHaveAttribute('data-warning','on');
 await id('sandbox-oil-pressure-reading').scrollIntoViewIfNeeded();await expect(id('sandbox-oil-warning')).toBeInViewport();await expect(id('sandbox-oil-warning')).toContainText('зуммер');await testInfo.attach('rp-oil-pressure-warning',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-finish');await message('Сигнализация давления не прошла контроль');
 await tap('sandbox-start');await tap('sandbox-power');await tap('bag-open-panel');await tap('bag-meter');
 const measure=async(value)=>{await tap('lab-mode-ohm');await tap('lab-diagram-oilPressureTestA');await tap('lab-diagram-oilPressureTestB');await expect(id('lab-meter-reading')).toHaveText(value);};
 await tap('sandbox-oil-pressure-F22');await tap('sandbox-oil-pressure-remove');await measure('0.00 Ом');
 await tap('sandbox-oil-pressure-bench');await expect(id('lab-meter-reading')).toHaveText('OL');await tap('lab-mode-off');
 // Wrong replacement of the healthy low-threshold switch does not repair the raised-regime warning.
 await tap('sandbox-oil-pressure-replace');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-regime-raised');await expect(id('sandbox-oil-warning')).toHaveAttribute('data-warning','on');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-oil-pressure-F1');await tap('sandbox-oil-pressure-remove');await measure('OL');
 await tap('sandbox-oil-pressure-bench');await expect(id('lab-meter-reading')).toHaveText('OL');await testInfo.attach('rp-oil-f1-open-dry',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-oil-pressure-replace');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-regime-raised');await expect(id('sandbox-oil-warning')).toHaveAttribute('data-warning','off');
 await tap('sandbox-oil-pressure-observe');await expect(id('sandbox-oil-pressure-reading')).toHaveText('80 дел.');await testInfo.attach('rp-oil-warning-cleared',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Контроль давления и сигнализация исправны');await expect(id('sandbox-done')).toContainText('без награды');
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Mercedes W201 oil: independent pressure and B5 gauge sender',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const index=data.cases.findIndex(row=>row.uid==='sandbox.w201.oil.senderB5Open');
 await debugSandboxCase(page,index,'Стрелка давления масла ведёт себя странно','vehicle.model.mb-w201-190e');const normal=await playerSlots(page);
 await tap('sandbox-zone-oil');await level(c,80);await expect(id('sandbox-oil-pressure-F1')).toHaveCount(0);await expect(id('sandbox-oil-pressure-F22')).toHaveCount(0);
 await tap('sandbox-start');await state('running');await expect(id('sandbox-oil-warning')).toHaveCount(0);
 await tap('sandbox-oil-pressure-observe');await expect(id('sandbox-oil-pressure-reading')).toHaveText('1.2 бар (модель)');await expect(id('sandbox-oil-gauge')).toHaveAttribute('data-value','3.0');
 await tap('sandbox-regime-raised');await expect(id('sandbox-oil-pressure-reading')).toHaveText('2.4 бар (модель)');await expect(id('sandbox-oil-gauge')).toHaveAttribute('data-value','3.0');
 await id('sandbox-oil-pressure-reading').scrollIntoViewIfNeeded();await expect(id('sandbox-oil-gauge')).toBeInViewport();await testInfo.attach('w201-gauge-upper-limit',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-finish');await message('Показание указателя ещё не соответствует');
 await tap('sandbox-start');await tap('sandbox-power');await tap('bag-open-panel');await tap('bag-meter');
 const measure=async(value)=>{await tap('lab-mode-ohm');await tap('lab-diagram-oilPressureTestA');await tap('lab-diagram-oilPressureTestB');await expect(id('lab-meter-reading')).toHaveText(value);};
 await tap('sandbox-oil-pressure-B5');await tap('sandbox-oil-pressure-remove');await measure('OL');
 await tap('sandbox-oil-pressure-bench');await expect(id('lab-meter-reading')).toHaveText('OL');await testInfo.attach('w201-b5-open-dry',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-oil-pressure-refit');await tap('sandbox-power');await tap('sandbox-start');await expect(id('sandbox-oil-gauge')).toHaveAttribute('data-value','3.0');await tap('sandbox-finish');await message('Показание указателя ещё не соответствует');
 // A real replacement can be removed again without resurrecting the original defect.
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-oil-pressure-B5');await tap('sandbox-oil-pressure-remove');await tap('sandbox-oil-pressure-replace');
 await tap('sandbox-oil-pressure-remove');await measure('10.00 Ом');await tap('sandbox-oil-pressure-bench');await expect(id('lab-meter-reading')).toHaveText('184.00 Ом');await testInfo.attach('w201-b5-known-pressure',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-oil-pressure-refit');await tap('sandbox-power');await tap('sandbox-start');await state('running');
 await expect(id('sandbox-oil-gauge')).toHaveAttribute('data-value','1.2');await tap('sandbox-oil-pressure-observe');await expect(id('sandbox-oil-pressure-reading')).toHaveText('1.2 бар (модель)');
 await tap('sandbox-regime-raised');await expect(id('sandbox-oil-gauge')).toHaveAttribute('data-value','2.4');await expect(id('sandbox-oil-pressure-reading')).toHaveText('2.4 бар (модель)');await testInfo.attach('w201-gauge-restored',{body:await page.screenshot(),contentType:'image/png'});
 // No mandatory proving sequence: the restored part and working engine decide handover.
 await tap('sandbox-regime-idle');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Указатель давления снова соответствует');await expect(id('sandbox-done')).toContainText('без награды');
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('VAZ-2111 oil: pressure present, stuck NC switch and warning lamp',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 await debugSandboxCase(page,data.cases.findIndex(row=>row.uid==='sandbox.vaz2111.oil.warningSwitchClosed'),'Горит лампа давления масла','vehicle.model.vaz-2111-15');const normal=await playerSlots(page);
 await tap('sandbox-zone-oil');await level(c,80);await expect(id('sandbox-oil-pressure-MM120D')).toBeVisible();await expect(id('sandbox-oil-pressure-F1')).toHaveCount(0);await expect(id('sandbox-oil-gauge')).toHaveCount(0);
 await tap('sandbox-start');await state('running');await expect(id('sandbox-oil-warning')).toHaveAttribute('data-warning','on');await expect(id('sandbox-oil-warning')).not.toContainText('зуммер');
 await tap('sandbox-oil-pressure-observe');await expect(id('sandbox-oil-pressure-reading')).toHaveText('40 дел.');
 await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-V');await tap('lab-diagram-oilWarningSignal');await tap('lab-diagram-oilWarningGround');await expect(id('lab-meter-reading')).toHaveText('0.00 В');
 await testInfo.attach('vaz-mm120d-warning',{body:await page.screenshot(),contentType:'image/png'});await tap('lab-mode-off');await tap('sandbox-finish');await message('Сигнализация давления не прошла контроль');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-oil-pressure-MM120D');await tap('sandbox-oil-pressure-remove');
 const measure=async(value)=>{await tap('lab-mode-ohm');await tap('lab-diagram-oilPressureTestA');await tap('lab-diagram-oilPressureTestB');await expect(id('lab-meter-reading')).toHaveText(value);};
 await measure('0.00 Ом');await tap('sandbox-oil-pressure-bench');await expect(id('lab-meter-reading')).toHaveText('0.00 Ом');await testInfo.attach('vaz-mm120d-stuck',{body:await page.screenshot(),contentType:'image/png'});await tap('lab-mode-off');await tap('sandbox-oil-pressure-refit');
 await tap('sandbox-power');await tap('sandbox-start');await expect(id('sandbox-oil-warning')).toHaveAttribute('data-warning','on');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-oil-pressure-remove');await tap('sandbox-oil-pressure-replace');
 await tap('sandbox-oil-pressure-remove');await measure('0.00 Ом');await tap('sandbox-oil-pressure-bench');await expect(id('lab-meter-reading')).toHaveText('OL');await testInfo.attach('vaz-mm120d-new',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-oil-pressure-refit');await tap('sandbox-power');await tap('sandbox-start');await state('running');await expect(id('sandbox-oil-warning')).toHaveAttribute('data-warning','off');
 await tap('sandbox-oil-pressure-observe');await expect(id('sandbox-oil-pressure-reading')).toHaveText('40 дел.');
 await tap('lab-mode-V');await tap('lab-diagram-oilWarningSignal');await tap('lab-diagram-oilWarningGround');await expect(id('lab-meter-reading')).toHaveText('14.00 В');
 await testInfo.attach('vaz-mm120d-restored',{body:await page.screenshot(),contentType:'image/png'});await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Контроль давления и сигнализация исправны');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
