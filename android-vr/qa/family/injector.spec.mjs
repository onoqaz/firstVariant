import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {scenarioRef} from './projectRegistry.mjs';
import {controls,openDebug,debugDone,watchErrors,playerSlots,closePanel,openPanel,bagTool} from './support.mjs';
import {aimAndUseTouch} from './spatial.mjs';
const data=JSON.parse(readFileSync(new URL('../../game/src/data/injectorService.json',import.meta.url),'utf8'));
const scenarios=[
 {...scenarioRef('injector','L2-INJ-A'),service:data,mono:false,model:'vehicle.model.vaz-21074-21',broken:'rough',failed:3,wrong:1},
 {...scenarioRef('injector','L2-INJ-B'),service:data.central,mono:true,model:'vehicle.model.vw-passat-b3-rp',broken:'cranking',failed:1,wrong:1}
];
test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
for(const sc of scenarios)test(`${sc.caseId}: real injector arrangement, dry tester, wrong attempt and continued repair`,async({page},testInfo)=>{
 test.setTimeout(180000);
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,sc),normal=await playerSlots(page),canvas=page.getByTestId('workshop-canvas'),id=name=>page.getByTestId('injector-'+name),message=page.getByTestId('message');
 const tap=el=>el.tap({timeout:15000}),use=name=>tap(id(name));
 const result=async state=>{await expect(id('output')).toHaveAttribute('data-state',state);await expect(id('world-status')).toHaveAttribute('data-state',state);await expect(canvas).toHaveAttribute('data-injector-engine',state);};
 const frame=async name=>{const path=testInfo.outputPath(name+'.png');await page.screenshot({path});await testInfo.attach(name,{path,contentType:'image/png'});};
 const reopen=async()=>{await tap(page.getByTestId('panel-close'));await aimAndUseTouch(page,...sc.service.position,sc.service.label);};
 const submit=async()=>{await expect(id('finish')).toHaveCount(0);await expect(id('retry')).toHaveCount(0);await use('back-order');await tap(page.getByTestId('order-issue'));};
 expect(normal).toEqual([null,null]);await expect(canvas).toHaveAttribute('data-car-model',sc.model);await expect(id('world-info')).toBeVisible();await expect(page.getByTestId('order-checklist')).toHaveCount(0);
 if(sc.mono){const passport=page.getByTestId('vehicle-passport');await tap(passport.locator('summary'));await expect(passport).toContainText('Bosch Mono-Jetronic');await expect(passport).toContainText('МКПП');await expect(passport).toContainText('TSZ-H');await tap(passport.locator('summary'));}
 await tap(page.getByTestId('order-scheme-open'));const label=sc.mono?'Единая центральная форсунка над дросселем':'Топливная рампа с четырьмя форсунками';
 const diagram=page.locator('svg[aria-label="'+label+'"]');await expect(diagram).toBeVisible();await expect(diagram.locator('[role="button"]')).toHaveCount(0);await tap(page.getByRole('button',{name:'Вернуться к заказу',exact:true}));
 await closePanel(page);const hud=page.getByTestId('hud-injector');await expect(hud).toHaveAttribute('aria-pressed','false');await tap(hud);await expect(canvas).toHaveAttribute('data-injector-engine',sc.broken);
 await aimAndUseTouch(page,...sc.service.position,sc.service.label);const popup=page.getByRole('dialog',{name:sc.service.dialog});await expect(popup).toBeVisible();await expect(hud).toHaveCount(0);await expect(id('crank')).toHaveAttribute('aria-pressed','true');await expect(page.locator('[data-testid^="injector-cylinder-"]')).toHaveCount(sc.mono?1:4);
 await result(sc.broken);await use('cylinder-'+sc.wrong);await expect(message).toContainText('отключи питание');await use('crank');await use('power');await expect(id('crank')).toBeDisabled();await bagTool(page,'injector',{touch:true});await use('cylinder-'+sc.wrong);await phase('Ремонт');
 await use('connect');await use('pulse');await expect(id('reading')).toHaveAttribute('data-state',sc.mono?'open':'click');await frame('first-dry-test');
 await expect(id('replace')).toBeDisabled();await use('detach');await use(sc.mono?'reconnect':'replace');await phase('Контроль результата');await use('power');await use('crank');await result(sc.broken);
 await submit();await expect(message).toContainText('Продолжай поиск');await expect(page.getByTestId('order-retry')).toBeVisible();await reopen();await expect(id('crank')).toHaveAttribute('aria-pressed','true');await use('crank');await use('power');
 await use('cylinder-'+sc.failed);await expect(id('crank')).toBeDisabled();await expect(id('power')).toBeDisabled();await use('connect');await use('pulse');await expect(id('reading')).toHaveAttribute('data-state','open');await frame('failed-injector-response');await use('detach');await use('replace');await phase('Контроль результата');await expect(id('replace')).toHaveCount(0);
 // Optional independent measurement of the newly installed part.
 await use('cylinder-'+sc.failed);await use('connect');await use('pulse');await expect(id('reading')).toHaveAttribute('data-state','click');await use('detach');await use('reconnect');await phase('Контроль результата');
 await bagTool(page,'injector',{touch:true,held:false});await use('power');await use('crank');await result('running');await frame(sc.mono?'mono-started':'four-cylinder-running');
 await submit();await phase('Заказ выдан');await openPanel(page);await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
});
