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
