import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {controls,openDebug,openPanel,closePanel,playerSlots,watchErrors} from '../family/support.mjs';
import {aimAndUseFast,openNtcInspection,closeNtcInspection} from '../family/spatial.mjs';
const data=rel=>JSON.parse(readFileSync(new URL('../../game/src/data/'+rel,import.meta.url),'utf8'));
const master=data('entities/npcs.json')['npc.master'],label=data('text/ru.world.json')[master.sceneTextUid];

test('Mentor: actual specialist lesson, physical progressive consultation and independent proof',async({page},testInfo)=>{
 test.setTimeout(150000);
 const errors=watchErrors(page),{click,phase}=controls(page);
 await openDebug(page,testInfo,{uid:'order.0022',caseId:'L2-NTC-A'});
 const normal=await playerSlots(page),button=page.getByRole('button',{name:'Спросить у мастера',exact:true});
 await expect(button).toHaveCount(0);await openNtcInspection(page);await expect(button).toHaveCount(0);
 await closeNtcInspection(page);await closePanel(page);
 const {x,markerY,z}=master.fixedAnchor;
 const consult=()=>aimAndUseFast(page,x,markerY,z,label);
 await consult();const focus=page.getByTestId('mentor-course-focus'),source=page.getByTestId('course-source-text');
 await expect(focus).toBeVisible();await expect(page.getByTestId('course-material')).toHaveAttribute('data-module-id','21');
 await expect(source).toBeVisible();expect((await source.textContent()).length).toBeGreaterThan(1000);
 await expect(page.getByTestId('course-mark-read')).toBeEnabled();
 await page.getByTestId('course-mark-read').click();await expect(page.getByTestId('course-mark-read')).toBeDisabled();
 await page.getByTestId('mentor-course-return-bottom').click();await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
 const speech=page.locator('.world-dialog');
 for(const [level,phrase] of [['1','Сканер сообщает то, что видит вход блока'],['2','Сравни две температурные точки'],['3','Не записано до ремонта']]){
  await consult();await expect(speech).toContainText(phrase);await expect(speech).not.toContainText('Смещена характеристика NTC');
  await expect(page.getByTestId('mentor-hint-state')).toHaveAttribute('data-hint-level',level);
  await expect(page.getByTestId('diagnostic-panel')).toBeHidden();
 }
 await openPanel(page);await click('Смещена характеристика NTC');await phase('Диагностика');
 await expect(page.getByTestId('order-feedback')).toContainText(/Не записан[оы]/);
 expect(await playerSlots(page)).toEqual(normal);expect(errors).toEqual([]);
});
