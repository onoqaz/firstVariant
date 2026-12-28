import { cleanup,fireEvent,render,screen,within } from '@testing-library/react';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {MistakesLabPage} from './MistakesLabPage';
vi.mock('../../store/useProgressStore',()=>({useProgress:()=>({state:{completedMissions:[]},completeMission:vi.fn()})}));
vi.mock('../car3d/soundEngine',()=>({CarSoundEngine:class{dispose(){} playDisasterPop(){}}}));
afterEach(cleanup);
describe('mistake refusal boundaries',()=>{
 it('does not grant SRS, fuel or protection intervention after choosing the safe virtual action',()=>{
  render(<MistakesLabPage/>);
  const buttons=screen.getAllByRole('button',{name:'Выбрать отказ / передачу специалисту'});
  expect(buttons).toHaveLength(6);
  for(const i of [0,1,2,4,5])fireEvent.click(buttons[i]);
  expect(screen.getByText(/НЕ реальный допуск к работам/)).toBeTruthy();
  expect(screen.getByText(/Не подключать измерительный прибор, резистор/)).toBeTruthy();
  expect(screen.getByText(/Остановка мотора и ожидание не гарантируют/)).toBeTruthy();
  expect(screen.getByText(/Не заменять предохранитель лампой/)).toBeTruthy();
  expect(screen.queryByText(/выждать 10–15 минут/)).toBeNull();
  expect(screen.queryByText(/подождать 1–2 минуты/)).toBeNull();
  expect(within(screen.getByRole('heading',{name:'Полигон типовых ошибок'}).parentElement!).getByText(/условные/)).toBeTruthy();
 });
});
