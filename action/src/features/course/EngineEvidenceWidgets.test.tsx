import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { angleFromTime, combinedTrim, TimingArchiveWidget, TrimArchiveWidget } from './EngineEvidenceWidgets';
afterEach(cleanup);
describe('R11 engine evidence in course',()=>{
 it('converts signed crank angle only with independent reference',()=>{
  expect(angleFromTime(1500,2,true)).toBe(18);
  expect(angleFromTime(1500,-2,true)).toBe(-18);
  expect(angleFromTime(1500,2,false)).toBeNull();
  expect(angleFromTime(0,2,true)).toBeNull();
 });
 it('keeps percentage multiplication contextual and unavailable data distinct',()=>{
  expect(combinedTrim(10,5,true,true)).toBe(15.5);
  expect(combinedTrim(-10,10,true,true)).toBe(-1);
  expect(combinedTrim(0,0,false,true)).toBeNull();
  expect(combinedTrim(0,0,true,false)).toBeNull();
 });
 it('requires independent timing reference, matching cursor and two records before conclusion',()=>{
  render(<TimingArchiveWidget/>);
  fireEvent.change(screen.getByLabelText('Курсор в мс'),{target:{value:'2'}});
  fireEvent.click(screen.getByRole('button',{name:'Записать событие'}));
  expect(screen.getByText(/Нужна подтверждённая/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Выбор угловой опоры'),{target:{value:'independent'}});
  fireEvent.click(screen.getByRole('button',{name:'Записать событие'}));
  expect(screen.getByText('Записи: 1/2')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Исследовать причину ограничения'}));
  expect(screen.getByText(/Сначала две/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Режим B'}));
  fireEvent.change(screen.getByLabelText('Выбор угловой опоры'),{target:{value:'independent'}});
  fireEvent.change(screen.getByLabelText('Курсор в мс'),{target:{value:'1'}});
  fireEvent.click(screen.getByRole('button',{name:'Записать событие'}));
  fireEvent.click(screen.getByRole('button',{name:'Открыть независимый отчёт'}));
  fireEvent.click(screen.getByRole('button',{name:'Исследовать причину ограничения'}));
  expect(screen.getByText(/Верно. Вывод относится/)).toBeTruthy();
 });
 it('rejects open-loop and unsupported bank before evidence; accepts two valid records and independent report',()=>{
  render(<TrimArchiveWidget/>);
  fireEvent.change(screen.getByLabelText('Статус контура'),{target:{value:'open'}});
  fireEvent.click(screen.getByRole('button',{name:'Записать режим'}));
  expect(screen.getByText('Записи: 0/2')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Статус контура'),{target:{value:'active'}});
  fireEvent.change(screen.getByLabelText('Банк'),{target:{value:'2'}});
  fireEvent.click(screen.getByRole('button',{name:'Записать режим'}));
  expect(screen.getByText('Записи: 0/2')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Банк'),{target:{value:'1'}});
  fireEvent.click(screen.getByRole('button',{name:'Записать режим'}));
  expect(screen.getByText('Записи: 1/2')).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Режим B: больший расход'}));
  fireEvent.click(screen.getByRole('button',{name:'Записать режим'}));
  fireEvent.click(screen.getByRole('button',{name:'Локализован поток впуска'}));
  expect(screen.getByText(/Нужны две валидные/)).toBeTruthy();
  fireEvent.click(screen.getByRole('button',{name:'Открыть независимый отчёт'}));
  fireEvent.click(screen.getByRole('button',{name:'Локализован поток впуска'}));
  expect(screen.getByText(/Верно: подтверждена/)).toBeTruthy();
 });
});
