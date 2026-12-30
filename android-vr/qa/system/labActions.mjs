import {expect} from '@playwright/test';

// Same actual meter/point controls for the independent bench and course
// labs. No direct reducer/fixture mutation and no synthetic reading.
export function labActions(page){
 const probe=async(mode,red,black,value,{diagram=false}={})=>{
  const prefix=diagram?'lab-diagram-':'lab-point-';
  await page.getByTestId('lab-mode-'+mode).click();
  await page.getByTestId(prefix+red).click();
  await expect(page.getByTestId('lab-record')).toBeDisabled();
  await page.getByTestId(prefix+black).click();
  await expect(page.getByTestId('lab-meter-reading')).toContainText(value);
  await page.getByTestId('lab-record').click();
 };
 const clamp=async(wire,value)=>{
  await page.getByTestId('lab-mode-clamp').click();
  await expect(page.getByTestId('lab-record')).toBeDisabled();
  await page.getByTestId('lab-wire-'+wire).click();
  await expect(page.getByTestId('lab-meter-reading')).toContainText(value);
  await page.getByTestId('lab-record').click();
 };
 return {probe,clamp};
}

// The specialist badge is a real precondition for the independent normal
// tuning career, and one of the five persistent bench credentials. Share
// the same UI sequence, not a fake badge. The keyboard check is unique to
// the bench scenario; the existing graph-drag project stays unchanged.
export async function earnTuningCredential(page,click,{keyboardCheck=false}={}){
 const modes=['Низкая нагрузка','Средняя нагрузка','Высокая нагрузка'],message=page.getByTestId('tuning-message');
 await click('Сохранить учебную калибровку');await expect(message).toContainText('запрещено');
 await click('Записать штатный эталон');
 const high=page.getByRole('slider',{name:'Высокая нагрузка',exact:true});await high.focus();await high.press('End');
 for(const mode of modes)await click('Тест: '+mode);
 await click('Сохранить учебную калибровку');await expect(message).toContainText('запрещено');
 await click('Вернуть штатную карту');
 if(keyboardCheck){
  const point=page.getByTestId('tune-graph-point-0');await point.focus();await point.press('ArrowUp');
  await expect(point).toHaveAttribute('aria-valuenow','101');await expect(page.getByTestId('tune-plot-result-0')).toContainText('Не испытано');
  await click('Вернуть штатную карту');await expect(point).toHaveAttribute('aria-valuenow','100');
 }
 const low=page.getByRole('slider',{name:'Низкая нагрузка',exact:true});await low.focus();for(let i=0;i<4;i++)await low.press('ArrowRight');
 for(const mode of modes)await click('Тест: '+mode);
 await click('Сохранить учебную калибровку');await expect(message).toContainText('✓');
}
