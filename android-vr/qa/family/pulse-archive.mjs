import {test,expect} from '@playwright/test';
import {scenarioRef} from './projectRegistry.mjs';
import {controls,openDebug,debugDone,watchErrors,playerSlots,closePanel,openPanel,bagTool} from './support.mjs';
import {aimAndUseTouch} from './spatial.mjs';
export function pulseArchiveTest(title,spec){test(title,async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,scenarioRef(spec.project,spec.caseId)),normal=await playerSlots(page),canvas=page.getByTestId('workshop-canvas'),id=name=>page.getByTestId('ckp-'+name),message=page.getByTestId('message');
 const tap=el=>el.tap({timeout:15000}),use=name=>tap(id(name)),click=name=>tap(page.getByRole('button',{name,exact:true}));
 const status=async state=>{await expect(id('status')).toHaveAttribute('data-state',state);await expect(id('world-status')).toHaveAttribute('data-state',state);await expect(canvas).toHaveAttribute('data-ckp-status',state);};
 const monitor=async state=>{await expect(id('monitor')).toHaveAttribute('data-state',state);await expect(id('world-monitor')).toHaveAttribute('data-state',state);};
 const frame=async name=>{await testInfo.attach(name,{body:await page.screenshot(),contentType:'image/png'});};
 const open=async()=>{await aimAndUseTouch(page,...spec.position,spec.label);await expect(page.getByRole('dialog',{name:spec.dialog})).toBeVisible();};
 const reopen=async()=>{await closePanel(page);await open();};
 const submit=async()=>{await tap(page.getByTestId('signal-back-order'));await tap(page.getByTestId('order-issue'));};
 const connect=async(a,b)=>{await use('clear');await use('lead-A');await use('point-'+a);await use('lead-B');await use('point-'+b);};
 const samples=async lead=>[...(await id('trace-'+lead).getAttribute('d')).matchAll(/(?:M|L)[\d.]+ ([\d.]+)/g)].map(x=>x[1]);
 const flat=async lead=>{const h=await samples(lead);expect(h).toHaveLength(401);expect(new Set(h).size).toBe(1);};
 const pulses=async lead=>{const h=await samples(lead);expect(h).toHaveLength(401);expect(new Set(h).size).toBeGreaterThan(1);};
 const stopService=async()=>{await use('crank');await status('stopped');await use('power');await expect(id('power')).toHaveAttribute('aria-pressed','true');};
 expect(normal).toEqual([null,null]);await expect(canvas).toHaveAttribute('data-car-model',spec.model);await expect(canvas).toHaveAttribute('data-car-visual-style',spec.style);await expect(canvas).toHaveAttribute('data-car-body-profile',spec.body);await expect(canvas).toHaveAttribute('data-transmission-kind',spec.transmission??'automatic');
 const passport=page.getByTestId('vehicle-passport');await tap(passport.locator('summary'));for(const v of spec.passport)await expect(passport).toContainText(v);await tap(passport.locator('summary'));
 await tap(page.getByTestId('order-scheme-open'));const diagram=page.getByRole('img',{name:spec.diagram});await expect(diagram).toBeVisible();await expect(diagram.locator('[role=button]')).toHaveCount(0);await tap(page.getByTestId('scheme-inspect'));await expect(page.getByRole('dialog',{name:spec.dialog})).toBeVisible();await expect(id('scope')).toHaveCount(0);await click('Вернуться к схеме');await expect(page.getByTestId('scheme-inspect')).toBeFocused();await click('Вернуться к заказу');await closePanel(page);
 await frame(spec.style);await tap(page.getByTestId('hud-ckp'));await open();await status('running');await monitor('fault');await expect(id('scope')).toHaveCount(0);
 await bagTool(page,'ckp-scope',{touch:true});await connect('sensor','ecu');await pulses('A');await flat('B');await expect(id('trace-B')).toHaveAttribute('stroke','#f0cb79');await expect(id('actuators')).toContainText(spec.monitorFault);await frame(spec.project+'-local-vs-input');
 await connect('reference','ecu');await pulses('A');await flat('B');await use('remove-harness');await expect(message).toContainText('Останови архив');
 await stopService();await use('remove-sensor');await phase('Ремонт');await use('replace');await phase('Контроль результата');await use('power');await use('crank');await status('running');await monitor('fault');await submit();await expect(message).toContainText('Продолжай поиск');
 await reopen();await stopService();await use('remove-harness');await phase('Ремонт');await use('replace');await use('power');await use('crank');await status('running');await monitor('ok');await connect('sensor','ecu');await pulses('A');expect(await id('trace-A').getAttribute('d')).toEqual(await id('trace-B').getAttribute('d'));await connect('reference','ecu');await pulses('A');await pulses('B');expect(await id('trace-A').getAttribute('d')).not.toEqual(await id('trace-B').getAttribute('d'));await frame(spec.project+'-restored-independent-traces');
 await use('clear');await bagTool(page,'ckp-scope',{touch:true,held:false});await submit();await phase('Заказ выдан');await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
});}
