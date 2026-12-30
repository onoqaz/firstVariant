import {test,expect} from '@playwright/test';
import {controls,openDebug,playerSlots,watchErrors} from '../family/support.mjs';
import {openBodyInspection,closeBodyInspection,openChargeInspection,closeChargeInspection} from '../family/spatial.mjs';

test('Directed discovery: same broad hints for sibling faults, optional method and accessible details without answer',async({page},testInfo)=>{
 test.setTimeout(360000);
 const errors=watchErrors(page),{click,phase}=controls(page);
 const message=page.getByTestId('message'),level=page.getByTestId('mentor-hint-state'),detail=page.getByTestId('evidence-detail');
 const hints=async({uid,caseId,answer,broad,method,detailed})=>{
  await openDebug(page,testInfo,{uid,caseId});const normal=await playerSlots(page);expect(normal).toEqual([null,null]);
  const atDoor=caseId==='L1-023'||caseId==='L1-022B';
  const atCharge=caseId==='L1-014A'||caseId==='L1-014B';
  if(atDoor)await openBodyInspection(page);else if(atCharge)await openChargeInspection(page);
  await expect(level).toHaveAttribute('data-hint-level','0');
  if(caseId.startsWith('L2-NTC-')){await expect(level).toHaveCount(1);await expect(level).toBeVisible();await expect(page.getByRole('button',{name:'Спросить у мастера',exact:true})).toHaveAttribute('aria-describedby','mentor-hint-state');}
  if(!atDoor&&!atCharge)await expect(detail).not.toHaveAttribute('open','');
  await click('Спросить у мастера');await expect(level).toHaveAttribute('data-hint-level','1');await expect(message).toContainText(broad);
  const one=await message.textContent();await expect(message).not.toContainText(answer);
  await click('Спросить у мастера');await expect(level).toHaveAttribute('data-hint-level','2');await expect(message).toContainText(method);
  const two=await message.textContent();await expect(message).not.toContainText(answer);
  await click('Спросить у мастера');await expect(level).toHaveAttribute('data-hint-level','3');await expect(message).toContainText(detailed);
  if(atDoor)await expect(page.getByTestId('body-cell-A-voltage')).toHaveAttribute('data-recorded','false');
  else if(atCharge)await expect(page.getByTestId('charge-cell-off-battery')).toHaveAttribute('data-recorded','false');
  else{await detail.locator('summary').click();await expect(detail).toHaveAttribute('open','');await expect(detail.locator('[data-recorded="false"]').first()).toBeVisible();}
  // Even with all hint levels requested and the plan opened, no proof is fabricated.
  await click(answer);await phase('Диагностика');await expect(page.getByTestId('order-feedback')).toContainText(/Не записан[оы]/);
  expect(await playerSlots(page)).toEqual(normal);
  if(atDoor)await closeBodyInspection(page);else if(atCharge)await closeChargeInspection(page);
  return [one,two];
 };
 const light={broad:'где энергия теряется',method:'При включённых фарах сравни напряжение',detailed:'Возможные ещё не записанные проверки'};
 // Supply/wire use the physical order policy; their actual world route owns
 // the optional hints and functional acceptance, not recorded-answer gates.
 await hints({...light,uid:'order.0001',caseId:'L1-001',answer:'Плохая масса'});
 const temp={broad:'Сканер сообщает то, что видит вход блока',method:'Сравни две температурные точки',detailed:'Не записано до ремонта'};
 const a=await hints({...temp,uid:'order.0022',caseId:'L2-NTC-A',answer:'Смещена характеристика NTC'});
 const b=await hints({...temp,uid:'order.0023',caseId:'L2-NTC-B',answer:'Потери в обратной цепи ECT'});expect(a).toEqual(b);
 const starter={broad:"Сравни возможности источника",method:"Сначала измерь АКБ",detailed:"Возможные ещё не записанные проверки"};
 expect(await hints({...starter,uid:'order.0005',caseId:'L1-010',answer:"Недозаряд АКБ"})).toEqual(await hints({...starter,uid:'order.0006',caseId:'L1-012',answer:"Потери по плюсу стартера"}));
 const relay={broad:"Различай команду выключателя",method:"сопоставь питание K1/30",detailed:"Не записано до ремонта"};
 expect(await hints({...relay,uid:'order.0008',caseId:'L1-018A',answer:"Не замыкается контакт K1"})).toEqual(await hints({...relay,uid:'order.0009',caseId:'L1-018B',answer:"Нет напряжения на выводе обмотки реле K1"}));
 const mixture={broad:"Коррекция отражает реакцию блока",method:"Сравни параметры сканера",detailed:"Не записано до ремонта"};
 expect(await hints({...mixture,uid:'order.0010',caseId:'L2-017',answer:"Неучтённый воздух во впуске"})).toEqual(await hints({...mixture,uid:'order.0011',caseId:'L2-018',answer:"Подтверждена потеря подачи под нагрузкой"}));
 const signal={broad:"Форма сигнала и вклад цилиндра",method:"Подключи A/B",detailed:"Не записано до ремонта"};
 expect(await hints({...signal,uid:'order.0012',caseId:'L2-026',answer:"Непостоянный контакт сигнальной цепи"})).toEqual(await hints({...signal,uid:'order.0013',caseId:'L2-030',answer:"Подтверждено отклонение цилиндра, нужна механическая часть"}));
 const sleep={broad:"Мгновенный ток при пробуждении",method:"Измерь общий ток клещами",detailed:"Не записано до ремонта"};
 expect(await hints({...sleep,uid:'order.0014',caseId:'L1-015A',answer:"Паразитная нагрузка при спящей сети"})).toEqual(await hints({...sleep,uid:'order.0015',caseId:'L1-015B',answer:"Аудиомодуль не засыпает"}));
 const charge={broad:"Напряжение источника и батареи",method:"Сравни DC на АКБ",detailed:"Не записано до ремонта"};
 expect(await hints({...charge,uid:'order.0016',caseId:'L1-014A',answer:"Низкое DC при нормальных пульсациях"})).toEqual(await hints({...charge,uid:'order.0017',caseId:'L1-014B',answer:"Избыточная переменная составляющая"}));
 const body={broad:"Электрическая команда и физическое перемещение",method:"В A/B измерь питание",detailed:"Не записаны до ремонта"};
 expect(await hints({...body,uid:'order.0018',caseId:'L1-023',answer:"Потеря питания в жгуте двери"})).toEqual(await hints({...body,uid:'order.0019',caseId:'L1-022B',answer:"Подтверждённое механическое препятствие"}));
 const sensor={broad:"Показание сканера",method:"В двух положениях сравни источник",detailed:"Не записано до ремонта"};
 expect(await hints({...sensor,uid:'order.0020',caseId:'L2-004',answer:"Локальная потеря сигнала A в соединении"})).toEqual(await hints({...sensor,uid:'order.0021',caseId:'L2-005',answer:"Потеря общей опоры после источника"}));
 const timing={broad:"Цель блока и фактическое событие",method:"В двух режимах запиши цель",detailed:"Не записано до ремонта"};
 expect(await hints({...timing,uid:'order.0024',caseId:'L3-UOZ-A',answer:"Команда реализуется, но искажён вход ограничения"})).toEqual(await hints({...timing,uid:'order.0025',caseId:'L3-UOZ-B',answer:"Искра не совпадает с целью: нарушение угловой опоры"}));
 expect(errors).toEqual([]);
});
