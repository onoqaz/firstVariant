import {test,expect} from '@playwright/test';
import {controls,watchErrors} from '../family/support.mjs';
test('normalized calibration graph: real drag, recorded comparison and reversible restore',async({page},testInfo)=>{
 const errors=watchErrors(page),{click}=controls(page);
 await page.goto('/');await expect(page.locator('canvas[data-ready="true"]')).toHaveCount(1);
 await click('Стенд');await click('Лаборатория');await click('Чип-тюнинг');
 await click('Записать штатный эталон');
 const point=page.getByTestId('tune-graph-point-0');await point.scrollIntoViewIfNeeded();
 const circle=await point.locator('circle').last().boundingBox(),plot=await page.locator('.tune-curve').boundingBox();
 if(!circle||!plot)throw Error('Calibration graph not visible');
 const px=circle.x+circle.width/2,py=circle.y+circle.height/2;
 await page.mouse.move(px,py);await page.mouse.down();await page.mouse.move(px,py-12*plot.height/151,{steps:4});await page.mouse.up();
 await expect(point).toHaveAttribute('aria-valuenow','104');
 await expect(page.getByTestId('tune-plot-result-0')).toContainText('Не испытано');
 await click('Тест: Низкая нагрузка');await expect(page.getByTestId('tune-plot-result-0')).toContainText('Отклик 100 → 104');
 await testInfo.attach('calibration-graph',{body:await page.getByTestId('tuning-plot').screenshot(),contentType:'image/png'});
 await page.getByTestId('tune-plot-restore').click();await expect(point).toHaveAttribute('aria-valuenow','100');await expect(page.getByTestId('tune-plot-result-0')).toContainText('Не испытано');
 expect(errors).toEqual([]);
});
