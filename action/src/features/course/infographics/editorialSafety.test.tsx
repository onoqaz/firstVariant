import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AdvancedNetsInfographic } from './AdvancedNetsInfographic';
import { SpecialSystemsInfographic } from './SpecialSystemsInfographic';
import { SecurityAndSteeringInfographic, keyModelVoltage } from './SecurityAndSteeringInfographic';

import { AcManifoldInfographic } from './AcManifoldInfographic';
import { IgnitionSparkInfographic } from './IgnitionSparkInfographic';
import { VacuumBoostSimulator } from '../../simulators/VacuumBoostSimulator';
import { FluidPressureViewer } from '../../simulators/embedded/FluidPressureViewer';
import { EngineAirFuelInfographic } from './EngineAirFuelInfographic';
import { TransmissionAwdInfographic } from './TransmissionAwdInfographic';
afterEach(cleanup);
describe('editorially reviewed safety widgets',()=>{
  it('HV review checklist never authorizes contact even when every item is checked',()=>{
    render(<SpecialSystemsInfographic />);
    expect(screen.getByText(/Нет оснований начинать работу/)).toBeTruthy();
    for(const check of screen.getAllByRole('checkbox'))fireEvent.click(check);
    expect(screen.getByText(/НЕ реальный допуск/)).toBeTruthy();
    expect(screen.queryByText(/Допуск к оранжевым кабелям открыт/)).toBeNull();
  });
  it('resistive button voltage is derived from the declared virtual circuit',()=>{
    expect(keyModelVoltage(null)).toBe(5);
    expect(keyModelVoltage(1000)).toBe(2.5);
    expect(keyModelVoltage(2000)).toBeCloseTo(3.333);
    render(<SecurityAndSteeringInfographic defaultTab="steering"/>);
    fireEvent.click(screen.getByRole('button',{name:'Mute'}));
    expect(screen.getByText('3.33 В')).toBeTruthy();
  });
  it('authorization model distinguishes recognition and permission from engine start',()=>{
    render(<SecurityAndSteeringInfographic/>);
    expect(screen.getByText(/Авторизация подтверждена, запуск не проверен/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Нет распознавания'}));
    expect(screen.getByText(/Нет подтверждённого обмена/)).toBeTruthy();
    expect(screen.getByText(/Запуск не разрешён в модели/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Право не подтверждено'}));
    expect(screen.getByText(/Запуск не разрешён в модели/)).toBeTruthy();
  });
  it('network evidence does not condemn a node or declare software manipulation',()=>{
    render(<AdvancedNetsInfographic/>);
    expect(screen.getByText(/не доказывает поломку C/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Открыть независимую запись питания C'}));
    expect(screen.getByText(/не доказывает дефект самого C/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'DTC, Readiness, CVN'}));
    expect(screen.getByText(/Пустая память не означает исправность/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Лог B · добавить сравнение'}));
    expect(screen.getByText(/Изменение ПО и умысел не доказаны/)).toBeTruthy();
  });
  it('A/C comparison does not infer refrigerant mass or authorize intervention',()=>{
    render(<AcManifoldInfographic />);
    fireEvent.click(screen.getByRole('button',{name:'Оба ниже опоры'}));
    expect(screen.getByText(/Возможны малая масса, малая производительность/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'LP ниже / HP выше'}));
    expect(screen.getByText(/Место дефекта не доказано/)).toBeTruthy();
  });
  it('ignition waveform and connector functions are not conclusive diagnoses or pinouts',()=>{
    render(<IgnitionSparkInfographic />);
    expect(screen.getByText(/Отсутствие колебаний не доказывает межвитковое КЗ/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Катушки 2 / 3 / 4-pin'}));
    expect(screen.getByText(/Четвёртый контакт не обязательно IGF/)).toBeTruthy();
  });
  it('vacuum archive never allows brake intervention and cannot prove whole system by absent smoke',()=>{
    render(<VacuumBoostSimulator initialState={{fault:'booster-torn',smokeTestOn:true,mityvacTest:true}}/>);
    expect(screen.getByText(/Остановить эксплуатацию/)).toBeTruthy();
    expect(screen.getByText(/герметичность всех ветвей не доказана/)).toBeTruthy();
    expect(screen.getByText(/модель не даёт допуска/)).toBeTruthy();
  });
  it('fuel archive distinguishes target pressure from start authorization',()=>{
    render(<FluidPressureViewer initialState={{mode:'common-rail',loadPct:10,fault:'fault-a'}}/>);
    expect(screen.getByText(/разрешение пуска не моделируется/)).toBeTruthy();
    expect(screen.getByText(/Не вскрывать топливный контур/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Система исправна'}));
    expect(screen.getByText(/разрешение пуска не моделируется/)).toBeTruthy();
  });
  it('mixture model marks synthetic correction as evidence, not proof',()=>{
    render(<EngineAirFuelInfographic/>);
    fireEvent.click(screen.getByRole('button',{name:'Весы 14.7 : 1 (STFT)'}));
    expect(screen.getByText(/нужен отдельный отчёт герметичности/)).toBeTruthy();
  });
  it('AWD archive distinguishes request from permission and current from mechanical response',()=>{
    render(<TransmissionAwdInfographic/>);
    expect(screen.getByText(/Не приговаривать насос/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Запись B'}));
    expect(screen.getByText(/Не объявлять забитую сетку/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'ISS / OSS'}));
    expect(screen.getByText('Отношение: 2:1')).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Сменить архив валов'}));
    expect(screen.getByText('Отношение: 3:1')).toBeTruthy();
    expect(screen.getByText(/причина не доказана/)).toBeTruthy();
  });
});
