import {readFileSync} from 'node:fs';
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

test('Whole vehicle charging: RP integrated regulator and independent load',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const index=data.cases.findIndex(row=>row.uid==='sandbox.passatB3.charge.regulator');
 await debugSandboxCase(page,index,'Не хватает зарядки','vehicle.model.vw-passat-b3-rp');const normal=await playerSlots(page);
 await expect(id('sandbox-zone-lighting')).toBeVisible();
 await meter(c);await pair(c,'batteryPlus','batteryMinus','12.60 В');await tap('sandbox-start');await state('running');await expect(id('lab-meter-reading')).toHaveText('12.90 В');
 await tap('sandbox-zone-charging');await expect(id('sandbox-charging')).toContainText('Bosch 026 903 015 A · 65 А');await expect(id('sandbox-charge-remove-regulator')).toHaveCount(0);
 await tap('sandbox-charge-load');await expect(id('sandbox-charge-load')).toHaveAttribute('aria-pressed','true');await expect(id('lab-meter-reading')).toHaveText('12.30 В');
 await pair(c,'generatorPlus','engineGround','12.40 В');await pair(c,'generatorPlus','engineGround','0.12 В','ac');await tap('sandbox-finish');await message('Зарядка ещё не восстановлена');
 await tap('charge-open');await message('Останови двигатель');await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 await tap('charge-open');await tap('charge-part-rectifier');await tap('charge-replace');await tap('charge-close');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-charge-load');await pair(c,'batteryPlus','batteryMinus','12.30 В');
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');await tap('charge-open');await tap('charge-part-regulator');await testInfo.attach('rp-regulator-on-housing',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-power');await message('Сначала собери узлы зарядки');await tap('charge-replace');await tap('charge-close');await tap('sandbox-power');await tap('sandbox-start');await state('running');
 await tap('sandbox-finish');await message('контрольной нагрузкой');await tap('sandbox-charge-load');
 await pair(c,'batteryPlus','batteryMinus','13.80 В');await pair(c,'generatorPlus','engineGround','13.90 В');await pair(c,'batteryMinus','batteryPlus','0.12 В','ac');await testInfo.attach('rp-loaded-charge-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Зарядка восстановлена под нагрузкой');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle charging: W201 generator and battery branch currents differ',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const index=data.cases.findIndex(row=>row.uid==='sandbox.w201.charge.regulator');
 await debugSandboxCase(page,index,'Не хватает зарядки','vehicle.model.mb-w201-190e');const normal=await playerSlots(page);
 await tap('sandbox-zone-charging');await expect(id('sandbox-charging')).toContainText('Bosch 0 120 489 556 · 55 А');await expect(id('sandbox-charging')).not.toContainText('для RP');await expect(id('sandbox-zone-lighting')).toBeVisible();
 await meter(c);await pair(c,'batteryPlus','batteryMinus','12.60 В');
 await tap('sandbox-start');await state('running');await expect(id('lab-meter-reading')).toHaveText('12.90 В');
 await tap('sandbox-charge-load');await expect(id('lab-meter-reading')).toHaveText('12.30 В');
 await pair(c,'generatorPlus','engineGround','12.40 В');await pair(c,'batteryMinus','batteryPlus','0.12 В','ac');
 const clamp=async wire=>{await tap('sandbox-clamp-'+wire);await expect(id('lab-meter-reading')).toContainText('А');return parseFloat(await id('lab-meter-reading').textContent());};
 await tap('lab-mode-clamp');const lowGen=await clamp('generatorOutput'),lowBatt=await clamp('batteryCharge');expect(lowBatt).toBeCloseTo(-1.5,2);expect(lowGen).toBeGreaterThan(0);expect(lowGen-lowBatt).toBeCloseTo(5+12.3*.25,1);
 await testInfo.attach('w201-battery-discharging',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await message('Зарядка ещё не восстановлена');
 await tap('sandbox-start');await tap('sandbox-power');await tap('charge-open');await tap('charge-part-rectifier');await tap('charge-replace');await tap('charge-close');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-charge-load');
 await pair(c,'batteryPlus','batteryMinus','12.30 В');await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 await tap('charge-open');await tap('charge-part-regulator');await testInfo.attach('w201-regulator-removed',{body:await page.screenshot(),contentType:'image/png'});await tap('charge-replace');await tap('charge-close');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-charge-load');
 await pair(c,'batteryPlus','batteryMinus','13.80 В');await pair(c,'generatorPlus','engineGround','13.90 В');await pair(c,'batteryMinus','batteryPlus','0.12 В','ac');await tap('lab-mode-clamp');
 const goodGen=await clamp('generatorOutput');await testInfo.attach('w201-generator-output',{body:await page.screenshot(),contentType:'image/png'});
 const goodBatt=await clamp('batteryCharge');await testInfo.attach('w201-battery-charging',{body:await page.screenshot(),contentType:'image/png'});
 expect(goodGen).toBeCloseTo(14.45,2);expect(goodBatt).toBeCloseTo(6,2);expect(goodGen-goodBatt).toBeCloseTo(5+13.8*.25,2);
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Зарядка восстановлена под нагрузкой');await expect(id('sandbox-done')).toContainText('без награды');
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('VAZ-2111 charging: healthy DC does not rule out rectifier ripple',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 await debugSandboxCase(page,data.cases.findIndex(row=>row.uid==='sandbox.vaz2111.charge.rectifier'),'Не хватает зарядки','vehicle.model.vaz-2111-15');const normal=await playerSlots(page);
 await tap('sandbox-zone-charging');await expect(id('sandbox-charging')).toContainText('94.3701 · 80 А');await meter(c);await pair(c,'batteryPlus','batteryMinus','12.60 В');
 await tap('sandbox-start');await state('running');await tap('sandbox-charge-load');
 await pair(c,'batteryPlus','batteryMinus','13.80 В');await pair(c,'generatorPlus','engineGround','13.90 В');await testInfo.attach('vaz94-dc-normal',{body:await page.screenshot(),contentType:'image/png'});
 await pair(c,'generatorPlus','engineGround','0.75 В','ac');await testInfo.attach('vaz94-ripple-abnormal',{body:await page.screenshot(),contentType:'image/png'});await tap('lab-mode-off');await tap('sandbox-finish');await message('Зарядка ещё не восстановлена');
 await tap('sandbox-start');await tap('sandbox-power');await tap('charge-open');await tap('charge-part-regulator');await tap('charge-replace');await tap('charge-close');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-charge-load');
 await pair(c,'generatorPlus','engineGround','0.75 В','ac');await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 await tap('charge-open');await tap('charge-part-rectifier');await testInfo.attach('vaz94-rectifier',{body:await page.screenshot(),contentType:'image/png'});await tap('charge-replace');await tap('charge-close');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-charge-load');
 await pair(c,'batteryPlus','batteryMinus','13.80 В');await pair(c,'generatorPlus','engineGround','0.12 В','ac');await testInfo.attach('vaz94-ripple-normal',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Зарядка восстановлена под нагрузкой');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Skoda BFQ charging: healthy output, missing DF load feedback and connector repair',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 await debugSandboxCase(page,data.cases.findIndex(row=>row.uid==='sandbox.skodaBfq.df.monitorWire'),'Ошибка двигателя','vehicle.model.skoda-octavia-a4-bfq');const normal=await playerSlots(page);
 await tap('sandbox-start');await state('running');await tap('sandbox-zone-charging');await expect(id('sandbox-charging')).toContainText('Bosch 0 124 325 011 · 90 А');
 await meter(c);await pair(c,'batteryPlus','batteryMinus','14.00 В');await tap('lab-mode-off');
 await tap('bag-open-panel');await tap('bag-ckp-scope');await tap('bag-open-panel');await tap('bag-mapped-scanner');await tap('sandbox-df-scanner');await expect(id('sandbox-df-status')).toContainText('17911');
 const df=id('sandbox-df-monitor'),scope=async()=>{await df.getByTestId('ckp-point-sensor').tap();await df.getByTestId('ckp-point-ecu').tap();return [await df.getByTestId('ckp-trace-A').getAttribute('d'),await df.getByTestId('ckp-trace-B').getAttribute('d')];};
 const [idleA,idleB]=await scope();expect(idleA).not.toBe(idleB);
 await tap('sandbox-charge-load');const loadedA=await df.getByTestId('ckp-trace-A').getAttribute('d');expect(loadedA).not.toBe(idleA);expect(loadedA).not.toBe(await df.getByTestId('ckp-trace-B').getAttribute('d'));
 await pair(c,'batteryPlus','batteryMinus','13.80 В');await pair(c,'generatorPlus','engineGround','13.90 В');await tap('lab-mode-clamp');await tap('sandbox-clamp-generatorOutput');await expect(id('lab-meter-reading')).toHaveText(/\d+\.\d{2} А/);
 await df.getByTestId('ckp-scope').scrollIntoViewIfNeeded();await testInfo.attach('bfq-df-open',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await df.getByTestId('ckp-clear').tap();await tap('sandbox-df-scanner');await tap('sandbox-finish');await message('Нарушение ещё воспроизводится');
 const service=async()=>{await tap('sandbox-start');await state('stopped');await tap('sandbox-power');};
 const restart=async()=>{await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-charge-load');};
 await service();await tap('charge-open');await tap('charge-part-regulator');await tap('charge-replace');await tap('charge-close');await restart();await tap('sandbox-df-scanner');await expect(id('sandbox-df-status')).toContainText('17911');await tap('sandbox-df-scanner');
 await service();await df.getByTestId('ckp-remove-harness').tap();await df.getByTestId('ckp-reinstall').tap();await restart();await tap('sandbox-df-scanner');await expect(id('sandbox-df-status')).toContainText('17911');await tap('sandbox-df-scanner');
 await service();await df.getByTestId('ckp-remove-harness').tap();await df.getByTestId('ckp-replace').tap();await restart();await tap('sandbox-df-scanner');await expect(id('sandbox-df-status')).toHaveAttribute('data-state','ok');
 const [a,b]=await scope();expect(a).toBe(b);await tap('sandbox-charge-load');const afterIdle=await df.getByTestId('ckp-trace-A').getAttribute('d');expect(afterIdle).not.toBe(a);expect(afterIdle).toBe(await df.getByTestId('ckp-trace-B').getAttribute('d'));await tap('sandbox-charge-load');
 await pair(c,'batteryPlus','batteryMinus','13.80 В');await df.getByTestId('ckp-scope').scrollIntoViewIfNeeded();await testInfo.attach('bfq-df-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await df.getByTestId('ckp-clear').tap();await tap('sandbox-df-scanner');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Нарушение не повторяется');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
