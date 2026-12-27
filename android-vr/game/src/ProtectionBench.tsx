import {useReducer} from 'react';
import {protectInitial,protectReduce,protectCurrent,protectVoltage} from './protectionModel';
export default function ProtectionBench(){
 const [s,run]=useReducer(protectReduce,undefined,protectInitial);
 return <div className="card protection"><span className="kicker">L1-005 · ЗАЩИТА ЦЕПИ</span><h2>Предохранитель срабатывает снова</h2>
  <p>Источник 12 В, условный F2 5 А, эталон нагрузки 6 Ом. Модель намеренно идеализирует срабатывание — это не номиналы и не инструкция для реального авто.</p>
  <div className="control-grid"><button onClick={()=>run('power')}>{s.power?'Отключить питание стенда':'Включить питание стенда'}</button><button onClick={()=>run('inspect')}>Исследовать ветвь без питания</button><button onClick={()=>run('repair')}>Устранить учебный дефект</button><button onClick={()=>run('replace')}>Восстановить F2 · 5 А</button></div>
  <div className="bench-display"><div><small>F2</small><strong data-testid="fuse-state">{s.fuse==='good'?'ЦЕЛ':'ОТКРЫТ'}</strong></div><div><small>Источник</small><strong>{s.power?'ВКЛ':'ВЫКЛ'}</strong></div><div><small>Ток нагрузки</small><strong data-testid="protection-current">{protectCurrent(s).toFixed(2)} А</strong></div><div><small>Напряжение нагрузки</small><strong>{protectVoltage(s).toFixed(2)} В</strong></div><div><small>Повторные срабатывания</small><strong data-testid="fuse-trips">{s.trips}</strong></div></div>
  <div className="message" role="status" data-testid="protection-message">{s.message}</div>
  <div className="control-grid" style={{marginTop:10}}><button onClick={()=>run('verify')}>Записать контроль защиты</button><button className="primary" onClick={()=>run('finish')}>Завершить упражнение</button></div>
  <button className="secondary" onClick={()=>run('reset')}>Сбросить стенд</button>
 </div>;
}
