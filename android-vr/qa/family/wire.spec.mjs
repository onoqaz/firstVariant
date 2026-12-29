import {test,expect} from '@playwright/test';
import {controls,debugDone,openDebug,playerSlots,watchErrors} from './support.mjs';
import {scenarioRef} from './projectRegistry.mjs';

const SCENARIOS=[
 {...scenarioRef('wire','L1-002'),opened:false,answer:'Питающий контакт',repair:'Восстановить согласованный контакт',a:'X3',b:'X4',section:'s3'},
 {...scenarioRef('wire','L1-003'),opened:true,answer:'Обрыв после F1',repair:'Восстановить провод',a:'X2',b:'X3',section:'s2'}
];
for(const scenario of SCENARIOS)test(scenario.caseId+': isolated cable tracing, independent segment evidence and physical splice/retest',async({page},testInfo)=>{
 const errors=watchErrors(page),{click,phase,measure}=controls(page);
 const order=await openDebug(page,testInfo,scenario),normal=await playerSlots(page);
 expect(normal).toEqual([null,null]);
 await click('Включить фары');await click('Взять мультиметр');
 await measure('lampPlus','lampMinus',scenario.opened?'0.00':'9.20');
 if(scenario.opened){
  await measure('batteryPlus','lampPlus','12.40');await click('Питающий контакт');await phase('Диагностика');
  await measure('fuseOut','lampPlus','12.40');await click('Разрыв в F1');await phase('Диагностика');
 }else{
  await click(scenario.answer);await phase('Диагностика');await measure('batteryPlus','lampPlus','3.20');
 }
 await click(scenario.answer);await phase('Согласованный ремонт');
 await click('Выключить фары');await click('Снять щупы');
 await click(scenario.repair);await phase('Согласованный ремонт');
 await expect(page.getByTestId('message')).toContainText('Отключи питание цепи');
 await click('Отключить питание цепи');
 const stage=page.getByTestId('harness-stage'),hclick=id=>page.getByTestId('harness-'+id).click();
 const {a,b,section}=scenario;
 await click(scenario.repair);await phase('Согласованный ремонт');
 await expect(page.getByTestId('message')).toContainText('Закончи поиск секции');
 await hclick('end-F1');await hclick('transmitter');await expect(page.getByTestId('message')).toContainText('оба конца');
 await hclick('end-L1');await hclick('transmitter');
 await hclick('node-N1');await hclick('node-'+a);await hclick('node-'+b);
 await expect(page.getByTestId('harness-tone-N1')).toContainText('Слабая наводка');
 await expect(page.getByTestId('harness-tone-'+a)).toContainText('Устойчивый тон');
 await expect(page.getByTestId('harness-tone-'+b)).toContainText(scenario.opened?'Тона нет':'Устойчивый тон');
 await hclick('segment-'+section);await click('Подтвердить повреждённую секцию');await expect(stage).toContainText('Найди');
 await hclick('transmitter');await hclick('tool-tester');await hclick('node-'+a);await hclick('node-'+b);
 await expect(page.getByTestId('harness-reading-'+section)).toContainText(scenario.opened?'OL':'Повышенное сопротивление');
 await hclick('segment-s0');await click('Подтвердить повреждённую секцию');await expect(stage).toContainText('Найди');
 await hclick('segment-'+section);await click('Подтвердить повреждённую секцию');await expect(stage).toContainText('Удали');
 await hclick('tool-cutters');await hclick('segment-s0');await expect(stage).toContainText('Удали');
 await hclick('segment-'+section);await hclick('wire-B');await expect(page.getByTestId('message')).toContainText('не соответствует');
 await hclick('wire-A');await hclick('tool-stripper');await hclick('joint-left');
 await expect(page.getByTestId('harness-joint-left')).toContainText('✓');
 await hclick('joint-right');await expect(stage).toContainText('термоусадку');
 await hclick('tool-crimper');await hclick('joint-left');await expect(stage).toContainText('термоусадку');
 await hclick('tool-sleeve');await hclick('joint-left');await hclick('joint-right');
 await hclick('tool-pliers');await hclick('joint-left');await expect(page.getByTestId('message')).toContainText('Пассатижи');
 await hclick('tool-crimper');await hclick('joint-left');await hclick('joint-right');
 await hclick('tool-heater');await hclick('joint-left');await hclick('joint-right');
 await hclick('tool-inspect');await hclick('joint-left');await hclick('joint-right');await expect(stage).toContainText('разъёма');
 await click('Подключить питание цепи');await expect(page.getByTestId('message')).toContainText('Жгут разъединён');
 await hclick('end-F1');await hclick('end-L1');await expect(stage).toContainText('подтвердить');
 await click(scenario.repair);await phase('Контроль результата');
 await click('Выдать автомобиль');await phase('Контроль результата');
 await click('Подключить питание цепи');await click('Включить фары');
 await measure('lampPlus','lampMinus','12.40');await click('Выдать автомобиль');
 await debugDone(page,order.uid,normal);expect(errors).toEqual([]);
});
