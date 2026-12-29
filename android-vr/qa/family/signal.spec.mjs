import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const SCENARIOS=[
 {...scenarioRef('signal','L2-026'),mobile:false,answer:'Непостоянный контакт сигнальной цепи',wrong:'Подтверждено отклонение цилиндра, нужна механическая часть',repair:'Восстановить сигнальный контакт'},
 {...scenarioRef('signal','L2-030'),mobile:true,answer:'Подтверждено отклонение цилиндра, нужна механическая часть',wrong:'Непостоянный контакт сигнальной цепи',repair:'Передать механику и принять результат'}
];
for(const scenario of SCENARIOS)test.describe(scenario.caseId,()=>{
 if(scenario.mobile)test.use({viewport:{width:390,height:844},screen:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 test('two scope channels, comparative motortester and independent mechanical evidence before/after',async({page},testInfo)=>{
  const errors=watchErrors(page),{click,phase}=controls(page);
  const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
  expect(normal).toEqual([null,null]);
  const connect=async()=>{
   if(!scenario.mobile){for(const node of ['scopeSource','scopeReceived','scopeGround'])await page.getByTestId('scope-node-'+node).click();}
   else{
    await page.locator('.scope-wiring-graphic').scrollIntoViewIfNeeded();
    await page.getByTestId('scope-lead-B').tap();await page.getByTestId('scope-node-scopeSource').tap();
    await expect(page.getByTestId('scope-node-scopeSource')).toHaveAttribute('data-attached','B');
    const cdp=await page.context().newCDPSession(page);
    try{
     const drag=async(lead,node)=>{
      const from=await page.getByTestId('scope-lead-'+lead).boundingBox(),to=await page.getByTestId('scope-node-'+node).boundingBox();
      if(!from||!to)throw Error('Scope touch targets not visible');
      const x=from.x+from.width/2,y=from.y+from.height/2,dx=to.x+to.width/2,dy=to.y+to.height/2;
      await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:(x+dx)/2,y:(y+dy)/2}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:dx,y:dy}]});
      await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await expect(page.getByTestId('scope-node-'+node)).toHaveAttribute('data-attached',lead);
     };
     await drag('A','scopeReceived');await drag('ref','scopeGround');
    }finally{await cdp.detach();}
    await page.getByTestId('scope-instrument').scrollIntoViewIfNeeded();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
   }
   await expect(page.getByTestId('scope-capture-status')).toContainText('можно записывать');
   await expect(page.getByTestId('scope-trace-A')).toHaveCount(1);await expect(page.getByTestId('scope-trace-B')).toHaveCount(1);
  };
  const motor=async()=>{
   const record=page.getByTestId('motor-record');await expect(record).toBeDisabled();
   await page.getByTestId('motor-capture').click();await expect(page.getByTestId('motor-message')).toContainText('Сопоставь');
   await page.getByTestId('motor-port-marker').click();await page.getByTestId('motor-port-contribution').click();
   await page.getByTestId('motor-mode-pressure').click();await page.getByTestId('motor-capture').click();await expect(record).toBeDisabled();
   await page.getByTestId('motor-mode-relative').click();await page.getByTestId('motor-capture').click();await expect(record).toBeEnabled();await record.click();
  };
  await click('Запустить двигатель');
  await click('A + B');await click('Записать два канала осциллографа');await expect(page.getByTestId('message')).toContainText('два канала');
  await click('Только A');await click('Записать два канала осциллографа');await expect(page.getByTestId('message')).toContainText('Подключи два канала');
  await expect(page.getByTestId('scope-capture-status')).toContainText('опору к массе');await expect(page.getByTestId('scope-trace-A')).toHaveCount(0);
  await connect();
  if(!scenario.mobile){
   const original=await page.getByTestId('scope-trace-A').getAttribute('d');
   await page.getByTestId('scope-voltage').selectOption('2');await expect(page.getByTestId('scope-trace-A')).not.toHaveAttribute('d',original);
   await page.getByTestId('scope-trigger').click();await expect(page.getByTestId('scope-trigger-state')).toContainText('Синхронизировано');
   await page.getByTestId('scope-time').selectOption('0.5');await click('Записать два канала осциллографа');await expect(page.getByTestId('message')).toContainText('2–5 мс');
   await page.getByTestId('scope-time').selectOption('2');
   await page.getByTestId('scope-voltage').selectOption('0.5');
   await expect(page.getByTestId('scope-capture-status')).toContainText('обрезан');
   await click('Записать два канала осциллографа');await expect(page.getByTestId('message')).toContainText('обрезан');
   await expect(page.getByTestId('scope-captured-frame')).toHaveCount(0);
   await page.getByTestId('scope-voltage').selectOption('10');
   await expect(page.getByTestId('scope-capture-status')).toContainText('слишком мал');
   await click('Записать два канала осциллографа');await expect(page.getByTestId('message')).toContainText('слишком мал');
   await expect(page.getByTestId('scope-captured-frame')).toHaveCount(0);
   await page.getByTestId('scope-voltage').selectOption('2');
   await expect(page.getByTestId('scope-capture-status')).toContainText('можно записывать');
   const visibleA=await page.getByTestId('scope-trace-A').getAttribute('d'),visibleB=await page.getByTestId('scope-trace-B').getAttribute('d');
   await click('Записать два канала осциллографа');
   const saved=page.getByTestId('scope-captured-frame');
   await expect(saved.locator('summary')).toContainText('2 мс/дел · 2 В/дел · фронт A');
   await saved.locator('summary').click();
   await expect(saved.getByTestId('scope-captured-A')).toHaveAttribute('d',visibleA);
   await expect(saved.getByTestId('scope-captured-B')).toHaveAttribute('d',visibleB);
   await expect(saved).toContainText('2 полных импульсов источника, 1 без ответа');
   await page.getByTestId('scope-voltage').selectOption('1');
   await expect(page.getByTestId('scope-trace-A')).not.toHaveAttribute('d',visibleA);
   await expect(saved.getByTestId('scope-captured-A')).toHaveAttribute('d',visibleA);
   await testInfo.attach('scope-frozen-frame',{body:await saved.screenshot(),contentType:'image/png'});
  }else await click('Записать два канала осциллографа');
  await motor();
  await click(scenario.answer);await phase('Диагностика');
  await expect(page.getByTestId('signal-checklist')).toContainText('2/3');await expect(page.getByTestId('order-feedback')).toContainText('Независимый механический контроль');
  await click('Получить независимый контроль');await click(scenario.wrong);await phase('Диагностика');await click(scenario.answer);await phase('Согласованный ремонт');
  await click('Остановить двигатель');await click('Снять щупы осциллографа');await click('Отключить питание цепи');await click(scenario.repair);await phase('Контроль результата');
  await click('Подключить питание цепи');await click('Запустить двигатель');await connect();
  await click('Записать два канала осциллографа');await motor();
  await click('Выдать автомобиль');await phase('Контроль результата');await expect(page.getByTestId('order-feedback')).toContainText('Независимый механический контроль');
  await click('Получить независимый контроль');await click('Выдать автомобиль');
  await debugDone(page,order.uid,normal);
  const events=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events);
  const actions=events.filter(e=>e.kind==='action'&&e.name==='recordSignal'&&e.detail.action.kind==='scope');
  const accepted=actions.filter(e=>e.detail.captured);
  expect(accepted).toHaveLength(2);
  expect(accepted[0].detail.captured.missingPulses).toBe(scenario.mobile?0:1);
  expect(accepted[1].detail.captured.missingPulses).toBe(0);
  expect(accepted.every(e=>e.detail.captured.sourcePulses>=2&&e.detail.action.settings.channels)).toBe(true);
  if(!scenario.mobile){
   expect(accepted[0].detail.action.settings).toEqual({timeDiv:2,voltDiv:2,channels:true,trigger:true});
   for(const [voltDiv,reason] of [[.5,'обрезан'],[10,'слишком мал']]){
    expect(actions.some(e=>e.detail.action.settings?.voltDiv===voltDiv&&!e.detail.captured&&e.feedback?.includes(reason))).toBe(true);
   }
  }
  expect(actions.every(e=>!('variant' in e.context)&&!('aSamples' in (e.detail.captured||{}))&&!('bSamples' in (e.detail.captured||{})))).toBe(true);
  expect(errors).toEqual([]);
 });
});
