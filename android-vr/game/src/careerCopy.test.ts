import {describe,it,expect} from 'vitest';
import {careerMessage} from './careerCopy';
describe('career presentation of legacy saved statuses',()=>{
 it('keeps an isolation warning and its meaning but drops the old training label',()=>{expect(careerMessage('Отключи учебное питание. Выключатель фар не обесточивает F1.')).toBe('Отключи питание цепи. Выключатель фар не обесточивает F1.');});
 it('preserves unrelated evidence and error text',()=>{const source='Под нагрузкой записаны АКБ 12,30 В, выход 12,40 В и переменная составляющая 0,12 В.';expect(careerMessage(source)).toBe(source);});
 it('normalizes relay winding terminology but preserves ignition coil language',()=>{
  expect(careerMessage('Красный щуп: Управляющий вход катушки K1.')).toContain('Вывод обмотки реле K1 со стороны S1');expect(careerMessage('Нет команды катушки K1')).not.toMatch(/катушк/i);expect(careerMessage('Проверка катушки зажигания')).toBe('Проверка катушки зажигания');
 });
});
