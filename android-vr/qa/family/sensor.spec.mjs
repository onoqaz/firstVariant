import {readFileSync} from 'node:fs';
import {aimAndUseFast} from './spatial.mjs';
import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors,openPanel,closePanel} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const layout=JSON.parse(readFileSync(new URL('../../game/src/data/sensorScene.json',import.meta.url),'utf8'));
const labels={sensorASignal:'Сигнал A у датчика',sensorAInput:'Вход A'};
const nodes=['sensorRefSource','sensorRefA','sensorRefB','sensorGndA','sensorGndB','sensorASignal','sensorAInput','sensorBSignal','sensorBInput'];
const repaired={A:[5,5,5,0,0,2,2,1.5,1.5],B:[5,5,5,0,0,4,4,3,3]};
const SCENARIOS=[
 {...scenarioRef('sensor','L2-004'),answer:'Локальная потеря сигнала A в соединении',wrong:'Потеря общей опоры после источника',repair:'Восстановить сигнальный контакт',before:{A:[5,5,5,0,0,2,1,1.5,1.5],B:[5,5,5,0,0,4,2,3,3]}},
 {...scenarioRef('sensor','L2-005'),answer:'Потеря общей опоры после источника',wrong:'Локальная потеря сигнала A в соединении',repair:'Восстановить общую опору',before:{A:[5,2.5,2.5,0,0,1,1,.75,.75],B:[5,2.5,2.5,0,0,2,2,1.5,1.5]}}
];
for(const scenario of SCENARIOS)test(scenario.caseId+': scan plus separate actual reference/ground/signal probes, two positions and safe retest',async({page},testInfo)=>{
 const errors=watchErrors(page),{click,phase,chooseMode,measure}=controls(page);
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 const physical=scenario.caseId==='L2-004',canvas=page.getByTestId('workshop-canvas');
 const worldSample=async(point,value,after)=>{
  await click('Снять щупы');await closePanel(page);
  await expect(canvas).toHaveAttribute('data-sensor-world','true');await expect(canvas).toHaveAttribute('data-sensor-position','A');
  await aimAndUseFast(page,...layout.points[point],labels[point]);
  await aimAndUseFast(page,.48,1.33,.18,'АКБ − (31)');
  const hud=page.getByTestId('hud-meter'),records=page.getByTestId('hud-meter-records');
  await expect(hud).toContainText(value);const count=Number((await records.innerText()).match(/\d+/)[0]);
  await canvas.focus();await page.keyboard.press('r');await expect.poll(async()=>Number((await records.innerText()).match(/\d+/)[0])).toBe(count+1);
  await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
  if(!after&&point==='sensorASignal')await testInfo.attach('underhood-sensor-signal',{body:await page.screenshot(),contentType:'image/png'});
  await openPanel(page);await expect(page.getByTestId('meter-reading')).toContainText(value);
 };
 const observe=async(pos,after)=>{
  await click('Положение датчиков '+pos);await expect(canvas).toHaveAttribute('data-sensor-position',pos);
  await click('Записать Сканер: входы A/B');await chooseMode('V');
  const values=(after?repaired:scenario.before)[pos];
  for(let i=0;i<nodes.length;i++){
   const point=nodes[i],value=values[i].toFixed(2);
   if(physical&&pos==='A'&&!after&&point==='sensorRefSource'){
    await click('Схема текущего заказа');await measure(point,'batteryMinus',value,{prefix:'sensor-node-',clear:false});await click('Вернуться к заказу');await expect(page.getByTestId('meter-reading')).toContainText(value);
   }else if(physical&&pos==='A'&&(point==='sensorASignal'||point==='sensorAInput'))await worldSample(point,value,after);
   else await measure(point,'batteryMinus',value,{clear:false});
  }
  await click('Снять щупы');
 };
 await click('Записать Сканер: входы A/B');await expect(page.getByTestId('message')).toContainText('Включи');
 await click('Причина пока не доказана');await expect(page.getByTestId('message')).toContainText('штрафа нет');
 await click('Схема текущего заказа');await expect(page.getByRole('group',{name:'Общая опора и две независимые сигнальные ветви'})).toBeVisible();await click('Вернуться к заказу');
 await click('Включить датчики');await click('Записать Сканер: входы A/B');await click(scenario.answer);await phase('Диагностика');
 await observe('A',false);await click(scenario.answer);await phase('Диагностика');
 await expect(page.getByTestId('sensor-checklist')).toContainText('5/10');await expect(page.getByTestId('order-feedback')).toContainText('Положение B');
 await expect(page.getByTestId('evidence-A-reference')).toHaveAttribute('data-recorded','true');
 await expect(page.getByTestId('evidence-B-reference')).toHaveAttribute('data-recorded','false');
 await observe('B',false);await click(scenario.wrong);await phase('Диагностика');
 await click(scenario.answer);await phase('Согласованный ремонт');
 await click(scenario.repair);await phase('Согласованный ремонт');
 await click('Остановить датчики');await click('Отключить питание цепи');await click(scenario.repair);await phase('Контроль результата');
 await click('Подключить питание цепи');await click('Включить датчики');await observe('A',true);
 await click('Выдать автомобиль');await phase('Контроль результата');
 await expect(page.getByTestId('sensor-checklist')).toContainText('5/10');
 const partial=await page.getByTestId('order-feedback').textContent();expect(partial).toContain('после ремонта');expect(partial).toContain('Положение B');expect(partial).toContain('Опора A');
 await observe('B',true);await click('Выдать автомобиль');await debugDone(page,order.uid,normal);
 if(physical){const events=await page.evaluate(()=>JSON.parse(localStorage.getItem('contact-action-log-v1')||'{"events":[]}').events),world=events.filter(e=>e.kind==='world'&&e.name==='interact').map(e=>e.detail.target);expect(world.filter(p=>p==='sensorASignal')).toHaveLength(2);expect(world.filter(p=>p==='sensorAInput')).toHaveLength(2);expect(world.filter(p=>p==='batteryMinus')).toHaveLength(4);}
 expect(errors).toEqual([]);
});
