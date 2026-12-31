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
 const zones=['starting','ignition','fuel','mechanical','charging','lighting'];
 for(const k of zones)await expect(id('sandbox-zone-'+k)).toBeVisible();
}
test.use({hasTouch:true});
test('Whole vehicle: four no-start and two rough-running cases, physical repairs and persistence',async({page},testInfo)=>{
 test.setTimeout(300000);page.setDefaultTimeout(15000);const errors=watchErrors(page),id=n=>page.getByTestId(n),click=async n=>id(n).click(),state=async x=>expect(id('sandbox-engine')).toHaveAttribute('data-state',x);
 const slots=async()=>page.evaluate(()=>{const s=JSON.parse(localStorage.getItem('contact-save-v1')||'null');return s?{xp:s.xp,history:s.history.length,sandbox:s.sandbox?{done:s.sandbox.done,index:s.sandbox.index}:null}:null});
 await page.goto('/');await acceptFirstOrder(page);await openCar(page);
 await click('sandbox-start');await state('noCrank');
 await click('sandbox-zone-fuel');await click('sandbox-fuel');await expect(id('sandbox-message')).toContainText('проворачивал');
 await click('sandbox-finish');await expect(id('sandbox-message')).toContainText('Жалоба клиента осталась');
 await click('bag-open-panel');await click('bag-meter');await expect(id('sandbox-vehicle')).toBeVisible();
 await click('lab-mode-V');await click('lab-diagram-batteryPlus');await click('lab-diagram-batteryMinus');await expect(id('lab-meter-reading')).toHaveText('7.74 В');
 // Actual additional load on the same weak source: existing battery probes change, then confirm at the lamp.
 await id('sandbox-zone-lighting').tap();await id('sandbox-light-switch').tap();await expect(id('sandbox-lights')).toHaveAttribute('data-state','dim');await expect(id('sandbox-lights')).toHaveAttribute('data-power','37');await expect(id('lab-meter-reading')).toHaveText('7.56 В');
 await id('lab-mode-V').tap();await id('lab-diagram-lampPlus').tap();await id('lab-diagram-lampMinus').tap();await expect(id('lab-meter-reading')).toHaveText('7.56 В');
 await id('lab-mode-clamp').tap();await id('sandbox-clamp-lamp').tap();await expect(id('lab-meter-reading')).toHaveText('2.52 А');
 await id('sandbox-light-switch').tap();await expect(id('sandbox-lights')).toHaveAttribute('data-state','off');await expect(id('lab-meter-reading')).toHaveText('0.00 А');
 await click('lab-mode-clamp');await click('sandbox-clamp-starter');await expect(id('lab-meter-reading')).toHaveText('77.42 А');
 await click('sandbox-start');await click('lab-mode-off');await expect(id('lab-meter')).toHaveAttribute('data-compact','true');await expect(id('lab-meter-reading')).toHaveCount(0);await click('sandbox-power');
 // Healthy cable is accessible on the weak-battery variant, with no false damage cue.
 await click('sandbox-zone-starting');await click('sandbox-feed-detach');await click('contact-area-face');await expect(id('sandbox-message')).toContainText('Видимых повреждений');await click('contact-method-reseat');await click('contact-assemble');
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
 await id('sandbox-finish').tap();await expect(id('sandbox-done')).toBeVisible();await expect.poll(slots).toEqual({xp:300,history:0,sandbox:{done:true,index:2}});
 // Fourth complaint: nearly healthy battery under load, but voltage lost in the cable.
 const tap=n=>id(n).tap({timeout:15000});await tap('sandbox-next');await state('stopped');await expect(id('sandbox-complaint')).toHaveText('Не заводится');await tap('sandbox-start');await state('noCrank');
 await tap('bag-open-panel');await tap('bag-meter');await expect(id('sandbox-vehicle')).toBeVisible();
 const pair=async(a,b,expected)=>{await tap('lab-mode-V');await tap('lab-diagram-'+a);await tap('lab-diagram-'+b);await expect(id('lab-meter-reading')).toHaveText(expected);};
 await pair('batteryPlus','batteryMinus','11.42 В');await pair('starterPlus','starterMinus','7.88 В');await pair('batteryPlus','starterPlus','3.54 В');
 await tap('lab-mode-clamp');await tap('sandbox-clamp-starter');await expect(id('lab-meter-reading')).toHaveText('78.75 А');await tap('sandbox-zone-lighting');await tap('sandbox-light-switch');
 await expect(id('sandbox-lights')).toHaveAttribute('data-state','on');await expect(id('sandbox-lights')).toHaveAttribute('data-power','83');
 await pair('lampPlus','lampMinus','11.32 В');await tap('lab-mode-clamp');await tap('sandbox-clamp-lamp');await expect(id('lab-meter-reading')).toHaveText('3.77 А');
 await testInfo.attach('whole-vehicle-shared-light-load',{body:await page.screenshot(),contentType:'image/png'});await tap('lab-mode-off');
 await tap('sandbox-zone-starting');await tap('sandbox-feed-detach');await expect(id('sandbox-message')).toContainText('Останови двигатель');await expect(id('contact-inspection')).toHaveCount(0);
 await tap('sandbox-start');await tap('sandbox-power');await expect(id('sandbox-lights')).toHaveAttribute('data-state','off');await expect(id('sandbox-message')).toContainText('фары выключены');await tap('sandbox-feed-detach');await tap('contact-area-face');await expect(id('sandbox-message')).toContainText('перегрев');
 await tap('sandbox-power');await expect(id('sandbox-message')).toContainText('Соедини снятые детали');
 await tap('contact-method-reseat');await tap('contact-assemble');await tap('sandbox-power');await tap('sandbox-start');await state('noCrank');await tap('sandbox-finish');await expect(id('sandbox-message')).toContainText('Жалоба клиента осталась');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-feed-detach');await tap('contact-method-replace');await tap('contact-part-B');await expect(id('sandbox-message')).toContainText('Не совпадает');await tap('contact-part-A');await tap('contact-area-face');await tap('contact-area-seat');await tap('contact-assemble');
 // Reopening a replaced cable must not reset its installed condition.
 await tap('sandbox-feed-detach');await tap('contact-area-face');await expect(id('sandbox-message')).toContainText('Видимых повреждений');await tap('contact-method-reseat');await tap('contact-assemble');await tap('sandbox-power');await tap('sandbox-start');await state('running');
 await tap('sandbox-zone-lighting');await tap('sandbox-light-switch');await expect(id('sandbox-lights')).toHaveAttribute('data-state','on');await pair('lampPlus','lampMinus','13.80 В');await tap('lab-mode-off');
 await testInfo.attach('whole-vehicle-starter-feed-repaired',{body:await page.screenshot(),contentType:'image/png'});await tap('sandbox-finish');await expect(id('sandbox-done')).toBeVisible();await expect.poll(slots).toEqual({xp:400,history:0,sandbox:{done:true,index:3}});
 // Same full vehicle, a different public complaint. Observe, don't select a diagnosis.
 await tap('sandbox-next');await expect(id('sandbox-complaint')).toHaveText('Мотор троит');await tap('sandbox-start');await state('rough');
 await tap('sandbox-zone-ignition');await tap('sandbox-contribution-2');await expect(id('sandbox-message')).toContainText('Цилиндр 2: нет вклада');await tap('sandbox-contribution-1');await expect(id('sandbox-message')).toContainText('Цилиндр 1: вклад есть');
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression');await expect(id('sandbox-message')).toContainText('четырёх цилиндров');
 await tap('sandbox-zone-fuel');await tap('sandbox-fuel');await expect(id('sandbox-message')).toContainText('подача топлива присутствует');
 await tap('sandbox-finish');await expect(id('sandbox-message')).toContainText('Жалоба клиента осталась');await tap('sandbox-zone-ignition');await tap('sandbox-secondary-plug-2');await expect(id('sandbox-message')).toContainText('Останови двигатель');
 // Replacing a good plug is allowed but doesn't cure the faulty lead.
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-secondary-plug-2');await tap('sandbox-plug-test');await expect(id('sandbox-message')).toContainText('разряд устойчивый');await tap('sandbox-secondary-replacement');await tap('sandbox-secondary-install');await tap('sandbox-power');await tap('sandbox-start');await state('rough');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-secondary-lead-2');
 await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-ohm');await tap('lab-diagram-secondaryLeadA');await tap('lab-diagram-secondaryLeadB');await expect(id('lab-meter-reading')).toHaveText('OL');await tap('lab-record');await expect(id('lab-meter')).toContainText('OL');
 await testInfo.attach('rough-lead-isolated-ohm',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-zone-ignition');await tap('sandbox-secondary-replacement');await expect(id('sandbox-message')).toContainText('Сними щупы');await tap('lab-mode-off');
 await tap('sandbox-secondary-replacement');await tap('sandbox-secondary-install');await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-contribution-2');await expect(id('sandbox-message')).toContainText('Цилиндр 2: вклад есть');
 await tap('sandbox-finish');await expect(id('sandbox-done')).toBeVisible();await expect.poll(slots).toEqual({xp:500,history:0,sandbox:{done:true,index:4}});
 // The second rough case has the same symptom and systems but another cause.
 await tap('sandbox-next');await expect(id('sandbox-complaint')).toHaveText('Мотор троит');await tap('sandbox-start');await state('rough');
 await tap('sandbox-zone-ignition');await tap('sandbox-contribution-3');await expect(id('sandbox-message')).toContainText('Цилиндр 3: нет вклада');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-secondary-lead-3');await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-ohm');await tap('lab-diagram-secondaryLeadA');await tap('lab-diagram-secondaryLeadB');await expect(id('lab-meter-reading')).toHaveText('2500.00 Ом');await tap('lab-mode-off');
 await tap('sandbox-zone-ignition');await tap('sandbox-secondary-original');await tap('sandbox-secondary-install');await tap('sandbox-secondary-plug-3');await tap('sandbox-plug-test');await expect(id('sandbox-message')).toContainText('устойчивого разряда нет');await tap('sandbox-secondary-original');await tap('sandbox-secondary-install');await tap('sandbox-power');await tap('sandbox-start');await state('rough');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-secondary-plug-3');await tap('sandbox-secondary-replacement');await tap('sandbox-secondary-install');await tap('sandbox-secondary-plug-3');await tap('sandbox-plug-test');await expect(id('sandbox-message')).toContainText('разряд устойчивый');await tap('sandbox-secondary-original');await tap('sandbox-secondary-install');await tap('sandbox-power');await tap('sandbox-start');await state('running');await tap('sandbox-contribution-3');await expect(id('sandbox-message')).toContainText('Цилиндр 3: вклад есть');
 await testInfo.attach('rough-plug-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Мотор работает ровно');await expect(id('sandbox-next')).toHaveCount(0);await expect.poll(slots).toEqual({xp:600,history:0,sandbox:{done:true,index:5}});
 expect(errors).toEqual([]);
});
