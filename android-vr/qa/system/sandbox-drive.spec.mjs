import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {watchErrors} from '../family/support.mjs';
import {acceptFirstOrder,aimAndUseFast,walkToFast,aimAndUseTouch,walkToTouch} from '../family/spatial.mjs';
const data=JSON.parse(readFileSync(new URL('../../game/src/data/entities/worldObjects.json',import.meta.url),'utf8'))['world.object.sandboxVehicle'].fixedAnchor;
const title='ВАЗ-2101 · заказ клиента';
async function openCar(page,touch=false){
 const id=n=>page.getByTestId(n);
 if(await id('diagnostic-panel').isVisible())await (touch?id('panel-close').tap():id('panel-close').click());
 const walk=touch?walkToTouch:walkToFast,aim=touch?aimAndUseTouch:aimAndUseFast;
 for(const [x,z] of [[2.0,3.5],[2.0,6.25],[0,7.4]])await walk(page,x,z);
 await aim(page,data.x,data.y,data.z,title);
 await expect(id('sandboxDrive-caption')).toBeFocused();
 await expect(id('sandbox-complaint')).toHaveText('Не заводится');
 const zones=['starting','ignition','fuel','mechanical','charging'];
 for(const k of zones)await expect(id('sandbox-zone-'+k)).toBeVisible();
}
test.use({hasTouch:true});
test('Whole vehicle no-start: three hidden cases, physical entry, wrong repair, real function and persistence',async({page},testInfo)=>{
 test.setTimeout(240000);page.setDefaultTimeout(15000);const errors=watchErrors(page),id=n=>page.getByTestId(n),click=async n=>id(n).click(),state=async x=>expect(id('sandbox-engine')).toHaveAttribute('data-state',x);
 const slots=async()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('contact-save-v1')||'null');return s?{xp:s.xp,history:s.history.length,sandbox:s.sandbox?{done:s.sandbox.done,index:s.sandbox.index}:null}:null});
 await page.goto('/');await acceptFirstOrder(page);await openCar(page);
 await click('sandbox-start');await state('noCrank');
 await click('sandbox-zone-fuel');await click('sandbox-fuel');await expect(id('sandbox-message')).toContainText('проворачивал');
 await click('sandbox-finish');await expect(id('sandbox-message')).toContainText('Жалоба клиента осталась');
 await click('bag-open-panel');await click('bag-meter');await expect(id('sandbox-vehicle')).toBeVisible();
 await click('lab-mode-V');await click('lab-diagram-batteryPlus');await click('lab-diagram-batteryMinus');await expect(id('lab-meter-reading')).toHaveText('7.74 В');
 await click('lab-mode-clamp');await click('sandbox-clamp-starter');await expect(id('lab-meter-reading')).toHaveText('77.42 А');
 await click('sandbox-start');await click('lab-mode-off');await click('sandbox-power');
 // Replacing an intact coil is allowed, but it leaves the weak battery.
 await click('sandbox-zone-ignition');await click('sandbox-ignition-remove-coil');await click('sandbox-ignition-replacement');await click('sandbox-ignition-install');
 await click('sandbox-power');await click('sandbox-start');await state('noCrank');
 await click('sandbox-start');await click('sandbox-power');await click('sandbox-zone-starting');await click('sandbox-battery-detach');
 await click('sandbox-charger-plus');await click('sandbox-charger-minus');await click('sandbox-charger-cycle');
 await click('sandbox-charger-remove-red');await click('sandbox-charger-remove-black');await click('sandbox-battery-reconnect');await click('sandbox-power');await click('sandbox-start');await state('running');
 await click('sandbox-zone-charging');await click('lab-mode-V');await click('lab-diagram-generatorPlus');await click('lab-diagram-batteryMinus');await expect(id('lab-meter-reading')).toHaveText('14.10 В');await click('lab-mode-off');
 await testInfo.attach('whole-vehicle-running',{body:await page.screenshot(),contentType:'image/png'});
 await click('sandbox-finish');await expect(id('sandbox-done')).toBeVisible();await expect.poll(slots).toEqual({xp:100,history:0,sandbox:{done:true,index:0}});
 await click('sandbox-next');await state('stopped');await expect(id('sandbox-complaint')).toHaveText('Не заводится');await click('sandbox-start');await state('cranking');
 // Same map and systems; an intact source and starter now behave differently.
 await click('sandbox-zone-fuel');await click('sandbox-fuel');await expect(id('sandbox-message')).toContainText('подача топлива присутствует');
 await click('sandbox-zone-mechanical');await click('sandbox-compression');await expect(id('sandbox-message')).toContainText('четырёх цилиндров');
 await click('bag-open-panel');await click('bag-meter');await click('lab-mode-V');await click('lab-diagram-starterPlus');await click('lab-diagram-starterMinus');await expect(id('lab-meter-reading')).toHaveText('10.96 В');
 await click('lab-mode-off');await click('sandbox-start');await click('sandbox-power');
 await click('sandbox-zone-ignition');await click('sandbox-ignition-remove-coil');await click('sandbox-ignition-probe-a');await click('sandbox-ignition-probe-b');await expect(id('sandbox-ignition-reading')).toContainText('OL');
 await click('sandbox-ignition-clear');await click('sandbox-ignition-original');await click('sandbox-ignition-install');await click('sandbox-power');await click('sandbox-start');await state('cranking');
 // Persist the same hidden case across reload and use real mobile input to reopen.
 await click('sandbox-start');await click('sandbox-close');await page.reload();await expect(id('workshop-canvas')).toHaveAttribute('data-ready','true');await expect(id('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
 await page.setViewportSize({width:390,height:844});await openCar(page,true);
 await state('stopped');await id('sandbox-start').tap();await state('cranking');await id('sandbox-start').tap();await id('sandbox-power').tap();
 await id('sandbox-zone-ignition').tap();await id('sandbox-ignition-remove-coil').tap();await id('sandbox-ignition-replacement').tap();await id('sandbox-ignition-install').tap();await id('sandbox-power').tap();await id('sandbox-start').tap();await state('running');
 await testInfo.attach('whole-vehicle-mobile-repaired',{body:await page.screenshot(),contentType:'image/png'});
 await id('sandbox-finish').tap();await expect(id('sandbox-done')).toBeVisible();await expect.poll(slots).toEqual({xp:200,history:0,sandbox:{done:true,index:1}});
 // Third complaint is identical; starter, spark and compression remain healthy.
 await id('sandbox-next').tap();await state('stopped');await expect(id('sandbox-complaint')).toHaveText('Не заводится');await id('sandbox-start').tap();await state('cranking');
 await id('sandbox-zone-ignition').tap();await expect(id('sandbox-ignition')).toContainText('Искра на виртуальном индикаторе присутствует');
 await id('sandbox-zone-mechanical').tap();await id('sandbox-compression').tap();await expect(id('sandbox-message')).toContainText('четырёх цилиндров');
 await id('sandbox-zone-fuel').tap();await id('sandbox-fuel').tap();await expect(id('sandbox-message')).toContainText('подача топлива отсутствует');await id('sandbox-finish').tap();await expect(id('sandbox-message')).toContainText('Жалоба клиента осталась');
 // The closed virtual fuel component can be manipulated only after stop/isolation.
 await id('sandbox-pump-remove').tap();await expect(id('sandbox-message')).toContainText('Останови двигатель');await expect(id('sandbox-pump-original')).toHaveCount(0);
 await id('sandbox-start').tap();await id('sandbox-power').tap();await id('sandbox-pump-remove').tap();
 await id('sandbox-pump-inspect').tap();await expect(id('sandbox-message')).toContainText('По внешнему виду подачу не определить');
 await id('sandbox-pump-original').tap();await id('sandbox-pump-install').tap();await id('sandbox-power').tap();await id('sandbox-start').tap();await state('cranking');
 await id('sandbox-fuel').tap();await expect(id('sandbox-message')).toContainText('подача топлива отсутствует');
 await id('sandbox-start').tap();await id('sandbox-power').tap();await id('sandbox-pump-remove').tap();await id('sandbox-pump-replacement').tap();await id('sandbox-pump-install').tap();await id('sandbox-power').tap();await id('sandbox-start').tap();await state('running');
 await id('sandbox-fuel').tap();await expect(id('sandbox-message')).toContainText('подача топлива присутствует');
 await testInfo.attach('whole-vehicle-fuel-repaired',{body:await page.screenshot(),contentType:'image/png'});
 await id('sandbox-finish').tap();await expect(id('sandbox-done')).toBeVisible();await expect(id('sandbox-next')).toHaveCount(0);await expect.poll(slots).toEqual({xp:300,history:0,sandbox:{done:true,index:2}});
 expect(errors).toEqual([]);
});
