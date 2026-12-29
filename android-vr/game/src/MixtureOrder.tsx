import {OrderEvidence,OrderFeedback} from './OrderEvidence';
import {type MixtureRecord} from './advancedModel';
import SmokeTracer from './SmokeTracer';
import {isMixtureCase,type GameState,type Action} from './model';
export const recordText=(r:MixtureRecord)=>r.kind==='scan'?'Сканер · '+(r.target==='idle'?'холостой ход':'нагрузка')+' · коррекция +'+r.value+'%':r.kind==='smoke'?'Трассер · '+r.target+' · '+(r.value?'выход виден':'выход не обнаружен'):'Стенд подачи · индекс '+r.value+'/100';
export default function MixtureOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isMixtureCase(s.variant))return null;
 const rows=s.mixture||[];
 return <><div className="card controls mixture"><h3>Двигатель</h3><p className="tiny">Сохранён прежний протокол активного заказа. Заверши его без потери данных; новая диагностика STFT/LTFT доступна в повторении через КПК.</p><OrderEvidence state={s} testId="mixture-checklist"/><p>Сканер и индекс подачи фиксируются при работающем двигателе. Проверка герметичности — только после остановки двигателя и отключения питания.</p>
 <div className="control-grid"><button className={s.lights?'active-control':''} onClick={()=>run({type:'toggleLights'})}>{s.lights?'Остановить двигатель':'Запустить двигатель'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>
 {s.phase!=='repair'&&<><h3>Сканер и подача</h3><div className="lab-options"><button onClick={()=>run({type:'scanMixture',regime:'idle'})}>Записать коррекцию на холостом ходу</button><button onClick={()=>run({type:'scanMixture',regime:'load'})}>Записать коррекцию под нагрузкой</button><button onClick={()=>run({type:'fuelMixture'})}>Записать индекс подачи</button></div>
 <SmokeTracer key={s.seed+'-'+s.repaired} fault={s.variant} repaired={s.repaired} safe={!s.lights&&!!s.isolated&&!s.red&&!s.black&&!s.clampWire} rows={rows} onRecord={zone=>run({type:'smokeMixture',zone})}/></>}
 {rows.length>0&&<div className="journal"><h3>Записи текущего заказа</h3><ol>{rows.map((r,i)=><li key={i}><span>{recordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></div>}
 </div>
 {s.phase==='diagnose'&&<div className="card decision"><h3>Гипотеза</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'intakeLeak'})}>Неучтённый воздух</button><button onClick={()=>run({type:'diagnose',fault:'fuelSupply'})}>Недостаточная подача топлива</button></div></div>}
 {s.phase==='repair'&&<div className="card decision"><h3>Ремонт</h3><button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='intakeLeak'?'Устранить негерметичность':'Восстановить подачу топлива'}</button></div>}
 {s.phase==='retest'&&<div className="card decision"><button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></div>}
 <OrderFeedback state={s}/><button className="hint" aria-describedby={s.phase==='diagnose'||s.phase==='retest'?'mentor-hint-state':undefined} onClick={()=>run({type:'hint'})}>Спросить у мастера</button></>;
}
