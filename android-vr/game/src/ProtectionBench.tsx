import {useReducer,useState} from 'react';
import {protectInitial,protectReduce,protectFixture} from './protectionModel';
import {labMeterInitial,labMeterReduce} from './labMeter';
import LabMeter,{LabTerminal,labRecordText} from './LabMeter';
const points={source:'1 · плюс источника',load:'2 · вывод нагрузки',gnd:'3 · возврат нагрузки'};
const wires={branch:'Один провод нагрузки',pair:'Оба провода нагрузки'};
export default function ProtectionBench(){
 const [s,run]=useReducer(protectReduce,undefined,protectInitial),[meter,dispatch]=useReducer(labMeterReduce,undefined,labMeterInitial);
 const [records,setRecords]=useState<string[]>([]);
 return <div className="card protection"><span className="kicker">L1-005 · ЗАЩИТА ЦЕПИ</span><h2>Предохранитель срабатывает снова</h2>
  <p>Источник 12 В, условный F2 5 А, эталон нагрузки 6 Ом. Модель намеренно идеализирует срабатывание. Ω разрешён только для отдельно изолированной учебной ветви при отключённом источнике, не процедура реального авто.</p>
  <div className="control-grid"><button onClick={()=>{dispatch({type:'clear'});run('power')}}>{s.power?'Отключить питание стенда':'Включить питание стенда'}</button><button onClick={()=>run('inspect')}>Исследовать ветвь без питания</button><button onClick={()=>{dispatch({type:'clear'});run('repair')}}>Устранить учебный дефект</button><button onClick={()=>{dispatch({type:'clear'});run('replace')}}>Восстановить F2 · 5 А</button></div>
  <div className="bench-display"><div><small>F2</small><strong data-testid="fuse-state">{s.fuse==='good'?'ЦЕЛ':'ОТКРЫТ'}</strong></div><div><small>Источник</small><strong>{s.power?'ВКЛ':'ВЫКЛ'}</strong></div><div><small>Повторные срабатывания</small><strong data-testid="fuse-trips">{s.trips}</strong></div></div>
  <svg className="bench-diagram lab-wiring" viewBox="0 0 310 150" aria-label="Условная цепь источника, F2 и нагрузки">
   <path d="M30 40H110M160 40H280V70M280 100V121H30V90M30 40V70"/><line x1="12" y1="70" x2="48" y2="70"/><line x1="20" y1="90" x2="40" y2="90"/>
   <rect x="110" y="32" width="50" height="16" rx="2" fill="#344e50" stroke="#b8c9bc"/>
   {s.fuse==='good'?<line x1="110" y1="40" x2="160" y2="40"/>:<><line x1="110" y1="40" x2="132" y2="40"/><line x1="138" y1="40" x2="160" y2="40"/></>}
   <rect x="271" y="70" width="18" height="30" rx="3" fill={s.power&&s.fuse==='good'?'#d1aa65':'#475756'}/><text x="127" y="25">F2</text><text x="205" y="87">нагрузка</text><text x="10" y="18">12 В</text>
   {([['source','1',65,40],['load','2',245,40],['gnd','3',200,121]] as const).map(([id,label,x,y])=><LabTerminal key={id} {...{id,label,x,y}} state={meter} dispatch={dispatch}/>)}
  </svg>
  <LabMeter state={meter} dispatch={dispatch} fixture={protectFixture(s)} pointLabels={points} wireLabels={wires} modes={['V','ohm','clamp','off']} records={records} onRecord={(v,m)=>{setRecords(old=>[...new Set([...old,(s.short?'до ремонта':'после ремонта')+' · '+(s.power?'ВКЛ':'ВЫКЛ')+' · '+labRecordText(v,m,points,wires)])]);run({type:'measure',meter:m})}}/>
  <div className="task"><b>Контроль после ремонта</b><span>{s.inspected&&!s.short?'✓':'○'} сопротивление изолированной ветви</span><span>{s.voltageChecked?'✓':'○'} напряжение нагрузки</span><span>{s.currentChecked?'✓':'○'} ток одного проводника</span></div>
  <div className="message" role="status" data-testid="protection-message">{s.message}</div>
  <div className="control-grid" style={{marginTop:10}}><button onClick={()=>run('verify')}>Записать контроль защиты</button><button className="primary" onClick={()=>run('finish')}>Завершить упражнение</button></div>
  <button className="secondary" onClick={()=>{run('reset');dispatch({type:'mode',mode:'off'});setRecords([])}}>Сбросить стенд</button>
 </div>;
}
