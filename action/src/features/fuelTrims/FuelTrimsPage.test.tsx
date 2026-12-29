import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FuelTrimsPage } from './FuelTrimsPage';

const { completeMission }=vi.hoisted(()=>({completeMission:vi.fn()}));
vi.mock('../../store/useProgressStore',()=>({useProgress:()=>({state:{completedMissions:[]},completeMission})}));
afterEach(()=>{cleanup();vi.restoreAllMocks();completeMission.mockClear();});
describe('fuel model evidence gate',()=>{
  it('requires two operating records and independent archive before rewarding a conclusion',()=>{
    vi.spyOn(Math,'random').mockReturnValue(0);
    render(<FuelTrimsPage initialMode="exam"/>);
    const guess=screen.getByRole('button',{name:'Норма (эталонный двигатель 2.0L)'});
    fireEvent.click(guess);
    expect(screen.getByText(/Сначала зафиксируйте два режима/)).toBeTruthy();
    expect(completeMission).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'Записать ХХ'}));
    fireEvent.click(screen.getByRole('button',{name:'Под нагрузкой 3500 об/мин'}));
    fireEvent.click(screen.getByRole('button',{name:'Записать нагрузку'}));
    fireEvent.click(guess);
    expect(completeMission).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'Открыть независимый архив'}));
    expect(screen.getByText(/Сопоставимые архивы: подача соответствует запросу/)).toBeTruthy();
    fireEvent.click(guess);
    expect(screen.getByText(/Верно для этой модели и независимого архива/)).toBeTruthy();
    expect(completeMission).toHaveBeenCalledTimes(1);
    expect(completeMission).toHaveBeenCalledWith('fuel-trim-exam',50);
  });
  it('labels open-loop trim as unavailable for comparison and includes false-lean exhaust archive',()=>{
    render(<FuelTrimsPage initialMode="study"/>);
    fireEvent.click(screen.getByRole('button',{name:/Воздух в выпуске до управляющего датчика/}));
    expect(screen.getByText(/это не доказательство бедной смеси в цилиндре/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Режим модели'),{target:{value:'100'}});
    expect(screen.getByText(/STFT не активно в этом режиме/)).toBeTruthy();
    expect(screen.getByText(/текущая применимость в этой точке не подтверждена/)).toBeTruthy();
    expect(screen.queryByText(/Условное произведение поправок:/)).toBeNull();
  });
});
