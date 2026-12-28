import {careerMessage} from './careerCopy';
import {useReducer} from 'react';
import {cafeInitial,cafeFixture,type CafeAction} from './cafeQuest';
import {labMeterInitial,labMeterReduce} from './labMeter';
import LabMeter,{LabTerminal} from './LabMeter';
import type {GameState} from './model';
const labels={source:'Источник',inspect:'Внешний осмотр',rest:'Нагрузка A',move:'Нагрузка B'};
const points={source:'1 · плюс источника',load:'2 · плюс нагрузки',gnd:'3 · общая опора'};
export default function CafeQuest({state,onAction}:{state:GameState;onAction:(a:CafeAction)=>void}){
 const s=state.cafeQuest||cafeInitial(),[meter,dispatch]=useReducer(labMeterReduce,undefined,labMeterInitial);
 return <div className="card cafe-quest"><span className="kicker">ЛЕНА · КАФЕ «У ПОВОРОТА»</span><h2>Пропадает питание</h2><p>Лена попросила проверить USB-адаптер: питание пропадает при движении кабеля. Это отдельная цепь 5 В.</p>
 {s.phase==='offered'&&<button className="primary" onClick={()=>onAction('accept')}>Помочь Лене</button>}
 {(s.phase==='diagnose'||s.phase==='retest')&&<>
  <div className="control-grid"><button onClick={()=>onAction('inspect')}>Осмотреть кабель</button><button className={(s.position||'A')==='A'?'active-control':''} onClick={()=>onAction({type:'position',position:'A'})}>Положение кабеля A</button><button className={s.position==='B'?'active-control':''} onClick={()=>onAction({type:'position',position:'B'})}>Положение кабеля B</button></div>
  <svg className="bench-diagram lab-wiring" viewBox="0 0 310 140" aria-label="Вымышленный источник и кабель с нагрузкой">
   <path d="M30 36H100 Q155 10 210 36H280V65M280 98V111H30V77M30 36V57"/><line x1="15" y1="57" x2="45" y2="57"/><line x1="20" y1="77" x2="40" y2="77"/>
   <rect x="271" y="65" width="18" height="33" rx="3" fill="#527b7b"/><text x="10" y="17">5 В</text><text x="105" y="53">Кабель · {s.position||'A'}</text><text x="209" y="82">Нагрузка</text>
   {([['source','1',65,36],['load','2',245,36],['gnd','3',155,111]] as const).map(([id,label,x,y])=><LabTerminal key={id} {...{id,label,x,y}} state={meter} dispatch={dispatch}/>)}
  </svg>
  <LabMeter caption="ПРОВЕРКА КАБЕЛЯ" state={meter} dispatch={dispatch} fixture={cafeFixture(s)} pointLabels={points} records={s.observations||[]} modes={['V','off']} onRecord={(_,m)=>onAction({type:'meter',meter:m})}/>
 </>}
 {s.phase==='diagnose'&&<button className="primary" onClick={()=>{dispatch({type:'clear'});onAction('conclude')}}>Обосновать дефект кабеля</button>}
 {s.phase==='repair'&&<button className="primary" onClick={()=>onAction('repair')}>Заменить кабель</button>}
 {s.phase==='retest'&&<button className="primary" onClick={()=>onAction('finish')}>Закрыть задачу Лены</button>}
 {s.phase==='done'&&<div className="success" data-testid="cafe-complete"><b>✓ Задача закрыта</b><span>Не обязательная для сюжетной кампании.</span></div>}
 <div className="message" data-testid="cafe-message">{careerMessage(s.message)}</div>
 <div className="journal"><h3>Записи</h3><ol>{s.records.map((r,i)=><li key={i}><span>{labels[r.kind]} · {r.value===null?'осмотр':r.value.toFixed(2)+' В'}</span><small>{r.afterRepair?'после':'до'} замены</small></li>)}</ol></div>
 </div>;
}
