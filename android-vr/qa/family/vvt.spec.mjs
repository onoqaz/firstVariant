import {test,expect} from '@playwright/test';
import {scenarioRef} from './projectRegistry.mjs';
import {controls,openDebug,debugDone,watchErrors,playerSlots,closePanel,openPanel,bagTool} from './support.mjs';
import {aimAndUseTouch} from './spatial.mjs';
import {worldMeter} from './world-meter.mjs';
import {readFileSync} from 'node:fs';
const connectorScene=JSON.parse(readFileSync(new URL('../../game/src/data/dryConnectorScene.json',import.meta.url),'utf8'));
test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
const points={vvtSupply:[-.62,1.32,.48,'Питание клапана VVT'],vvtControl:[-.11,1.32,.48,'Управление клапаном VVT'],vvtCoil1:[-.55,1.30,.79,'Вывод обмотки 1'],vvtCoil2:[-.20,1.30,.79,'Вывод обмотки 2']};
const variants=[
 {caseId:'L2-VVT-A',name:'Toyota two-position valve command, open coil, wrong phaser then correct valve',model:'vehicle.model.toyota-ae111-bzr',visual:'toyota-ae111',body:'coupe',transmission:'manual',passport:['4A-GE','121 кВт','161,8','6-ступенчатая МКПП','двухпозиционное VVT'],diagram:'Двухпозиционный VVT: электрическая команда и механический отклик',wrong:'phaser',right:'valve',beforeOhm:'OL',afterOhm:'12.00 Ω',safe:'Останови двигатель',dual:false},
 {caseId:'L2-AVC-A',name:'Subaru dual AVCS, intact coil, independent phase response and mechanical correction',model:'vehicle.model.subaru-forester-shj-fb20',visual:'subaru-forester-shj',body:'suv',transmission:'automatic',passport:['FB20','109 кВт','196','4-ступенчатая АКПП','оппозитный'],diagram:'AVCS: отдельные каналы впуска и выпуска',wrong:'valve',right:'phaser',beforeOhm:'10.00 Ω',afterOhm:'10.00 Ω',safe:'Останови архив',dual:true}
];
for(const spec of variants)test(spec.caseId+': '+spec.name,async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,scenarioRef('vvt',spec.caseId)),normal=await playerSlots(page);
 const w=worldMeter(page,points),{id,act}=w,canvas=id('workshop-canvas'),message=id('message');
 const click=name=>act(page.getByRole('button',{name,exact:true}));
 const open=async()=>{await aimAndUseTouch(page,...connectorScene.service,'Клапан управления фазами · VVT');await expect(id('vvtService-caption')).toBeVisible();};
 const close=()=>click('Вернуться к машине'),service=()=>act(id('vvt-service-mode')),run=mode=>act(id('hud-vvt-'+mode));
 const state=async(p,t)=>{await expect(canvas).toHaveAttribute('data-vvt-phase',p);await expect(id('vvt-world-torque')).toContainText(t+'/100');};
 const channel=async(intake,exhaust)=>{if(!spec.dual)return;await expect(id('avcs-intake')).toContainText(intake);await expect(id('avcs-exhaust')).toContainText(exhaust);};
 const repair=async part=>{await act(id('vvt-part-'+part));await phase('Ремонт');await act(id('vvt-install-new'));await phase('Контроль результата');};
 expect(normal).toEqual([null,null]);await expect(canvas).toHaveAttribute('data-car-model',spec.model);await expect(canvas).toHaveAttribute('data-car-visual-style',spec.visual);await expect(canvas).toHaveAttribute('data-car-body-profile',spec.body);await expect(canvas).toHaveAttribute('data-transmission-kind',spec.transmission);
 const passport=id('vehicle-passport');await act(passport.locator('summary'));for(const label of spec.passport)await expect(passport).toContainText(label);await act(passport.locator('summary'));
 await act(id('order-scheme-open'));const diagram=page.getByRole('img',{name:spec.diagram});await expect(diagram).toBeVisible();await expect(diagram.locator('[role="button"]')).toHaveCount(0);await act(id('scheme-inspect'));await expect(id('vvt-service')).toBeVisible();await expect(id('instrument-panel')).toHaveCount(0);await click('Вернуться к схеме');await expect(id('scheme-inspect')).toBeFocused();await click('Вернуться к заказу');await closePanel(page);
 await testInfo.attach(spec.visual+'-car',{body:await page.screenshot(),contentType:'image/png'});
 await bagTool(page,'meter',{touch:true,restore:false});await w.mode('V');await run('idle');await state('base',100);await channel('0/0','0/0');await run('load');await state('base',72);await channel('45/45','0/70');await w.sample('vvtSupply','vvtControl','12.00 В');
 const feedback=page.locator('.world-dialog[role="status"]');
 const dismissFeedback=()=>feedback.getByRole('button',{name:'Закрыть реплику'}).tap();
 const clickConnector=detached=>aimAndUseTouch(page,...connectorScene.connector.map((v,i)=>v+(detached?connectorScene.detachedOffset[i]:0)),'Разъём клапана VVT · '+(detached?'отсоединён':'соединён'));
 await run('off');await clickConnector(false);await expect(feedback).toContainText('отключи питание');await expect(canvas).toHaveAttribute('data-vvt-connector','connected');await dismissFeedback();await run('load');
 if(spec.dual)await testInfo.attach('avcs-before',{body:await page.screenshot(),contentType:'image/png'});
 await open();if(spec.dual)await expect(id('avcs-flow')).toContainText('Выпуск есть');await act(id('vvt-part-'+spec.wrong));await expect(message).toContainText(spec.safe);await service();await expect(id('vvt-service-state')).toContainText('Разъём отделён');await close();
 await clickConnector(true);await expect(canvas).toHaveAttribute('data-vvt-connector','connected');await expect(feedback).toContainText('соединён');await dismissFeedback();
 await clickConnector(false);await expect(canvas).toHaveAttribute('data-vvt-connector','detached');await expect(feedback).toContainText('отделён');await dismissFeedback();
 await w.mode('ohm');await w.sample('vvtCoil1','vvtCoil2',spec.beforeOhm);
 await open();await repair(spec.wrong);await service();await close();await run('load');await state('base',72);await channel('45/45','0/70');
 await openPanel(page);await act(id('order-issue'));await expect(message).toContainText('не восстановлены');await closePanel(page);
 await open();await service();await repair(spec.right);await close();await w.mode('ohm');await w.sample('vvtCoil1','vvtCoil2',spec.afterOhm);
 await open();await service();await close();await run('idle');await state('base',100);await channel('0/0','0/0');await run('load');await state('advanced',100);await channel('45/45','70/70');
 await testInfo.attach(spec.visual+'-restored',{body:await page.screenshot(),contentType:'image/png'});
 await openPanel(page);await act(id('order-issue'));await phase('Заказ выдан');await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
 expect(log.some(e=>e.name==='probe'&&e.detail?.origin==='world'&&e.detail?.target==='vvtCoil1')).toBeTruthy();expect(log.some(e=>e.name==='vvtWork'&&e.detail?.origin==='popup')).toBeTruthy();
});
