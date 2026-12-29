import {careerMessage} from './careerCopy';
import TuningPlot from './TuningPlot';
import {careerInitial,careerTarget,type CareerAction,type CareerState} from './tuningCareer';
import {TUNE_MODES,type TuneRegime} from './advancedModel';
import type {GameState} from './model';
export default function TuningCareer({state,onAction}:{state:GameState;onAction:(a:CareerAction)=>void}){
 const s=state.tuningCareer||careerInitial();
 const unlocked=state.xp>=900&&state.advancedBadges?.includes('tuning')&&!state.practice;
 return <div className="card tuning-career">
 <span className="kicker">АРКАДИЙ · МАСТЕРСКАЯ КАЛИБРОВКИ</span><h2>Специализация чип-тюнера</h2>
 <p>Отдельная сюжетная ветка с вымышленной картой ЭБУ. Реальных прошивок, устройств и отключения защит нет.</p>
 {!unlocked?<div className="task"><b>Пока ученик</b><span>Нужно 900 XP и выполненное упражнение «Чип-тюнинг» в лаборатории. Тренировки доступны без допуска.</span></div>:<>
 <div className="task"><b>Заказ К-{s.job==='response'?'01':'02'} · {s.job==='response'?'Плавный отклик':'Потеря тяги'}</b><span>{s.job==='response'?'Руслан: «Хочу умеренно улучшить отклик в среднем режиме, не потеряв резерв». Цель: 98–102 / 104–108 / 98–102 относительных единиц.':'Борис: «Машина стала хуже тянуть. Может, перепрошить?» Необходимо проверить причину, а не скрыть её калибровкой.'}</span></div>
 {s.stage==='brief'&&<button className="primary" onClick={()=>onAction({type:'accept'})}>Согласовать цель заказа</button>}
 {s.stage==='inspection'&&<div className="lab-options"><button onClick={()=>onAction({type:'inspect'})}>Проверить исходное состояние</button>{s.inspected&&s.job==='fault'&&<button className="primary" onClick={()=>onAction({type:'refer'})}>Отказать в тюнинге, направить на диагностику</button>}</div>}
 {s.stage==='baseline'&&<><h3>Штатный эталон</h3><div className="lab-options">{TUNE_MODES.map((label,i)=><button key={label} onClick={()=>onAction({type:'reference',mode:i as TuneRegime})}>{s.reference[i as TuneRegime]?'✓ ':''}Эталон: {label}</button>)}</div></>}
 {s.stage==='candidate'&&<>
  <h3>Карта-кандидат</h3><div className="tune-sliders">{TUNE_MODES.map((label,i)=><label key={label}>{label}<b>{s.map[i]}</b><input type="range" min="85" max="115" value={s.map[i]} aria-label={'Кандидат: '+label} onChange={e=>onAction({type:'edit',mode:i as TuneRegime,value:Number(e.target.value)})}/></label>)}</div>
  <TuningPlot map={s.map} baseline={s.reference} results={s.candidate} goal onEdit={(mode,value)=>onAction({type:'edit',mode,value})} onRestore={()=>onAction({type:'restore'})} restoreLabel="Восстановить штатную карту"/>
  <p className="tiny">Соответствие цели: {careerTarget(s.map)?'да':'нет'}. Безопасность проверяется отдельно.</p>
  {TUNE_MODES.map((label,i)=>{const r=s.candidate[i as TuneRegime],ref=s.reference[i as TuneRegime];return <div className="tune-line" key={label}><button onClick={()=>onAction({type:'test',mode:i as TuneRegime})}>Испытать кандидат: {label}</button>{r&&<small>{r.safe?'✓ Допустимо':'⚠ Риск'} · отклик {ref?.response} → {r.response} · резерв {ref?.thermalReserve} → {r.thermalReserve} · устойчивость {r.stability} · экономичность {r.economy}</small>}</div>})}
  <button className="primary" onClick={()=>onAction({type:'submit'})}>Сдать согласованный заказ</button>
 </>}
 {s.stage==='done'&&<div className="success"><b>✓ Заказ закрыт</b><span>{s.job==='response'?'Согласована и проверена карта-кандидат.':'Первичный дефект не замаскирован калибровкой.'}</span>{s.job==='response'?<button className="primary" onClick={()=>onAction({type:'next'})}>Следующий заказ калибровки</button>:<span data-testid="tuning-career-complete">Два специальных заказа завершены.</span>}</div>}
 <div className="message" data-testid="career-message">{careerMessage(s.message)}</div>
 <h3>Отчёты · {s.reports.length}/2</h3>{s.reports.map(report=><div className="task" key={report.job}><b>К-{report.job==='response'?'01':'02'} · {report.result==='accepted'?'согласовано':'на диагностику'}</b><span>{report.result==='accepted'?'Эталон 100 / 100 / 100 → '+report.map.join(' / ')+'; испытания сохранены.':'Карта осталась штатной, первичный дефект не маскируется.'}</span></div>)}
 </>}
 </div>;
}
