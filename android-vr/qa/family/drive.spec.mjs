import {test,expect} from '@playwright/test';
import {scenarioRef} from './projectRegistry.mjs';
import {controls,openDebug,debugDone,watchErrors,playerSlots,closePanel,openPanel,bagTool} from './support.mjs';
import {aimAndUseTouch} from './spatial.mjs';
import {worldMeter} from './world-meter.mjs';
test.use({isMobile:true,hasTouch:true,viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1});
const profiles=[
 {caseId:'L2-4WD-A',title:'Hover H3 local position vs BCM feedback and physical connector repair',model:'vehicle.model.hover-h3-4g63s4m',style:'hover-h3',body:'suv',gearbox:'manual',passport:['4G63S4M','90 кВт','175','раздаточной коробкой','Delphi MT20U'],diagram:'Раздатка и передняя ось: два независимых подтверждения',marker:'Привод переднего моста',pointIds:['driveFeedback','driveInput','driveGround'],pointLabels:['Ось · сигнал положения','Ось · вход BCM','Ось · масса'],first:['two','two','4WD · погашен','5.00 В','5.00 В'],second:['four','unconfirmed','4WD · мигает','0.00 В','5.00 В'],fixed:['four','4WD · горит'],observation:'Муфта перемещена',failure:'Полный привод не подтверждён'},
 {caseId:'L2-DSG-A',title:'Passat 02E DSG G489 fork motion and travel confirmation',model:'vehicle.model.vw-passat-b6-cbab',style:'passat-b6',body:'wagon',gearbox:'automatic',passport:['CBAB','02E','G489'],diagram:'DSG 02E: G489 и вилка 6/R',marker:'Макет хода вилки DSG',pointIds:['dsgFeedback','dsgInput','dsgGround'],pointLabels:['G489 · макет сигнала','G489 · вход макета','G489 · опора макета'],first:['reverse','unconfirmed','Нет подтверждения','1.00 В','2.50 В'],second:['six','unconfirmed','Нет подтверждения','4.00 В','2.50 В'],fixed:['six','Положение подтверждено'],firstFixed:['reverse','Положение подтверждено'],observation:'Вилка в положении 6',failure:'Положение вилки не подтверждено'}
];
for(const p of profiles)test(p.caseId+': '+p.title,async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=watchErrors(page),{phase}=controls(page),order=await openDebug(page,testInfo,scenarioRef('drive',p.caseId)),normal=await playerSlots(page);
 const [feedback,input,ground]=p.pointIds,points=Object.fromEntries(p.pointIds.map((id,i)=>[id,[1.04,.91,[.78,.50,.22][i],p.pointLabels[i]]]));
 const w=worldMeter(page,points),{id,act}=w,canvas=id('workshop-canvas'),message=id('message');
 const click=name=>act(page.getByRole('button',{name,exact:true}));
 const open=async()=>{await aimAndUseTouch(page,1.04,1.23,.58,p.marker);await expect(id('driveService-caption')).toBeVisible();};
 const close=()=>click('Вернуться к машине'),service=()=>act(id('drive-service-mode')),run=mode=>act(id('hud-drive-'+mode));
 const state=async(p,t)=>{await expect(canvas).toHaveAttribute('data-drive-phase',p);await expect(id('drive-world-status')).toContainText(t);};
 const repair=async part=>{const target=id('drive-part-'+part);await expect(target).toHaveAttribute('data-ready','true');await expect(id('drive-part-guide')).toContainText('Нажми на деталь');if(part==='feedback'&&p.caseId==='L2-DSG-A'){await target.focus();await page.keyboard.press('Enter');}else await act(target);await phase('Ремонт');await expect(target).toHaveCount(0);await expect(id('drive-part-guide')).toContainText('Установи снятую');await expect(id('drive-service-mode')).toBeDisabled();await testInfo.attach(p.style+'-part-removed-'+part,{body:await page.screenshot(),contentType:'image/png'});await act(id('drive-install-new'));await phase('Контроль результата');};
 const observe=async ([mode,ph,status,local,received])=>{await run(mode);await state(ph,status);await w.sample(feedback,ground,local);await w.sample(input,ground,received);};
 expect(normal).toEqual([null,null]);await expect(canvas).toHaveAttribute('data-car-model',p.model);await expect(canvas).toHaveAttribute('data-car-visual-style',p.style);await expect(canvas).toHaveAttribute('data-car-body-profile',p.body);await expect(canvas).toHaveAttribute('data-transmission-kind',p.gearbox);
 const passport=id('vehicle-passport');await act(passport.locator('summary'));for(const label of p.passport)await expect(passport).toContainText(label);await act(passport.locator('summary'));
 await act(id('order-scheme-open'));const diagram=page.getByRole('img',{name:p.diagram});await expect(diagram).toBeVisible();await expect(diagram.locator('[role=button]')).toHaveCount(0);await act(id('scheme-inspect'));await expect(id('drive-service')).toBeVisible();await expect(id('instrument-panel')).toHaveCount(0);await click('Вернуться к схеме');await expect(id('scheme-inspect')).toBeFocused();await click('Вернуться к заказу');await closePanel(page);
 await testInfo.attach(p.style+'-vehicle',{body:await page.screenshot(),contentType:'image/png'});
 await bagTool(page,'meter',{touch:true,restore:false});await w.mode('V');await observe(p.first);await observe(p.second);
 await open();await expect(id('drive-observation')).toContainText(p.observation);await expect(id('drive-part-feedback')).toHaveAttribute('data-ready','false');await expect(id('drive-part-guide')).toContainText('Отключи питание');await testInfo.attach(p.style+'-fork-before',{body:await page.screenshot(),contentType:'image/png'});await act(id('drive-part-feedback'));await expect(message).toContainText('Останови стенд');await service();await expect(id('drive-service-state')).toContainText('Разъём отделён');await repair('motor');await service();await close();await run(p.second[0]);await state(p.second[1],p.second[2]);
 await openPanel(page);await act(id('order-issue'));await expect(message).toContainText(p.failure);await closePanel(page);
 await open();await service();await repair('feedback');await service();await close();await run(p.second[0]);await state(...p.fixed);await w.sample(feedback,ground,p.second[3]);await w.sample(input,ground,p.second[3]);
 await testInfo.attach(p.style+'-feedback-confirmed',{body:await page.screenshot(),contentType:'image/png'});
 await run(p.first[0]);await state(...(p.firstFixed||[p.first[1],p.first[2]]));await w.sample(input,ground,p.first[3]);await openPanel(page);await act(id('order-issue'));await phase('Заказ выдан');await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
 const log=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
 expect(log.some(e=>e.name==='probe'&&e.detail?.origin==='world'&&e.detail?.target===input)).toBeTruthy();expect(log.some(e=>e.name==='driveWork'&&e.detail?.origin==='popup')).toBeTruthy();
});
