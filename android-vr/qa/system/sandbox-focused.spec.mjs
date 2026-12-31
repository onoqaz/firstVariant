import {test,expect} from '@playwright/test';
import {watchErrors,playerSlots} from '../family/support.mjs';
import {acceptFirstOrder} from '../family/spatial.mjs';
import {openCar} from './sandboxSupport.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
async function ready(page,debug=false){
 await page.goto(debug?'/?debug=1':'/');await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-ready','true');
}
async function debugCase(page,index){
 await ready(page,true);await expect(page.getByTestId('debug-session')).toBeVisible();
 await expect.poll(()=>page.evaluate(()=>typeof window.contactDebug)).toBe('object');
 await page.evaluate(index=>window.contactDebug.loadSandbox(index),index);
 await expect.poll(()=>page.evaluate(()=>window.contactDebug.status())).toMatchObject({activity:'sandbox',sandboxIndex:index,sandboxDone:false,xp:0,cash:0,ephemeral:true});
 await openCar(page,true,'Мотор троит');
}
const controls=page=>{
 const id=n=>page.getByTestId(n),tap=n=>id(n).tap({timeout:15000}),state=x=>expect(id('sandbox-engine')).toHaveAttribute('data-state',x),message=x=>expect(id('sandbox-message')).toContainText(x);
 return {id,tap,state,message};
};
test('Whole vehicle focused: genuine normal award and isolated mechanical diagnosis',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),{id,tap,state,message}=controls(page);
 // One genuine early order, rather than reopening all six previous cases.
 await ready(page);await acceptFirstOrder(page,{touch:true});await openCar(page,true);
 await tap('sandbox-start');await state('noCrank');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-zone-starting');await tap('sandbox-battery-detach');
 await tap('sandbox-charger-plus');await tap('sandbox-charger-minus');await tap('sandbox-charger-cycle');await tap('sandbox-charger-remove-red');await tap('sandbox-charger-remove-black');await tap('sandbox-battery-reconnect');await tap('sandbox-power');await tap('sandbox-start');await state('running');
 await tap('sandbox-finish');await expect(id('sandbox-done')).toBeVisible();
 await expect.poll(async()=>{const slots=await playerSlots(page);const s=slots[0]&&JSON.parse(slots[0]);return s&&{xp:s.xp,cash:s.cash,done:s.sandbox?.done,index:s.sandbox?.index};}).toEqual({xp:100,cash:1500,done:true,index:0});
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
 await expect(id('sandbox-next')).toHaveCount(0);expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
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
