import {test,expect} from '@playwright/test';
import {watchErrors,playerSlots} from '../family/support.mjs';
import {debugSandboxCase,sandboxControls} from './sandboxSupport.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
async function connectTracer(page,{id,tap},expected){
 await tap('tracer-target-port');await tap('tracer-target-cap');await tap('tracer-power');
 await tap('tracer-target-joint');await expect(id('tracer-plume')).toHaveCount(expected?1:0);
 await expect(id('tracer-observation')).toContainText(expected?'виден след трассера':'выход трассера не наблюдается');
}
test('Whole vehicle intake: independent air leak, actual trace and seal repair',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,7);const normal=await playerSlots(page);
 await tap('sandbox-start');await state('rough');
 await tap('sandbox-zone-air');await tap('sandbox-air');await message('Подача воздуха различается');
 await tap('sandbox-air-cylinder-1');await message('150%');await tap('sandbox-air-cylinder-2');await message('100%');
 await tap('sandbox-zone-fuel');await tap('sandbox-fuel');await message('подача топлива присутствует');
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression-cylinder-1');await message('100%');
 await tap('sandbox-zone-ignition');await tap('sandbox-spark-1');await message('разряд в модели есть');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 // The real tool is selected from the bag, no direct repair or generated proof.
 await tap('bag-open-panel');await tap('bag-tracer');await tap('sandbox-zone-air');await tap('tracer-power');await expect(id('tracer-message')).toContainText('Останови двигатель');
 await tap('sandbox-start');await tap('sandbox-power');
 await tap('tracer-power');await expect(id('tracer-message')).toContainText('Нужны подключение');
 await connectTracer(page,c,true);await tap('tracer-record');await message('Записано');await expect(id('tracer-observation')).toContainText('виден след трассера');
 await testInfo.attach('intake-leak-trace',{body:await page.screenshot(),contentType:'image/png'});
 await tap('tracer-target-vacuum');await expect(id('tracer-plume')).toHaveCount(0);await tap('tracer-target-filter');await expect(id('tracer-plume')).toHaveCount(0);
 await tap('sandbox-power');await message('отсоедини дымогенератор');await tap('tracer-power');await tap('tracer-reset');
 // A different safe joint and the unchanged old seal do not fix the leak.
 await tap('sandbox-intake-filter');await tap('sandbox-intake-replacement');await tap('sandbox-intake-joint');await tap('sandbox-intake-original');
 await tap('sandbox-power');await tap('sandbox-start');await state('rough');await tap('sandbox-air-cylinder-1');await message('150%');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-intake-joint');await tap('sandbox-intake-inspect');await tap('sandbox-intake-replacement');
 await connectTracer(page,c,false);await testInfo.attach('intake-sealed-trace',{body:await page.screenshot(),contentType:'image/png'});
 await tap('tracer-power');await tap('tracer-reset');await tap('bag-open-panel');await tap('bag-tracer');await tap('sandbox-zone-air');
 await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-air-cylinder-1');await message('100%');
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');await expect.poll(()=>page.evaluate(()=>window.contactDebug.status())).toMatchObject({activity:'sandbox',sandboxIndex:7,sandboxDone:true,xp:0,cash:0});
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
test('Whole vehicle intake: healthy path does not indicate a leak',async({page})=>{
 test.setTimeout(90000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,4);const normal=await playerSlots(page);await tap('sandbox-start');await state('rough');await tap('sandbox-zone-air');await tap('sandbox-air-cylinder-2');await message('100%');
 await tap('sandbox-start');await tap('sandbox-power');await tap('bag-open-panel');await tap('bag-tracer');await tap('sandbox-zone-air');await connectTracer(page,c,false);
 await tap('tracer-target-vacuum');await expect(id('tracer-plume')).toHaveCount(0);await tap('tracer-target-filter');await expect(id('tracer-plume')).toHaveCount(0);
 await tap('tracer-power');await tap('tracer-reset');await tap('sandbox-intake-joint');await tap('sandbox-intake-original');await tap('sandbox-power');await tap('sandbox-start');await state('rough');
 await tap('sandbox-zone-ignition');await tap('sandbox-spark-2');await message('устойчивого разряда в модели нет');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-secondary-lead-2');await tap('sandbox-secondary-replacement');await tap('sandbox-secondary-install');await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-finish');
 await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle intake: restricted air element limits raised charge without fuel starvation',async({page},testInfo)=>{
 test.setTimeout(190000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,31,'Плохо тянет');const normal=await playerSlots(page);await tap('sandbox-zone-air');await tap('sandbox-start');await state('running');
 await tap('sandbox-air');await message('воздух поступает ко всем');await expect(id('sandbox-air-flow')).toHaveAttribute('data-flow','40');await tap('sandbox-air-cylinder-1');await message('100%');
 await tap('sandbox-regime-raised');await state('running');await tap('sandbox-air');await message('Общий поток воздуха ниже потребности');await expect(id('sandbox-air-flow')).toHaveAttribute('data-flow','60');await expect(id('sandbox-air-flow')).toHaveAttribute('data-demand','100');await tap('sandbox-air-cylinder-1');await message('60%');await tap('sandbox-air-cylinder-2');await message('60%');await expect(id('sandbox-raised-response')).toHaveAttribute('data-response','60');await tap('sandbox-pressure-filter');await expect(id('sandbox-air-pressure')).toHaveAttribute('data-value','36');await tap('sandbox-pressure-exhaust');await expect(id('sandbox-air-pressure')).toHaveAttribute('data-value','3.6');await id('sandbox-air').scrollIntoViewIfNeeded();await testInfo.attach('air-limited-raised',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-zone-fuel');await tap('sandbox-chamber-observe');await expect(id('sandbox-chamber-level')).toHaveAttribute('data-level','normal');await expect(id('sandbox-replenishment')).toHaveAttribute('data-flow','60');await expect(id('sandbox-replenishment')).toHaveAttribute('data-demand','60');await expect(id('sandbox-metering-value')).toHaveAttribute('data-dose','100');
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression-cylinder-1');await message('100%');await tap('sandbox-zone-ignition');await tap('sandbox-start');await tap('bag-open-panel');await tap('bag-strobe');await tap('sandbox-strobe-lead-1');await tap('sandbox-strobe-aim');await tap('sandbox-start');await tap('sandbox-regime-raised');await expect(id('sandbox-strobe-reading')).toHaveText('+25° · до ВМТ');
 await tap('sandbox-start');await tap('sandbox-strobe-clear');await tap('bag-open-panel');await tap('bag-strobe');await tap('sandbox-power');await tap('sandbox-zone-air');
 await tap('sandbox-intake-filter');await tap('sandbox-intake-replacement');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-regime-raised');await expect(id('sandbox-raised-response')).toHaveAttribute('data-response','60');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-air-filter-remove');await tap('sandbox-air-filter-inspect');await message('видны загрязнённые складки');await id('sandbox-air-filter-specimen').scrollIntoViewIfNeeded();await testInfo.attach('air-filter-removed',{body:await page.screenshot(),contentType:'image/png'});await tap('sandbox-power');await message('Соедини снятые детали');await tap('sandbox-intake-filter');await message('Соедини снятые детали');
 await tap('sandbox-air-filter-original');await tap('sandbox-air-filter-install');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-regime-raised');await expect(id('sandbox-air-flow')).toHaveAttribute('data-flow','60');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-air-filter-remove');await tap('sandbox-air-filter-replacement');await tap('sandbox-air-filter-install');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-regime-raised');await tap('sandbox-air');await message('воздух поступает ко всем');await expect(id('sandbox-air-flow')).toHaveAttribute('data-flow','100');await expect(id('sandbox-raised-response')).toHaveAttribute('data-response','100');await tap('sandbox-air-cylinder-1');await message('100%');await id('sandbox-air').scrollIntoViewIfNeeded();await testInfo.attach('air-filter-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-air-filter-remove');await tap('sandbox-air-filter-original');await tap('sandbox-air-filter-install');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-regime-raised');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle intake: exhaust restriction and clean intake, compare local pressure',async({page},testInfo)=>{
 test.setTimeout(210000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,32,'Плохо тянет');const normal=await playerSlots(page);await tap('sandbox-zone-air');await tap('sandbox-start');await state('running');
 await tap('sandbox-air');await expect(id('sandbox-air-flow')).toHaveAttribute('data-flow','40');await tap('sandbox-regime-raised');await state('running');await expect(id('sandbox-air-flow')).toHaveAttribute('data-flow','60');await expect(id('sandbox-raised-response')).toHaveAttribute('data-response','60');
 await tap('sandbox-pressure-filter');await expect(id('sandbox-air-pressure')).toHaveAttribute('data-value','3.6');await tap('sandbox-pressure-exhaust');await expect(id('sandbox-air-pressure')).toHaveAttribute('data-value','36');await id('sandbox-pressure-exhaust').scrollIntoViewIfNeeded();await testInfo.attach('exhaust-pressure-restricted',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-zone-fuel');await expect(id('sandbox-chamber-level')).toHaveAttribute('data-level','normal');await expect(id('sandbox-replenishment')).toHaveAttribute('data-flow','60');await expect(id('sandbox-replenishment')).toHaveAttribute('data-demand','60');await expect(id('sandbox-metering-value')).toHaveAttribute('data-dose','100');
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression-cylinder-1');await message('100%');await tap('sandbox-zone-ignition');await tap('sandbox-spark-1');await message('разряд в модели есть');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-zone-air');await tap('sandbox-air-filter-remove');await tap('sandbox-air-filter-replacement');await tap('sandbox-air-filter-install');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-regime-raised');await expect(id('sandbox-raised-response')).toHaveAttribute('data-response','60');await tap('sandbox-finish');await message('Жалоба клиента осталась');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-exhaust-remove');await tap('sandbox-exhaust-inspect');await message('смещение внутренней перегородки');await id('sandbox-exhaust-specimen').scrollIntoViewIfNeeded();await testInfo.attach('exhaust-specimen',{body:await page.screenshot(),contentType:'image/png'});await tap('sandbox-power');await message('Соедини снятые детали');await tap('sandbox-exhaust-original');await tap('sandbox-exhaust-install');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-regime-raised');await expect(id('sandbox-air-pressure')).toHaveAttribute('data-value','36');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-exhaust-remove');await tap('sandbox-exhaust-replacement');await tap('sandbox-exhaust-install');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-regime-raised');await expect(id('sandbox-air-flow')).toHaveAttribute('data-flow','100');await expect(id('sandbox-raised-response')).toHaveAttribute('data-response','100');await tap('sandbox-pressure-exhaust');await expect(id('sandbox-air-pressure')).toHaveAttribute('data-value','10');await id('sandbox-pressure-exhaust').scrollIntoViewIfNeeded();await testInfo.attach('exhaust-pressure-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
