import {test,expect} from '@playwright/test';
import {acceptFirstOrder} from '../family/spatial.mjs';
import {controls,watchErrors} from '../family/support.mjs';
import {labActions,openPhysicalLab} from './labActions.mjs';

test('CourseLabs: direct divider/Pull-Up/PWM/reverse, three schematic schools and persisted lazy badges',async({page},testInfo)=>{
 test.setTimeout(240000);
 const errors=watchErrors(page),{button,click}=controls(page),{probe}=labActions(page);
 await page.goto('/');
 await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-ready','true');
 await expect.poll(async()=>['owner','guarded'].includes(await page.getByTestId('save-writer').getAttribute('data-mode'))).toBe(true);
 await acceptFirstOrder(page);
 await openPhysicalLab(page);await click('Лабораторные курса');
 await expect(button('Делитель NTC')).toBeVisible();
 // A source reading is not the divider evidence.
 await click('0 Ом');await expect(page.getByTestId('lab-record')).toBeDisabled();
 await probe('V','source','gnd','12.00');await click('Завершить лабораторную');
 await expect(page.getByTestId('course-lab-message')).toContainText('Сначала запиши');
 for(const [r,v] of [[0,'0.00'],[1000,'6.00'],[5000,'10.00'],[10000,'10.91']]){
  await click(r+' Ом');await probe('V','mid','gnd',v);
 }
 await click('Завершить лабораторную');
 await expect(page.getByTestId('course-lab-message')).toContainText('✓');
 await expect(button('✓ Делитель NTC')).toBeVisible();
 await expect(page.locator('.status')).toContainText('0 XP');

 await click('Pull-Up ЭБУ');
 for(const [label,value] of [['Нормальная модель','1.00'],['Обрыв','5.00'],['Условное КЗ','0.00']]){await click(label);await probe('V','mid','gnd',value);}
 await click('Завершить лабораторную');await expect(page.getByTestId('course-lab-message')).toContainText('✓');
 await click('ШИМ · среднее/RMS');await click('Завершить сравнение');await expect(page.getByTestId('wave-lab-message')).toContainText('Нужны');
 for(const [label,avg,rms] of [['12,4 В · 25%','3.10','6.20'],['12,4 В · 50%','6.20','8.77'],['6,2 В · постоянный уровень','6.20','6.20'],['12,4 В · 75%','9.30','10.74']]){
  await click(label);const metrics=page.getByTestId('wave-metrics');
  await expect(metrics).toContainText('Среднее '+avg);await expect(metrics).toContainText('RMS '+rms);await click('Записать форму и величины');
 }
 await click('Сигналы одинаковы, ток мотора одинаков');await click('Завершить сравнение');await expect(page.getByTestId('wave-lab-message')).toContainText('Нужны');
 await click('RMS и форма отличаются; ток мотора не доказан');await click('Завершить сравнение');await expect(page.getByTestId('wave-lab-message')).toContainText('✓');
 await testInfo.attach('pwm-measured',{body:await page.screenshot(),contentType:'image/png'});
 await click('Реверс · реле');await expect(page.getByTestId('reverse-metrics')).toContainText('A — В');
 await probe('V','a','b','0.00');await click('Завершить сравнение');await expect(page.getByTestId('wave-lab-message')).toContainText('Нужны');
 for(const [id,a,b,d] of [['00',0,0,0],['10',12,0,12],['01',0,12,-12],['11',12,12,0]]){
  await click('K1='+id[0]+' · K2='+id[1]);await probe('V','a','gnd',a.toFixed(2));await probe('V','b','gnd',b.toFixed(2));await probe('V','a','b',d.toFixed(2));
  await expect(page.getByTestId('reverse-metrics')).toContainText('A '+a+' В · B '+b+' В · A−B '+d+' В');
 }
 await click('Ноль на моторе доказывает обесточивание');await click('Завершить сравнение');await expect(page.getByTestId('wave-lab-message')).toContainText('Нужны');
 await click('Разность 0 В, но потенциалы различны');await click('Завершить сравнение');await expect(page.getByTestId('wave-lab-message')).toContainText('✓');
 await testInfo.attach('reverse-measured',{body:await page.screenshot(),contentType:'image/png'});

 // Deliberately hold only the real lazy module on a fresh navigation,
 // so the assertion observes the fallback and then the actual persisted badge.
 let release;const gate=new Promise(resolve=>{release=resolve;});
 let requests=0;
 await page.route('**/CourseLabs-*.js',async route=>{requests++;await gate;await route.continue();});
 try{
  await page.reload({waitUntil:'networkidle'});
  await openPhysicalLab(page);await click('Лабораторные курса');
  await expect(page.getByTestId('panel-loading')).toBeVisible();
  await expect.poll(()=>requests).toBe(1);
  release();
  for(const name of ['✓ Делитель NTC','✓ Pull-Up ЭБУ','✓ ШИМ · среднее/RMS','✓ Реверс · реле'])await expect(button(name)).toBeVisible();
  await expect(page.getByTestId('panel-loading')).toHaveCount(0);
  await expect(page.locator('.status')).toContainText('0 XP');
  await testInfo.attach('persisted-course-lab-badge',{body:await page.screenshot(),contentType:'image/png'});
 }finally{release();}
 await click('Чтение схем · М10–13');await click('F2 · соседняя');await expect(page.getByTestId('schema-message')).toContainText('не очередной');
 for(const x of ['30 · питание','F1','K1','X1','L1 · лампа','31 · масса'])await click(x);
 await expect(page.getByTestId('schema-message')).toContainText('✓');
 await click('Японская/корейская школа');for(const x of ['B+ · питание','J/B · F1','R1','J/C · C1','L1 · лампа','E1 · масса'])await click(x);
 await expect(page.getByTestId('schema-message')).toContainText('✓');
 await click('Американская школа');for(const x of ['HOT ALL TIMES','Fuse F1','Relay R1','C101','Lamp L1','G101'])await click(x);
 await expect(page.getByTestId('schema-message')).toContainText('✓');
 await expect(page.locator('.status')).toContainText('0 XP');
 await testInfo.attach('schematic-schools',{body:await page.screenshot(),contentType:'image/png'});
 expect(errors).toEqual([]);
});

test.describe('Narrow schematic surface',()=>{
 test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 test('CourseLabs: three schematic schools on narrow touch and keyboard',async({page},testInfo)=>{
  test.setTimeout(150000);
  const errors=watchErrors(page),{button,click}=controls(page);
  await page.goto('/');
  await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-ready','true');
  await expect.poll(async()=>['owner','guarded'].includes(await page.getByTestId('save-writer').getAttribute('data-mode'))).toBe(true);
  await acceptFirstOrder(page,{touch:true});await openPhysicalLab(page,'bench',{touch:true});await click('Лабораторные курса');
  await click('Чтение схем · М10–13');
  const sheet=page.getByTestId('schematic-practice-sheet');
  const schools=[
   ['Немецкая школа',['30 · питание','F1','K1','X1','L1 · лампа','31 · масса'],'F2 · соседняя'],
   ['Японская/корейская школа',['B+ · питание','J/B · F1','R1','J/C · C1','L1 · лампа','E1 · масса'],'F2 · соседняя'],
   ['Американская школа',['HOT ALL TIMES','Fuse F1','Relay R1','C101','Lamp L1','G101'],'Circuit 200'],
  ];
  for(const [index,[name,labels,branch]] of schools.entries()){
   if(index)await click(name);
   await expect(sheet).toBeVisible();
   const geometry=await sheet.evaluate(svg=>{
    const rect=svg.getBoundingClientRect(),view=svg.viewBox.baseVal;
    return {width:rect.width,viewport:innerWidth,nodes:[...svg.querySelectorAll('[data-node]')].map(g=>{
     const b=g.getBBox();return b.x>=view.x&&b.y>=view.y&&b.x+b.width<=view.x+view.width&&b.y+b.height<=view.y+view.height;
    })};
   });
   expect(geometry.width).toBeGreaterThan(200);expect(geometry.width).toBeLessThanOrEqual(geometry.viewport);
   expect(geometry.nodes).toEqual(Array(7).fill(true));
   await sheet.getByRole('button',{name:branch,exact:true}).tap();
   await expect(page.getByTestId('schema-progress')).toContainText('0/6');
   await expect(page.getByTestId('schema-message')).toContainText('не очередной');
   for(const [i,label] of labels.entries()){
    const node=sheet.getByRole('button',{name:label,exact:true});
    if(i===0)await node.press('Enter');else await node.tap();
    await expect(node).toHaveAttribute('aria-pressed','true');
   }
   await expect(page.getByTestId('schema-message')).toContainText('✓');
   await expect(sheet.locator('path.schematic-wire.marked')).toHaveCount(5);
   await testInfo.attach('schematic-narrow-'+index,{body:await sheet.screenshot(),contentType:'image/png'});
  }
  await expect(page.locator('.status')).toContainText('0 XP');
  await page.reload();
  await openPhysicalLab(page,'bench',{touch:true});await click('Лабораторные курса');await click('Чтение схем · М10–13');
  for(const [name] of schools)await expect(button('✓ '+name)).toBeVisible();
  expect(errors).toEqual([]);
 });
});
