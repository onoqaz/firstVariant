import {readFileSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {watchErrors,playerSlots} from '../family/support.mjs';
import {debugSandboxCase,sandboxControls} from './sandboxSupport.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
const heat=async({id},n)=>expect(id('sandbox-cooling-heat')).toHaveText(n+' дел.');
const cycle=async({tap},n)=>{for(let i=0;i<n;i++)await tap('sandbox-cooling-cycle');};
test('Whole vehicle cooling: overheating, thermal observations and thermostat replacement',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,10,'Мотор греется');const normal=await playerSlots(page);
 await tap('sandbox-zone-cooling');await heat(c,20);await tap('sandbox-cooling-inlet');await expect(id('sandbox-cooling-reading')).toHaveText('Верх радиатора: 20 дел.');
 await tap('sandbox-start');await state('running');await tap('sandbox-finish');await message('Мотор ещё не держит');
 await cycle(c,3);await heat(c,80);await tap('sandbox-cooling-head');await expect(id('sandbox-cooling-reading')).toHaveText('Головка блока: 80 дел.');
 await tap('sandbox-cooling-inlet');await expect(id('sandbox-cooling-reading')).toHaveText('Верх радиатора: 20 дел.');
 await expect(id('sandbox-message')).toHaveCount(0);await id('sandbox-cooling-gauge').scrollIntoViewIfNeeded();await testInfo.attach('thermal-observation',{body:await page.screenshot(),contentType:'image/png'});
 await cycle(c,1);await heat(c,100);await state('stopped');await message('перегрев');
 await tap('sandbox-start');await state('stopped');await tap('sandbox-power');await tap('sandbox-cooling-thermostat');await tap('sandbox-cooling-remove');await message('должна остыть');
 await tap('sandbox-cooling-cool');await tap('sandbox-cooling-cool');await heat(c,20);
 await tap('sandbox-cooling-radiator');await tap('sandbox-cooling-remove');await tap('sandbox-cooling-replacement');
 await tap('sandbox-cooling-thermostat');await tap('sandbox-cooling-remove');await tap('sandbox-cooling-bench');await message('ход клапана не меняется');
 await id('sandbox-cooling-valve').scrollIntoViewIfNeeded();await testInfo.attach('closed-thermostat',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-power');await message('Собери контур');await tap('sandbox-cooling-original');await tap('sandbox-power');
 await tap('sandbox-start');await cycle(c,4);await state('stopped');await heat(c,100);
 await tap('sandbox-cooling-cool');await tap('sandbox-cooling-cool');await tap('sandbox-power');await tap('sandbox-cooling-thermostat');await tap('sandbox-cooling-remove');await tap('sandbox-cooling-replacement');await tap('sandbox-power');
 await tap('sandbox-start');await state('running');await cycle(c,2);await heat(c,60);await tap('sandbox-finish');await message('Мотор ещё не держит');await cycle(c,1);await heat(c,60);await message('Температура стабилизировалась');
 await tap('sandbox-cooling-inlet');await expect(id('sandbox-cooling-reading')).toHaveText('Верх радиатора: 60 дел.');await tap('sandbox-cooling-outlet');await expect(id('sandbox-cooling-reading')).toHaveText('Низ радиатора: 42 дел.');
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Температура стабилизировалась');await expect(id('sandbox-done')).toContainText('без награды');
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
test('Whole vehicle cooling: healthy circulation remains independent of rough running',async({page})=>{
 test.setTimeout(90000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,4);const normal=await playerSlots(page);await tap('sandbox-zone-cooling');await tap('sandbox-start');await state('rough');await cycle(c,3);await heat(c,60);await message('Температура стабилизировалась');await tap('sandbox-cooling-outlet');await expect(id('sandbox-cooling-reading')).toHaveText('Низ радиатора: 42 дел.');await tap('sandbox-finish');await message('Жалоба клиента осталась');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle cooling: restricted radiator, independent flow and functional replacement',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,11,'Мотор греется');const normal=await playerSlots(page);await tap('sandbox-zone-cooling');await tap('sandbox-start');await state('running');
 await cycle(c,3);await heat(c,75);await tap('sandbox-cooling-inlet');await expect(id('sandbox-cooling-reading')).toHaveText('Верх радиатора: 34 дел.');await expect(id('sandbox-message')).toHaveCount(0);
 await tap('sandbox-cooling-outlet');await expect(id('sandbox-cooling-reading')).toHaveText('Низ радиатора: 28 дел.');
 await cycle(c,2);await state('stopped');await heat(c,100);await message('перегрев');
 await tap('sandbox-power');await tap('sandbox-cooling-cool');await tap('sandbox-cooling-cool');
 await tap('sandbox-cooling-thermostat');await tap('sandbox-cooling-remove');await tap('sandbox-cooling-bench');await message('клапан открывается');
 await tap('sandbox-cooling-replacement');await tap('sandbox-cooling-radiator');await tap('sandbox-cooling-remove');await tap('sandbox-cooling-bench');await message('Проходимость: 25% условного потока.');
 await expect(id('sandbox-message')).toBeInViewport();await testInfo.attach('restricted-radiator-bench',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-cooling-original');await tap('sandbox-power');await tap('sandbox-start');await cycle(c,5);await state('stopped');await heat(c,100);
 await tap('sandbox-cooling-cool');await tap('sandbox-cooling-cool');await tap('sandbox-power');await tap('sandbox-cooling-radiator');await tap('sandbox-cooling-remove');await tap('sandbox-cooling-replacement');await tap('sandbox-power');
 await tap('sandbox-start');await cycle(c,3);await heat(c,60);await message('Температура стабилизировалась');
 await tap('sandbox-cooling-inlet');await expect(id('sandbox-cooling-reading')).toHaveText('Верх радиатора: 60 дел.');await tap('sandbox-cooling-outlet');await expect(id('sandbox-cooling-reading')).toHaveText('Низ радиатора: 42 дел.');
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Температура стабилизировалась');await expect(id('sandbox-done')).toContainText('без награды');
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle cooling: RP radiator-side thermoswitch and electric fan',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const index=data.cases.findIndex(row=>row.uid==='sandbox.passatB3.overheat.fanSwitch');
 await debugSandboxCase(page,index,'Мотор греется','vehicle.model.vw-passat-b3-rp');const normal=await playerSlots(page);
 await tap('sandbox-zone-cooling');await heat(c,20);await expect(id('sandbox-fan-rotor')).toHaveAttribute('data-running','no');
 await tap('sandbox-start');await state('running');await cycle(c,3);await heat(c,74);await tap('sandbox-cooling-outlet');await expect(id('sandbox-cooling-reading')).toHaveText('Низ радиатора: 69 дел.');
 await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-V');
 const measure=async(a,b,value,mode='V')=>{await tap('lab-mode-'+mode);await tap('lab-diagram-'+a);await tap('lab-diagram-'+b);await expect(id('lab-meter-reading')).toHaveText(value);};
 await measure('fanSupply','fanGround','14.00 В');await measure('fanOutput','fanGround','0.00 В');await expect(id('sandbox-fan-rotor')).toHaveAttribute('data-running','no');
 await testInfo.attach('rp-warm-radiator-no-fan-output',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-finish');await message('Мотор ещё не держит');
 await tap('lab-mode-off');await cycle(c,2);await heat(c,100);await state('stopped');await message('перегрев');
 await tap('sandbox-power');await tap('sandbox-cooling-fanSwitch');await tap('sandbox-cooling-remove');await message('должна остыть');
 await tap('sandbox-cooling-cool');await tap('sandbox-cooling-cool');await heat(c,20);
 // Motor replacement does not restore a thermoswitch that fails to close.
 await tap('sandbox-cooling-fanMotor');await tap('sandbox-cooling-remove');await tap('sandbox-cooling-replacement');
 await tap('sandbox-power');await tap('sandbox-start');await cycle(c,5);await heat(c,100);await state('stopped');
 await tap('sandbox-power');await tap('sandbox-cooling-cool');await tap('sandbox-cooling-cool');await tap('sandbox-cooling-fanSwitch');await tap('sandbox-cooling-remove');
 await tap('sandbox-cooling-bench');await message('Сухой термомакет прогрет');
 await measure('fanSwitchTestA','fanSwitchTestB','OL','ohm');await testInfo.attach('rp-switch-dry-open',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-cooling-replacement');await tap('sandbox-power');await tap('sandbox-start');await state('running');await cycle(c,3);await heat(c,74);await expect(id('sandbox-fan-rotor')).toHaveAttribute('data-running','yes');await cycle(c,1);await heat(c,74);await message('Температура стабилизировалась');
 await measure('fanOutput','fanGround','13.80 В');await tap('lab-mode-off');await testInfo.attach('rp-fan-running-thermal-balance',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Температура стабилизировалась');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle cooling: W201 energized clutch does not prove fan drive',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const index=data.cases.findIndex(row=>row.uid==='sandbox.w201.overheat.fanClutch');
 await debugSandboxCase(page,index,'Мотор греется','vehicle.model.mb-w201-190e');const normal=await playerSlots(page);
 await tap('sandbox-zone-cooling');await expect(id('sandbox-cooling-fanMotor')).toHaveCount(0);await expect(id('sandbox-cooling-fanClutch')).toBeVisible();
 await tap('sandbox-start');await state('running');await cycle(c,3);await heat(c,74);
 await expect(id('sandbox-fan-shaft')).toHaveAttribute('data-running','yes');await expect(id('sandbox-fan-rotor')).toHaveAttribute('data-running','no');
 await tap('bag-open-panel');await tap('bag-meter');
 const measure=async(a,b,value,mode='V')=>{await tap('lab-mode-'+mode);await tap('lab-diagram-'+a);await tap('lab-diagram-'+b);await expect(id('lab-meter-reading')).toHaveText(value);};
 await measure('fanOutput','fanGround','13.80 В');await testInfo.attach('w201-voltage-no-drive',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-start');await state('stopped');await expect(id('sandbox-fan-shaft')).toHaveAttribute('data-running','no');await expect(id('sandbox-fan-rotor')).toHaveAttribute('data-running','no');
 await tap('sandbox-power');await tap('sandbox-cooling-fanClutch');await tap('sandbox-cooling-remove');await message('должна остыть');
 await tap('sandbox-cooling-cool');await tap('sandbox-cooling-cool');await heat(c,20);
 await tap('sandbox-cooling-fanSwitch');await tap('sandbox-cooling-remove');await tap('sandbox-cooling-bench');await measure('fanSwitchTestA','fanSwitchTestB','0.00 Ом','ohm');
 await tap('lab-mode-off');await tap('sandbox-cooling-replacement');await tap('sandbox-power');await tap('sandbox-start');await cycle(c,5);await heat(c,100);await state('stopped');
 await tap('sandbox-power');await tap('sandbox-cooling-cool');await tap('sandbox-cooling-cool');await tap('sandbox-cooling-fanClutch');await tap('sandbox-cooling-remove');await expect(id('sandbox-fan-rotor')).toHaveCount(0);await tap('sandbox-cooling-replacement');
 await tap('sandbox-power');await tap('sandbox-start');await cycle(c,3);await heat(c,74);await expect(id('sandbox-fan-rotor')).toHaveAttribute('data-running','yes');await cycle(c,1);await message('Температура стабилизировалась');
 await tap('sandbox-start');await state('stopped');await expect(id('sandbox-fan-rotor')).toHaveAttribute('data-running','no');await tap('sandbox-start');await expect(id('sandbox-fan-rotor')).toHaveAttribute('data-running','yes');await cycle(c,1);await heat(c,74);
 await id('sandbox-fan-shaft').scrollIntoViewIfNeeded();await testInfo.attach('w201-clutch-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Температура стабилизировалась');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle cooling: VAZ-2111 ECU command does not prove relay power output',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const index=data.cases.findIndex(row=>row.uid==='sandbox.vaz2111.overheat.fanRelay');
 await debugSandboxCase(page,index,'Мотор греется','vehicle.model.vaz-2111-15');const normal=await playerSlots(page);
 await tap('sandbox-zone-cooling');await expect(id('sandbox-cooling-fanSwitch')).toHaveCount(0);await expect(id('sandbox-cooling-fanRelay')).toBeVisible();
 await tap('sandbox-start');await state('running');await heat(c,20);await expect(id('sandbox-fan-command')).toHaveAttribute('data-requested','no');
 await tap('bag-open-panel');await tap('bag-meter');
 const measure=async(a,b,value,mode='V')=>{await tap('lab-mode-'+mode);await tap('lab-diagram-'+a);await tap('lab-diagram-'+b);await expect(id('lab-meter-reading')).toHaveText(value);};
 await measure('fanControl','fanGround','14.00 В');await tap('lab-mode-off');await cycle(c,3);await heat(c,74);
 await tap('sandbox-cooling-head');await expect(id('sandbox-cooling-reading')).toHaveText('Головка блока: 74 дел.');await expect(id('sandbox-fan-command')).toHaveAttribute('data-requested','yes');
 await measure('fanCoilSupply','fanControl','13.80 В');await measure('fanOutput','fanGround','0.00 В');await expect(id('sandbox-fan-rotor')).toHaveAttribute('data-running','no');
 await tap('lab-mode-clamp');await tap('sandbox-clamp-fanMotor');await expect(id('lab-meter-reading')).toHaveText('0.00 А');await testInfo.attach('vaz2111-command-no-current',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await cycle(c,2);await heat(c,100);await state('stopped');
 await tap('sandbox-power');await tap('sandbox-cooling-cool');await tap('sandbox-cooling-cool');await heat(c,20);
 // Replacing the electric motor does not fix the relay contacts.
 await tap('sandbox-cooling-fanMotor');await tap('sandbox-cooling-remove');await tap('sandbox-cooling-replacement');
 await tap('sandbox-power');await tap('sandbox-start');await cycle(c,5);await heat(c,100);await state('stopped');
 await tap('sandbox-power');await tap('sandbox-cooling-cool');await tap('sandbox-cooling-cool');await tap('sandbox-cooling-fanRelay');await tap('sandbox-cooling-remove');await tap('sandbox-cooling-bench');
 await measure('fanRelayTestA','fanRelayTestB','OL','ohm');await testInfo.attach('vaz2111-relay-contacts-open',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-cooling-replacement');await tap('sandbox-power');await tap('sandbox-start');await cycle(c,3);await heat(c,74);await expect(id('sandbox-fan-rotor')).toHaveAttribute('data-running','yes');
 await cycle(c,1);await heat(c,74);await message('Температура стабилизировалась');await measure('fanOutput','fanGround','13.80 В');await tap('lab-mode-clamp');await tap('sandbox-clamp-fanMotor');await expect(id('lab-meter-reading')).toHaveText('5.52 А');
 await testInfo.attach('vaz2111-fan-recovered',{body:await page.screenshot(),contentType:'image/png'});await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Температура стабилизировалась');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle cooling: BFQ mapped thermostat command without current, connector repair',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const catalog=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 await debugSandboxCase(page,catalog.cases.findIndex(x=>x.uid==='sandbox.skodaBfq.overheat.heaterConnector'),'Мотор греется','vehicle.model.skoda-octavia-a4-bfq');const normal=await playerSlots(page);
 await tap('sandbox-start');await state('running');await tap('sandbox-zone-cooling');await expect(id('sandbox-mapped-cooling')).toBeVisible();await expect(id('sandbox-electric-fan')).toHaveCount(0);
 await tap('bag-open-panel');await tap('bag-mapped-scanner');await tap('bag-open-panel');await tap('bag-meter');await tap('mapped-scanner');
 const current=async(value)=>{await tap('lab-mode-clamp');await tap('sandbox-clamp-mappedHeater');await expect(id('lab-meter-reading')).toHaveText(value);};
 const status=async(value)=>expect(id('mapped-output')).toHaveAttribute('data-state',value);
 await tap('mapped-cycle');await status('normal');await expect(id('mapped-g62')).toHaveText('85');await expect(id('mapped-request')).toHaveText('Нет');await current('0.00 А');
 await tap('sandbox-regime-raised');await tap('mapped-cycle');await status('high');await expect(id('mapped-target')).toHaveText('65');await expect(id('mapped-g62')).toHaveText('93');await expect(id('mapped-g83')).toHaveText('50');await expect(id('mapped-outlet')).toHaveText('50');await expect(id('mapped-request')).toHaveText('Есть');await current('0.00 А');
 await id('mapped-scan').scrollIntoViewIfNeeded();await testInfo.attach('bfq-thermal-command-no-current',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('mapped-scanner');await tap('sandbox-finish');await message('Мотор ещё не держит');
 const stopCold=async()=>{await tap('sandbox-start');await state('stopped');await tap('mapped-cool');await expect(id('mapped-heat')).toHaveText('20');await tap('sandbox-power');};
 const resistance=async(value)=>{await tap('lab-mode-ohm');await tap('lab-diagram-mappedTestA');await tap('lab-diagram-mappedTestB');await expect(id('lab-meter-reading')).toHaveText(value);await tap('lab-mode-off');};
 const load=async()=>{await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-regime-raised');await tap('mapped-cycle');};
 await stopCold();await tap('mapped-part-thermostat');await resistance('15.00 Ом');await tap('mapped-replace');await load();await status('high');
 await stopCold();await tap('mapped-part-connector');await tap('lab-mode-ohm');await tap('lab-diagram-mappedTestA');await tap('lab-diagram-mappedTestB');await expect(id('lab-meter-reading')).toHaveText('OL');await testInfo.attach('bfq-mapped-connector-open',{body:await page.screenshot(),contentType:'image/png'});await tap('lab-mode-off');await tap('mapped-reinstall');await load();await status('high');
 await stopCold();await tap('mapped-part-connector');await tap('mapped-replace');await load();await status('normal');await tap('mapped-scanner');await expect(id('mapped-g62')).toHaveText('63');await expect(id('mapped-g83')).toHaveText('38');await expect(id('mapped-request')).toHaveText('Есть');await tap('lab-mode-clamp');await tap('sandbox-clamp-mappedHeater');await expect(id('lab-meter-reading')).toHaveText(/0\.[1-9]\d А/);
 await id('mapped-scan').scrollIntoViewIfNeeded();await testInfo.attach('bfq-mapped-thermal-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('mapped-scanner');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Температура стабилизировалась');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
