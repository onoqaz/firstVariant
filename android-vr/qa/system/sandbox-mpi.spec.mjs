import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {watchErrors,playerSlots} from '../family/support.mjs';
import {debugSandboxCase,sandboxControls} from './sandboxSupport.mjs';
test.use({hasTouch:true,isMobile:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
const catalog=JSON.parse(readFileSync(new URL('../../game/src/data/diagnosticSandbox.json',import.meta.url),'utf8'));
const model='vehicle.model.vaz-2111-15';
const open=async(page,uid,capture)=>debugSandboxCase(page,catalog.cases.findIndex(row=>row.uid===uid),'Мотор троит',model,capture);
const scope=async({id,tap})=>{await tap('bag-open-panel');await tap('bag-ckp-scope');await tap('ckp-point-sensor');await tap('ckp-point-ecu');const a=await id('ckp-trace-A').getAttribute('d');expect(new Set(a.match(/\d+\.\d+ \d+\.\d+/g).map(x=>x.split(' ')[1])).size).toBeGreaterThan(1);await expect(id('ckp-trace-B')).toHaveAttribute('d',a);await tap('ckp-clear');};
const tester=async({tap})=>{await tap('bag-open-panel');await tap('bag-injector');};
const dry=async({id,tap},n,result)=>{await tap('injector-cylinder-'+n);await tap('injector-connect');await tap('injector-pulse');await expect(id('injector-reading')).toHaveAttribute('data-state',result);await tap('injector-detach');};
const spark=async({tap,message},n,ok)=>{await tap('sandbox-spark-'+n);await message('Цилиндр '+n+': '+(ok?'разряд в модели есть':'устойчивого разряда в модели нет'));};

test('VAZ-2111 MPI: one injector fails independently of paired commands and spark',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await open(page,'sandbox.vaz2111.rough.injector3',async()=>testInfo.attach('vaz2111-parked',{body:await page.screenshot(),contentType:'image/png'}));const normal=await playerSlots(page);
 await tap('sandbox-start');await state('rough');await tap('sandbox-zone-ignition');
 await expect(id('sandbox-mpi-module')).toBeVisible();await expect(id('sandbox-ignition-cap')).toHaveCount(0);
 await scope(c);for(const n of [1,2,3,4])await spark(c,n,true);
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression-cylinder-3');await message('100%');
 await tap('sandbox-zone-fuel');await expect(id('sandbox-mpi-service')).toBeVisible();await expect(id('sandbox-mono-service')).toHaveCount(0);await expect(id('sandbox-fuel-service')).toHaveCount(0);
 for(const n of [1,2,3,4])await expect(id('injector-cylinder-'+n)).toBeVisible();
 await tap('sandbox-fuel');await message('Подача к узлу впрыска есть');await tap('sandbox-finish');await message('Двигатель не восстановил ровную работу');
 await tap('sandbox-start');await tap('sandbox-power');await tester(c);
 // Healthy paired mate responds; the incorrect replacement doesn't restore another branch.
 await dry(c,2,'click');await tap('injector-replace');
 await dry(c,3,'open');await id('injector-reading').scrollIntoViewIfNeeded();await testInfo.attach('vaz2111-injector-three-open',{body:await page.screenshot(),contentType:'image/png'});
 await tap('injector-reconnect');await tap('sandbox-power');await tap('sandbox-start');await state('rough');
 await tap('sandbox-start');await tap('sandbox-power');await dry(c,3,'open');await tap('injector-replace');await tap('sandbox-power');await tap('sandbox-start');await state('running');
 await tap('sandbox-regime-raised');await expect(id('sandbox-raised-response')).toHaveAttribute('data-response','100');await tap('sandbox-regime-idle');await testInfo.attach('vaz2111-mpi-restored',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Мотор работает ровно');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
test('VAZ-2111 MPI: ignition pair independent from healthy injector response',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 await open(page,'sandbox.vaz2111.rough.ignitionPair14');const normal=await playerSlots(page);
 await tap('sandbox-start');await state('rough');await tap('sandbox-zone-ignition');await scope(c);
 for(const n of [1,4])await spark(c,n,false);for(const n of [2,3])await spark(c,n,true);
 await id('sandbox-spark-1').scrollIntoViewIfNeeded();await spark(c,1,false);await testInfo.attach('vaz2111-pair-missing',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-zone-fuel');await tester(c);
 await dry(c,1,'click');await tap('injector-replace');await dry(c,4,'click');await tap('injector-reconnect');await tap('sandbox-power');await tap('sandbox-start');await state('rough');await tap('sandbox-finish');await message('Двигатель не восстановил ровную работу');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-zone-ignition');await tap('sandbox-mpi-module-remove');await tap('sandbox-mpi-module-original');await tap('sandbox-mpi-module-install');await tap('sandbox-power');await tap('sandbox-start');await state('rough');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-mpi-module-remove');await tap('sandbox-mpi-module-replacement');await id('sandbox-mpi-module-install').scrollIntoViewIfNeeded();await testInfo.attach('vaz2111-module-replacement',{body:await page.screenshot(),contentType:'image/png'});
 await tap('sandbox-mpi-module-install');await tap('sandbox-power');await tap('sandbox-start');await state('running');for(const n of [1,2,3,4])await spark(c,n,true);await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Мотор работает ровно');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});

test('Skoda BFQ: intact dry injector but open individual command path',async({page},testInfo)=>{
 test.setTimeout(180000);page.setDefaultTimeout(15000);const errors=watchErrors(page),c=sandboxControls(page),{id,tap,state,message}=c;
 const uid='sandbox.skodaBfq.rough.injectorCommand2';
 await debugSandboxCase(page,catalog.cases.findIndex(row=>row.uid===uid),'Мотор троит','vehicle.model.skoda-octavia-a4-bfq');const normal=await playerSlots(page);
 await tap('sandbox-start');await state('rough');await tap('sandbox-zone-ignition');await expect(id('sandbox-mpi-module')).toContainText('Simos 3.3');
 await scope(c);for(const n of [1,2,3,4])await spark(c,n,true);
 await tap('sandbox-zone-mechanical');await tap('sandbox-compression-cylinder-2');await message('100%');
 await tap('sandbox-zone-fuel');const commands=id('sandbox-mpi-commands');
 await expect(commands).toBeVisible();
 const compare=async(n,healthy)=>{await tap('sandbox-mpi-command-'+n);await expect(commands.getByTestId('ckp-scope')).toContainText('N'+(29+n)+' · цил. '+n+' · команда форсунки');await commands.getByTestId('ckp-point-sensor').tap();await commands.getByTestId('ckp-point-ecu').tap();const a=await commands.getByTestId('ckp-trace-A').getAttribute('d'),b=await commands.getByTestId('ckp-trace-B').getAttribute('d');expect(new Set(a.match(/\d+\.\d+ \d+\.\d+/g).map(x=>x.split(' ')[1])).size).toBeGreaterThan(1);if(healthy)expect(b).toBe(a);else expect(b).not.toBe(a);};
 await compare(1,true);await commands.getByTestId('ckp-clear').tap();await compare(2,false);await commands.getByTestId('ckp-scope').scrollIntoViewIfNeeded();await testInfo.attach('bfq-command-open',{body:await page.screenshot(),contentType:'image/png'});await commands.getByTestId('ckp-clear').tap();
 await tap('sandbox-start');await tap('sandbox-power');await tester(c);await dry(c,2,'click');await tap('injector-replace');await tap('sandbox-power');await tap('sandbox-start');await state('rough');await tap('sandbox-finish');await message('Двигатель не восстановил ровную работу');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-mpi-command-1');await commands.getByTestId('ckp-remove-harness').tap();await commands.getByTestId('ckp-replace').tap();await tap('sandbox-power');await tap('sandbox-start');await state('rough');
 await tap('sandbox-start');await tap('sandbox-power');await tap('sandbox-mpi-command-2');await commands.getByTestId('ckp-remove-harness').tap();await commands.getByTestId('ckp-reinstall').tap();await tap('sandbox-power');await tap('sandbox-start');await state('rough');
 await tap('sandbox-start');await tap('sandbox-power');await commands.getByTestId('ckp-remove-harness').tap();await commands.getByTestId('ckp-replace').tap();await tap('sandbox-power');await tap('sandbox-start');await state('running');await compare(2,true);await commands.getByTestId('ckp-scope').scrollIntoViewIfNeeded();await testInfo.attach('bfq-command-restored',{body:await page.screenshot(),contentType:'image/png'});await commands.getByTestId('ckp-clear').tap();
 await tap('sandbox-finish');await expect(id('sandbox-done')).toContainText('Мотор работает ровно');expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
