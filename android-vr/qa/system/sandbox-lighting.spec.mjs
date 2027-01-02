import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {watchErrors,playerSlots} from '../family/support.mjs';
import {debugSandboxCase,sandboxControls} from './sandboxSupport.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
const meter=async({tap})=>{await tap('bag-open-panel');await tap('bag-meter');await tap('lab-mode-V');};
const pair=async({id,tap},a,b,value,mode='V')=>{await tap('lab-mode-'+mode);await tap('lab-diagram-'+a);await tap('lab-diagram-'+b);await expect(id('lab-meter-reading')).toHaveText(value);};
const clamp=async({id,tap},wire,value)=>{await tap('lab-mode-clamp');await tap('sandbox-clamp-'+wire);await expect(id('lab-meter-reading')).toHaveText(value);};
const lights=async({tap})=>{await tap('sandbox-zone-lighting');await tap('sandbox-light-switch');};
test('Whole vehicle lighting: local ground, two independent branches and physical restoration',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,14,'Плохо светят фары');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-start');await state('running');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','dim');
 await pair(c,'leftLampPlus','leftLampMinus','13.80 В');await pair(c,'lampPlus','lampMinus','10.24 В');
 await pair(c,'lampMinus','batteryMinus','3.56 В');await pair(c,'leftLampMinus','batteryMinus','0.00 В');
 await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('two-headlamps-drop',{body:await page.screenshot(),contentType:'image/png'});
 await clamp(c,'leftLamp','4.60 А');await clamp(c,'lamp','3.41 А');
 await tap('sandbox-finish');await message('Освещение ещё не восстановлено');
 await tap('sandbox-lamp-ground-right');await message('Останови двигатель');
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 await tap('sandbox-lamp-ground-left');await tap('contact-area-face');await expect(id('contact-inspection')).toContainText('Видимых повреждений');await tap('contact-method-clean');await tap('contact-area-face');await tap('contact-area-seat');await tap('contact-assemble');
 await tap('sandbox-lamp-ground-right');await tap('contact-area-face');await expect(id('contact-inspection')).toContainText('Поверхностная плёнка');await tap('sandbox-power');await message('Сначала собери контакт массы фары');
 await tap('contact-method-reseat');await tap('contact-assemble');await tap('sandbox-power');await tap('sandbox-start');await lights(c);await pair(c,'lampMinus','batteryMinus','3.56 В');await tap('lab-mode-off');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-lamp-ground-right');await tap('contact-area-face');await tap('contact-area-seat');await id('contact-inspection').scrollIntoViewIfNeeded();await testInfo.attach('right-ground-inspection',{body:await page.screenshot(),contentType:'image/png'});
 await tap('contact-method-clean');await tap('contact-area-face');await tap('contact-area-seat');await tap('contact-assemble');await tap('sandbox-power');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'lampPlus','lampMinus','12.48 В');await pair(c,'leftLampPlus','leftLampMinus','12.48 В');await pair(c,'lampMinus','batteryMinus','0.00 В');
 await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('two-headlamps-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Обе фары работают');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
test('Whole vehicle lighting: weak common source affects both branches',async({page})=>{
 test.setTimeout(90000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,0,'Не заводится');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-start');await state('noCrank');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','dim');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','dim');
 await expect(id('sandbox-lights')).toHaveAttribute('data-power','37');await pair(c,'lampPlus','lampMinus','7.56 В');await pair(c,'leftLampPlus','leftLampMinus','7.56 В');await pair(c,'lampMinus','batteryMinus','0.00 В');await pair(c,'leftLampMinus','batteryMinus','0.00 В');await clamp(c,'leftLamp','2.52 А');await clamp(c,'lamp','2.52 А');
 await tap('lab-mode-off');await tap('sandbox-finish');await message('Жалоба клиента осталась');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle lighting: independent fuse, manual probes and replacement',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,15,'Плохо светят фары');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-start');await state('running');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','off');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'leftLampPlus','leftLampMinus','0.00 В');await pair(c,'lampPlus','lampMinus','13.80 В');
 await pair(c,'leftFuseIn','leftFuseOut','13.80 В');await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('left-fuse-voltage-drop',{body:await page.screenshot(),contentType:'image/png'});
 await pair(c,'rightFuseIn','rightFuseOut','0.00 В');await tap('sandbox-finish');await message('Освещение ещё не восстановлено');
 await tap('sandbox-fuse-remove-left');await message('Останови двигатель');
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 await tap('sandbox-fuse-remove-right');await pair(c,'fuseTestA','fuseTestB','0.00 Ом','ohm');await tap('lab-mode-off');await tap('sandbox-fuse-replacement');
 await tap('sandbox-fuse-remove-left');await pair(c,'fuseTestA','fuseTestB','OL','ohm');await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('removed-fuse-ohms',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-power');await message('Сначала установи предохранитель');await tap('lab-mode-off');await tap('sandbox-fuse-original');await tap('sandbox-power');await tap('sandbox-start');await lights(c);await pair(c,'leftFuseIn','leftFuseOut','13.80 В');await tap('lab-mode-off');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-fuse-remove-left');await tap('sandbox-fuse-replacement');await tap('sandbox-power');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'leftFuseIn','leftFuseOut','0.00 В');await pair(c,'leftLampPlus','leftLampMinus','12.48 В');await pair(c,'lampPlus','lampMinus','12.48 В');
 await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('fuse-restored-light',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Обе фары работают');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle lighting: positive connector voltage drop and compatible terminal replacement',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,16,'Плохо светят фары');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-start');await state('running');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','dim');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'leftLampPlus','leftLampMinus','10.24 В');await pair(c,'lampPlus','lampMinus','13.80 В');await pair(c,'leftLampMinus','batteryMinus','0.00 В');await pair(c,'leftFuseOut','leftLampPlus','3.56 В');await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('left-supply-drop',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-finish');await message('Освещение ещё не восстановлено');await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 await tap('sandbox-lamp-ground-left');await tap('contact-area-face');await expect(id('contact-inspection')).toContainText('Видимых повреждений');await tap('contact-method-clean');await tap('contact-area-face');await tap('contact-area-seat');await tap('contact-assemble');
 await tap('sandbox-lamp-supply-left');await tap('contact-area-face');await expect(id('contact-inspection')).toContainText('Питтинг, потемнение и потеря металла');await tap('sandbox-power');await message('Сначала собери разъём питания фары');await tap('contact-method-reseat');await tap('contact-assemble');await tap('sandbox-power');await tap('sandbox-start');await lights(c);
 await pair(c,'leftFuseOut','leftLampPlus','3.56 В');await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-lamp-supply-left');await tap('contact-area-face');await tap('contact-area-seat');await id('contact-inspection').scrollIntoViewIfNeeded();await testInfo.attach('damaged-terminal',{body:await page.screenshot(),contentType:'image/png'});
 await tap('contact-method-replace');await tap('contact-part-B');await message('Не совпадает класс или геометрия');await tap('contact-part-A');await tap('contact-area-seat');await message('Сначала закрепи клемму');await tap('contact-area-face');await tap('contact-area-seat');await tap('contact-assemble');await tap('sandbox-power');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'leftFuseOut','leftLampPlus','0.00 В');await pair(c,'leftLampPlus','leftLampMinus','12.48 В');await pair(c,'lampPlus','lampMinus','12.48 В');
 await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('supply-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Обе фары работают');await expect(id('sandbox-done')).toContainText('без награды');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle lighting: isolated harness trace, section probes and physical splice',async({page},testInfo)=>{
 test.setTimeout(240000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,17,'Плохо светят фары');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-start');await state('running');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','off');
 await pair(c,'rightFuseIn','rightFuseOut','0.00 В');await pair(c,'rightFuseOut','lampPlus','13.80 В');await pair(c,'lampMinus','batteryMinus','0.00 В');
 await tap('sandbox-finish');await message('Освещение ещё не восстановлено');
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 const tool=async name=>{await tap('bag-open-panel');await tap('bag-harness-'+name);await expect(id('sandbox-harness-work')).toBeVisible();};
 const ends=async()=>{await tap('harness-end-F1');await tap('harness-end-L1');};
 const two=async(a,b)=>{await tap('harness-node-'+a);await expect(id('harness-first-probe')).toHaveText(a);await tap('harness-node-'+b);};
 // Same toolkit and healthy independent branch; no forced cut or diagnosis.
 await tap('sandbox-harness-left');await ends();await tool('receiver');await tap('harness-transmitter');await tap('harness-node-X3');await expect(id('harness-tone-X3')).toContainText('Устойчивый тон');
 await tap('harness-transmitter');await tool('tester');await two('X2','X3');await expect(id('harness-reading-s2')).toContainText('малое R');
 await ends();await tap('sandbox-harness-back');await tap('sandbox-harness-right');await ends();await tap('sandbox-power');await message('Сначала собери открытый жгут');
 await tool('receiver');await tap('harness-transmitter');await tap('harness-node-X2');await tap('harness-node-X3');await tap('harness-node-N1');
 await expect(id('harness-tone-X2')).toContainText('Устойчивый тон');await expect(id('harness-tone-X3')).toContainText('Тона нет');await expect(id('harness-tone-N1')).toContainText('Слабая наводка');
 await tap('harness-transmitter');await tool('tester');await tap('harness-node-X2');await tap('harness-node-N1');await expect(id('harness-first-probe')).toHaveText('X2');await tap('harness-node-X3');await expect(id('harness-reading-s2')).toContainText('OL');
 await id('harness-node-X2').scrollIntoViewIfNeeded();await testInfo.attach('isolated-wire-trace',{body:await page.screenshot(),contentType:'image/png'});
 await tool('cutters');const section=id('harness-segment-s2');await section.scrollIntoViewIfNeeded();const point=await section.locator('path[data-wire-hit]').evaluate(el=>{const p=el.getPointAtLength(el.getTotalLength()/2).matrixTransform(el.getScreenCTM());return {x:p.x,y:p.y};});await page.touchscreen.tap(point.x,point.y);await message('удалён');
 await tap('harness-wire-B');await message('не соответствует');await tap('harness-wire-A');
 const joints=async()=>{await tap('harness-joint-left');await tap('harness-joint-right');};
 await tool('stripper');await joints();await tool('sleeve');await joints();await tool('pliers');await tap('harness-joint-left');await message('Пассатижи');
 await tool('crimper');await joints();await tool('heater');await tap('harness-joint-left');await id('harness-joint-left').scrollIntoViewIfNeeded();await testInfo.attach('wire-heat-shrink',{body:await page.screenshot(),contentType:'image/png'});await tap('harness-joint-right');
 await tool('inspect');await joints();await tap('sandbox-power');await message('Сначала собери открытый жгут');await ends();
 // Reopen repaired harness, measure it independently and reassemble without reviving defect.
 await tap('sandbox-harness-reopen');await ends();await tool('tester');await two('X2','X3');await expect(id('harness-reading-s2')).toContainText('малое R');await ends();await tap('sandbox-harness-back');
 await tap('sandbox-power');await tap('sandbox-light-switch');
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'rightFuseOut','lampPlus','0.00 В');await pair(c,'lampPlus','lampMinus','12.48 В');await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('wire-restored-light',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Обе фары работают');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle lighting: continuous tone, resistive harness and wrong section recovery',async({page},testInfo)=>{
 test.setTimeout(300000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,18,'Плохо светят фары');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-start');await state('running');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','dim');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'leftFuseIn','leftFuseOut','0.00 В');await pair(c,'leftFuseOut','leftLampPlus','3.56 В');await pair(c,'leftLampMinus','batteryMinus','0.00 В');await pair(c,'leftLampPlus','leftLampMinus','10.24 В');
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 // A healthy accessible connector is not the resistive wire hidden in the same electrical span.
 await tap('sandbox-lamp-supply-left');await tap('contact-area-face');await expect(id('contact-inspection')).toContainText('Видимых повреждений');await tap('contact-method-reseat');await tap('contact-assemble');
 await tap('sandbox-harness-left');await expect(id('sandbox-harness-work')).toContainText('Жгут левой фары');
 const tool=async name=>{await tap('bag-open-panel');await tap('bag-harness-'+name);await expect(id('sandbox-harness-work')).toBeVisible();};
 const ends=async()=>{await tap('harness-end-F1');await tap('harness-end-L1');};
 const joints=async()=>{await tap('harness-joint-left');await tap('harness-joint-right');};
 const cut=async section=>{await tool('cutters');const target=id('harness-segment-'+section);await target.scrollIntoViewIfNeeded();const p=await target.locator('path[data-wire-hit]').evaluate(el=>{const v=el.getPointAtLength(el.getTotalLength()/2).matrixTransform(el.getScreenCTM());return {x:v.x,y:v.y};});await page.touchscreen.tap(p.x,p.y);await message('удалён');};
 const splice=async(capture=false)=>{await tap('harness-wire-A');await tool('stripper');await joints();await tool('sleeve');await joints();await tool('crimper');await joints();await tool('heater');await tap('harness-joint-left');if(capture){await expect(id('harness-node-X3')).toHaveCount(0);await expect(id('harness-active-section')).toContainText('X3 — X4');await id('harness-joint-left').scrollIntoViewIfNeeded();await testInfo.attach('compact-splice',{body:await page.screenshot(),contentType:'image/png'});}await tap('harness-joint-right');await tool('inspect');await joints();await ends();};
 await ends();await tool('receiver');await tap('harness-transmitter');await tap('harness-node-X3');await tap('harness-node-X4');
 await expect(id('harness-tone-X3')).toContainText('Устойчивый тон');await expect(id('harness-tone-X4')).toContainText('Устойчивый тон');await tap('harness-transmitter');
 await tool('tester');await tap('harness-node-X3');await tap('harness-node-X4');await expect(id('harness-reading-s3')).toContainText('Повышенное сопротивление');
 await tap('harness-node-F1');await tap('harness-node-X1');await expect(id('harness-reading-s0')).toContainText('малое R');await id('harness-node-X3').scrollIntoViewIfNeeded();await testInfo.attach('resistive-harness-steady-tone',{body:await page.screenshot(),contentType:'image/png'});
 // Wrong physical repair is permitted, but does not fix the complaint. No hidden correctness gate.
 await cut('s0');await splice();await tap('sandbox-harness-back');await tap('sandbox-power');await tap('sandbox-start');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','dim');await pair(c,'leftFuseOut','leftLampPlus','3.56 В');await tap('lab-mode-off');await tap('sandbox-finish');await message('Освещение ещё не восстановлено');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-harness-left');await ends();await cut('s3');await splice(true);
 await tap('sandbox-harness-back');await tap('sandbox-power');await lights(c);
 // lights() selects the already-visible lighting zone then switches the original load on.
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'leftFuseOut','leftLampPlus','0.00 В');await pair(c,'leftLampPlus','leftLampMinus','12.48 В');await pair(c,'lampPlus','lampMinus','12.48 В');await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('resistive-harness-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Обе фары работают');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Whole vehicle lighting: common direct switch, isolated specimen and two lamp restoration',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,message}=c;
 await debugSandboxCase(page,19,'Плохо светят фары');const normal=await playerSlots(page);
 await meter(c);await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','off');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','off');
 await pair(c,'batteryPlus','batteryMinus','12.60 В');await pair(c,'leftFuseIn','leftFuseOut','0.00 В');await pair(c,'rightFuseIn','batteryMinus','0.00 В');
 await clamp(c,'lamp','0.00 А');await clamp(c,'leftLamp','0.00 А');
 await tap('sandbox-switch-open');await pair(c,'switchIn','switchOut','12.60 В');
 await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('common-switch-open-drop',{body:await page.screenshot(),contentType:'image/png'});await pair(c,'switchOut','batteryMinus','0.00 В');
 await tap('sandbox-switch-remove');await message('Останови двигатель');
 await tap('lab-mode-off');await tap('sandbox-power');await tap('sandbox-switch-remove');
 await pair(c,'switchTestA','switchTestB','OL','ohm');await tap('sandbox-switch-bench');await expect(id('lab-meter-reading')).toHaveText('OL');
 await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('switch-isolated-on-open',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-power');await message('Сначала установи переключатель');await tap('lab-mode-off');
 await tap('sandbox-switch-original');await tap('sandbox-switch-install');await tap('sandbox-power');await tap('sandbox-switch-back');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','off');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','off');await tap('sandbox-finish');await message('Освещение ещё не восстановлено');
 await tap('sandbox-switch-open');await tap('sandbox-power');await tap('sandbox-switch-remove');await tap('sandbox-switch-replacement');await tap('sandbox-switch-install');
 // The same detached specimen now has an actual conducting ON state; OFF still reads OL.
 await tap('sandbox-switch-remove');await pair(c,'switchTestA','switchTestB','OL','ohm');await tap('sandbox-switch-bench');await expect(id('lab-meter-reading')).toHaveText('0.00 Ом');
 await tap('lab-mode-off');await tap('sandbox-switch-replacement');await tap('sandbox-switch-install');await tap('sandbox-switch-back');await tap('sandbox-power');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'leftFuseIn','leftFuseOut','0.00 В');await pair(c,'leftLampPlus','leftLampMinus','12.48 В');await pair(c,'lampPlus','lampMinus','12.48 В');
 await tap('sandbox-switch-open');await pair(c,'switchIn','switchOut','0.00 В');await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('switch-restored-lamps',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Обе фары работают');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});


test('Whole vehicle lighting: resistive common switch, shared load and isolated resistance',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await debugSandboxCase(page,20,'Плохо светят фары');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-start');await state('running');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','dim');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','dim');
 await pair(c,'leftLampPlus','leftLampMinus','9.86 В');await pair(c,'lampPlus','lampMinus','9.86 В');await pair(c,'leftFuseIn','leftFuseOut','0.00 В');await pair(c,'lampMinus','batteryMinus','0.00 В');
 await clamp(c,'leftLamp','3.29 А');await clamp(c,'lamp','3.29 А');
 await tap('sandbox-switch-open');await pair(c,'switchIn','switchOut','3.94 В');
 await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('resistive-switch-loaded-drop',{body:await page.screenshot(),contentType:'image/png'});
 await pair(c,'switchOut','batteryMinus','9.86 В');
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-switch-remove');
 await pair(c,'switchTestA','switchTestB','OL','ohm');await tap('sandbox-switch-bench');await expect(id('lab-meter-reading')).toHaveText('0.60 Ом');
 await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('resistive-switch-isolated',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-switch-original');await tap('sandbox-switch-install');await tap('sandbox-power');await tap('sandbox-switch-back');await tap('sandbox-start');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','dim');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','dim');
 await tap('sandbox-finish');await message('Освещение ещё не восстановлено');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-switch-open');await tap('sandbox-switch-remove');await tap('sandbox-switch-replacement');await tap('sandbox-switch-install');await tap('sandbox-switch-back');await tap('sandbox-power');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'leftLampPlus','leftLampMinus','12.48 В');await pair(c,'lampPlus','lampMinus','12.48 В');await tap('sandbox-switch-open');await pair(c,'switchIn','switchOut','0.00 В');
 await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('resistive-switch-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Обе фары работают');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Passat RP lighting: independent low beam fuse and functional restoration',async({page},testInfo)=>{
 test.setTimeout(150000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const index=data.cases.findIndex(row=>row.uid==='sandbox.passatB3.lighting.rightFuse');
 await debugSandboxCase(page,index,'Плохо светят фары','vehicle.model.vw-passat-b3-rp');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-start');await state('running');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','off');
 await expect(id('sandbox-switch-open')).toHaveCount(0);
 await pair(c,'leftLampPlus','leftLampMinus','13.80 В');await pair(c,'lampPlus','lampMinus','0.00 В');
 await pair(c,'rightFuseIn','rightFuseOut','13.80 В');await clamp(c,'lamp','0.00 А');await clamp(c,'leftLamp','4.60 А');
 await id('sandbox-fuse-box').scrollIntoViewIfNeeded();await testInfo.attach('rp-fuse-under-load',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-finish');await message('Освещение ещё не восстановлено');
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 // The healthy adjacent fuse does not cure the complaint.
 await tap('sandbox-fuse-remove-left');await pair(c,'fuseTestA','fuseTestB','0.00 Ом','ohm');await tap('lab-mode-off');await tap('sandbox-fuse-replacement');
 await tap('sandbox-fuse-remove-right');await pair(c,'fuseTestA','fuseTestB','OL','ohm');await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('rp-detached-fuse',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-fuse-original');await tap('sandbox-power');await tap('sandbox-start');await lights(c);await expect(id('sandbox-light-right')).toHaveAttribute('data-state','off');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-fuse-remove-right');await tap('sandbox-fuse-replacement');
 await tap('sandbox-power');await tap('sandbox-start');await lights(c);
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'rightFuseIn','rightFuseOut','0.00 В');await pair(c,'lampPlus','lampMinus','13.80 В');await pair(c,'leftLampPlus','leftLampMinus','13.80 В');
 await id('sandbox-light-right').scrollIntoViewIfNeeded();await testInfo.attach('rp-low-beam-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Обе фары работают');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Mercedes W201 lighting: four independent H4 fuses and high beam indication',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 const index=data.cases.findIndex(row=>row.uid==='sandbox.w201.lighting.rightHighFuse');
 await debugSandboxCase(page,index,'Плохо светят фары','vehicle.model.mb-w201-190e');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-start');await state('running');await tap('sandbox-zone-lighting');await tap('sandbox-beam-low');
 for(const fuse of ['left','right','leftHigh','rightHigh'])await expect(id('sandbox-fuse-remove-'+fuse)).toBeVisible();
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'lampPlus','lampMinus','13.80 В');await tap('sandbox-finish');await message('Освещение ещё не восстановлено');
 // Probes remain physically on the low beam terminals after switching.
 await tap('sandbox-beam-high');await expect(id('lab-meter-reading')).toHaveText('0.00 В');
 await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','off');await expect(id('sandbox-high-indicator')).toHaveAttribute('data-state','off');
 await pair(c,'rightHighFuseIn','rightHighFuseOut','13.80 В');await pair(c,'lampHighPlus','lampMinus','0.00 В');await pair(c,'leftLampHighPlus','leftLampMinus','13.80 В');
 await clamp(c,'leftLampHigh','5.02 А');await clamp(c,'lampHigh','0.00 А');
 await id('sandbox-fuse-box').scrollIntoViewIfNeeded();await testInfo.attach('w201-four-fuses',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-start');await tap('sandbox-power');
 await tap('sandbox-fuse-remove-right');await pair(c,'fuseTestA','fuseTestB','0.00 Ом','ohm');await tap('lab-mode-off');await tap('sandbox-fuse-replacement');
 await tap('sandbox-fuse-remove-rightHigh');await pair(c,'fuseTestA','fuseTestB','OL','ohm');await id('lab-meter-reading').scrollIntoViewIfNeeded();await testInfo.attach('w201-right-high-open',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-fuse-original');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-beam-high');await expect(id('sandbox-high-indicator')).toHaveAttribute('data-state','off');await tap('sandbox-finish');await message('Освещение ещё не восстановлено');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-fuse-remove-rightHigh');await tap('sandbox-fuse-replacement');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-beam-high');
 await expect(id('sandbox-high-indicator')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-left')).toHaveAttribute('data-state','on');await expect(id('sandbox-light-right')).toHaveAttribute('data-state','on');
 await pair(c,'rightHighFuseIn','rightHighFuseOut','0.00 В');await pair(c,'lampHighPlus','lampMinus','13.80 В');await tap('sandbox-beam-low');await expect(id('lab-meter-reading')).toHaveText('0.00 В');await expect(id('sandbox-high-indicator')).toHaveAttribute('data-state','off');
 await pair(c,'lampPlus','lampMinus','13.80 В');await tap('sandbox-beam-high');await id('sandbox-high-indicator').scrollIntoViewIfNeeded();await testInfo.attach('w201-high-indicator-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Обе фары работают');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('VAZ-2111 lighting: K5 command but no contacts, low beams retained',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const data=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
 await debugSandboxCase(page,data.cases.findIndex(row=>row.uid==='sandbox.vaz2111.lighting.highRelay'),'Плохо светят фары','vehicle.model.vaz-2111-15');const normal=await playerSlots(page);
 await meter(c);await tap('sandbox-start');await state('running');await tap('sandbox-zone-lighting');await tap('sandbox-beam-low');
 await expect(id('sandbox-fuse-box')).toContainText('F12');await expect(id('sandbox-bulb-left-low')).toHaveAttribute('data-state','on');await expect(id('sandbox-bulb-right-low')).toHaveAttribute('data-state','on');
 await tap('sandbox-beam-high');await expect(id('sandbox-bulb-right-low')).toHaveAttribute('data-state','on');await expect(id('sandbox-bulb-right-high')).toHaveAttribute('data-state','off');await expect(id('sandbox-high-indicator')).toHaveAttribute('data-state','off');
 await pair(c,'lightRelayHighCommand','lightRelayHighGround','13.80 В');await pair(c,'lightRelayHighSupply','lightRelayHighOut','13.80 В');await pair(c,'rightHighFuseIn','rightHighFuseOut','0.00 В');
 await id('sandbox-relay-box').scrollIntoViewIfNeeded();await testInfo.attach('vaz-k5-voltage-drop',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await message('Освещение ещё не восстановлено');
 await tap('sandbox-start');await tap('sandbox-power');
 await tap('sandbox-relay-remove-low');await tap('sandbox-light-relay-replacement');await tap('sandbox-light-relay-install');
 await tap('sandbox-relay-remove-high');await pair(c,'lightRelayBenchA','lightRelayBenchB','OL','ohm');await tap('sandbox-light-relay-command');await expect(id('lab-meter-reading')).toHaveText('OL');
 await id('sandbox-light-relay-bench').scrollIntoViewIfNeeded();await testInfo.attach('vaz-k5-bench-open',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-light-relay-original');await tap('sandbox-light-relay-install');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-beam-high');await expect(id('sandbox-bulb-right-high')).toHaveAttribute('data-state','off');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-relay-remove-high');await tap('sandbox-light-relay-replacement');await tap('sandbox-light-relay-install');await tap('sandbox-power');await tap('sandbox-start');await tap('sandbox-beam-high');
 for(const side of ['left','right'])for(const beam of ['low','high'])await expect(id('sandbox-bulb-'+side+'-'+beam)).toHaveAttribute('data-state','on');
 await expect(id('sandbox-high-indicator')).toHaveAttribute('data-state','on');await pair(c,'lightRelayHighSupply','lightRelayHighOut','0.00 В');await pair(c,'lampHighPlus','lampMinus','13.80 В');await pair(c,'lampPlus','lampMinus','13.80 В');
 await id('sandbox-bulb-right-high').scrollIntoViewIfNeeded();await testInfo.attach('vaz-four-lamps-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('lab-mode-off');await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Обе фары работают');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
