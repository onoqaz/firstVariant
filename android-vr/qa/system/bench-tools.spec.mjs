import {test,expect} from '@playwright/test';
import {acceptFirstOrder} from '../family/spatial.mjs';
import {controls,watchErrors} from '../family/support.mjs';
import {labActions,earnTuningCredential,openPhysicalLab} from './labActions.mjs';

async function normalBench(page,kind='bench'){
 const errors=watchErrors(page),ui=controls(page);
 await page.goto('/');
 await expect(page.getByTestId('workshop-canvas')).toHaveAttribute('data-ready','true');
 await expect(page.getByTestId('save-writer')).toHaveAttribute('data-mode',/owner|guarded/);
 await acceptFirstOrder(page);
 await ui.phase('Диагностика');
 await ui.click('Стенд');await expect(page.getByTestId('bench-guide')).toBeVisible();
 for(const name of ['Падение напряжения','Защита F2','Лаборатория','Лабораторные курса'])await expect(ui.button(name)).toHaveCount(0);
 await openPhysicalLab(page,kind);
 return {errors,...ui};
}
async function compactDesktopLab(page,selector){
 const panel=page.getByTestId('diagnostic-panel'),diagram=panel.locator(selector).first();
 await expect(diagram).toBeVisible();
 const geometry=await diagram.evaluate(el=>{const rect=el.getBoundingClientRect(),panel=el.closest('.panel-shell').getBoundingClientRect(),consoleRect=el.closest('.console').getBoundingClientRect();return {width:rect.width,height:rect.height,top:rect.top,bottom:rect.bottom,panelWidth:panel.width,panelCenter:panel.x+panel.width/2,viewport:innerWidth,consoleTop:consoleRect.top,consoleBottom:consoleRect.bottom}});
 expect(geometry.panelWidth).toBeLessThanOrEqual(881);expect(geometry.width).toBeLessThanOrEqual(601);expect(geometry.width).toBeGreaterThan(300);expect(geometry.height).toBeLessThanOrEqual(301);expect(Math.abs(geometry.panelCenter-geometry.viewport/2)).toBeLessThanOrEqual(2);expect(geometry.top).toBeGreaterThanOrEqual(geometry.consoleTop-1);expect(geometry.bottom).toBeLessThanOrEqual(geometry.consoleBottom+1);
}
const attach=async(page,testInfo,name)=>testInfo.attach(name,{body:await page.screenshot(),contentType:'image/png'});

test('Independent voltage and protection bench: actual signed probes, branch/pair clamp, isolation and verified F2',async({page},testInfo)=>{
 test.setTimeout(180000);
 const {errors,click}=await normalBench(page),{probe,clamp}=labActions(page);
 await compactDesktopLab(page,'svg.bench-diagram');await attach(page,testInfo,'bench-compact-initial');
 await click('Потери');
 await expect(page.getByTestId('benchDesk-caption')).toHaveText('Учебный стенд');
 await expect(page.getByTestId('lab-record')).toBeDisabled();
 await probe('V','output','gnd','12.00',{diagram:true});
 await click('Подключить нагрузку');
 await probe('V','source','output','6.00',{diagram:true});
 await probe('V','output','source','-6.00');
 await clamp('branch','1.00');await clamp('pair','0.00');
 await click('Обрыв');await clamp('branch','0.00');
 await attach(page,testInfo,'bench-signed-loss');
 await click('Защита F2');await click('Восстановить F2 · 5 А');await click('Включить питание стенда');
 await expect(page.getByTestId('fuse-trips')).toHaveText('1');await expect(page.getByTestId('fuse-state')).toHaveText('ОТКРЫТ');
 await click('Исследовать ветвь без питания');await expect(page.getByTestId('protection-message')).toContainText('не измеряется');
 await page.getByTestId('lab-mode-ohm').click();await page.getByTestId('lab-point-load').click();await page.getByTestId('lab-point-gnd').click();
 await expect(page.getByTestId('lab-record')).toBeDisabled();await expect(page.getByTestId('lab-meter-hint')).toContainText('не измеряется');
 await click('Отключить питание стенда');await click('Исследовать ветвь без питания');await click('Устранить учебный дефект');
 await expect(page.getByTestId('protection-message')).toContainText('измерь сопротивление');
 await probe('ohm','load','gnd','0.20');await click('Устранить учебный дефект');
 await probe('ohm','load','gnd','6.00');await click('Восстановить F2 · 5 А');await click('Включить питание стенда');
 await click('Записать контроль защиты');await expect(page.getByTestId('protection-message')).toContainText('Не записано');
 await probe('V','source','gnd','12.00');await clamp('pair','0.00');await click('Записать контроль защиты');
 await expect(page.getByTestId('protection-message')).toContainText('напряжение на нагрузке');
 await probe('V','load','gnd','12.00');await clamp('branch','2.00');
 await click('Записать контроль защиты');await click('Завершить упражнение');await expect(page.getByTestId('protection-message')).toContainText('✓');
 await expect(page.locator('.status')).toContainText('0 XP');await attach(page,testInfo,'bench-protection-evidence');
 expect(errors).toEqual([]);
});

test('Five specialist laboratory credentials: actual scope/motor/smoke/scan and safe calibration with persistence',async({page},testInfo)=>{
 test.setTimeout(240000);
 const {errors,click,button}=await normalBench(page,'advancedLab');
 await compactDesktopLab(page,'svg.scope-plot');await attach(page,testInfo,'scope-compact-initial');
 await click('Запись 2');await click('Записать осциллограмму');await click('Выпадает импульс');
 await expect(page.getByTestId('scope-message')).toContainText('✓');
 await click('Запись 3');await click('Каналы A + B');await click('Записать осциллограмму');await click('Необычный сдвиг двух каналов');
 await expect(page.getByTestId('scope-message')).toContainText('✓');
 await click('Мотортестер');await click('Записать вклад цилиндров');await click('Отклонение: цилиндр 3');
 await expect(page.getByTestId('motor-message')).toContainText('✓');
 await click('Дымогенератор');await expect(button('Включить трассер')).toBeDisabled();
 await click('Остановить учебный двигатель');await click('Включить трассер');
 for(const z of ['1. Осмотреть участок: впускной стык','2. Осмотреть участок: вакуумная ветвь','3. Осмотреть участок: корпус фильтра'])await click(z);
 await click('Утечка: впускной стык');await expect(page.getByTestId('smoke-message')).toContainText('✓');
 await click('Сканер');await click('Записать параметры');await click('Повышенные обороты');await click('Записать параметры');await click('Проверить герметичность впуска');
 await expect(page.getByTestId('scanner-message')).toContainText('✓');
 await click('Чип-тюнинг');await earnTuningCredential(page,click,{keyboardCheck:true});
 await attach(page,testInfo,'accepted-specialist-calibration');
 await page.getByTestId('advanced-lab-close').click();await click('КПК');await expect(page.locator('.progress-book')).toContainText('Специализация · 5/5');
 await expect(page.locator('.status')).toContainText('0 XP');
 await page.reload({waitUntil:'networkidle'});await click('КПК');await expect(page.locator('.progress-book')).toContainText('Специализация · 5/5');
 await expect(page.locator('.status')).toContainText('0 XP');
 await attach(page,testInfo,'persisted-specialist-credentials');
 expect(errors).toEqual([]);
});
