import {physicalDoorHarnessWorkflow} from './orderWorkflow';
import {MentorGuidance} from './OrderEvidence';
import {DoorMotion,DoorTrace,ConnectorPanel} from './DoorWork';
import {hintLevel,hintProgressText} from './hintLadder';
import {failedRetest} from './orderEvidence';
import MeterPanel from './MeterPanel';
import {bodyFixture,bodyChecks,bodyLatest,bodyMissingText,type BodyRecord} from './bodyModel';
import {hasRetest,isBodyCase,type GameState,type Action} from './model';
export const bodyRecordText=(r:BodyRecord)=>(r.kind==='voltage'?'Питание '+r.value.toFixed(2)+' В':r.kind==='current'?'Ток '+r.value.toFixed(2)+' А':r.kind==='motion'?(r.value?'Движение есть':'Движения нет'):'Контроль направляющей '+r.value+'/100 ('+(r.value===100?'свободный ход':'ограниченный ход')+')')+' · положение '+r.position;
// The ordinary order tab reports progress. All door actions live in the
// world-anchored close-up; both routes read the same persisted observations.
export function BodySummary({state:s}:{state:GameState}){
 if(!isBodyCase(s.variant))return null;
 const free=physicalDoorHarnessWorkflow(s),count=bodyChecks(s.body||[],s.repaired).filter(c=>c.record).length,trace=s.doorWork?.[s.repaired?'after':'before'].length;
 return <div className="card controls" data-testid="body-summary">
 <span className="kicker">М07 · М08 · М10</span><h3>Стеклоподъёмник · дверь</h3>
 <p>Подойди к левой двери автомобиля. Наведи на «Дверь · привод и X2», нажми E или коснись метки: там привод, приборы, разъём и контроль результата.</p>
 <div className="task"><b>{s.phase==='repair'?(free?'Работа у двери':'Согласованная работа у двери'):s.repaired?'Контроль после ремонта':'Наблюдения до ремонта'} · {count}{free?' записано':'/7'}</b><span>Дверь {s.doorPosition||'A'} · {s.isolated?'питание отключено':s.lights?'команда активна':'привод остановлен'}</span>{!free&&trace!==undefined&&<span>Повторяемость A → B → A: {trace}/3</span>}</div>
 </div>;
}
export default function BodyOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isBodyCase(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>Работа принята. Вернись к машине.</span></div>;
 if(s.phase==='intro')return null;
 const free=physicalDoorHarnessWorkflow(s),checks=bodyChecks(s.body||[],s.repaired),n=checks.filter(c=>c.record).length,missing=bodyMissingText(s.body||[],s.repaired);
 const canMeasure=s.lights&&!s.isolated,canGuide=!s.lights&&!!s.isolated;
 const observing=s.phase==='diagnose'||s.phase==='retest',issueReady=s.phase==='retest'&&hasRetest(s);
 const connectorRepair=s.phase==='repair'&&s.variant==='doorHarness'&&!!s.doorWork;
 return <><div className="card controls" data-testid="body-work"><span className="kicker">М07 · М08 · М10</span><h3>Стеклоподъёмник</h3><p>Меняй положение двери и наблюдай привод. Механическую часть проверяй только после остановки и отключения питания.</p>
 {!connectorRepair&&<DoorMotion state={s} run={run}/>}
 {observing&&!free&&<><div className="task body-checklist" data-testid="body-checklist"><b>{s.repaired?'Контроль после ремонта':'Доказательства до ремонта'} · {n}/7</b>
 <div className="control-grid">{(['A','B'] as const).map(position=><div key={position}><strong>Дверь {position}</strong>{checks.filter(c=>c.id.startsWith(position+'-')).map(c=><div key={c.id} className="tiny" data-testid={'body-cell-'+c.id} data-recorded={c.record?'true':'false'}>{c.record?'✓':'○'} {c.record?bodyRecordText(c.record).split(' · положение ')[0]:c.label.split(' · ')[0]}</div>)}</div>)}</div>
 <span data-testid="body-cell-guide" data-recorded={checks[6].record?'true':'false'}>{checks[6].record?'✓ '+bodyRecordText(checks[6].record).split(' · положение ')[0]:'○ Независимый контроль направляющей'}</span>
 <span className="tiny">{missing||'Семь основных наблюдений записаны. '+(s.doorWork?'Проверь повторяемость ниже.':'Повторять эти замеры не нужно.')}</span></div>
 <DoorTrace state={s}/>
 <span className="tiny" id="mentor-hint-state" data-testid="mentor-hint-state" data-hint-level={hintLevel(s.mentorHint,s.phase)} aria-live="polite">{hintProgressText(s.mentorHint,s.phase)}</span></>}
 <div className="control-grid" style={{marginTop:8}}><button aria-pressed={s.lights} disabled={!!s.isolated||s.phase==='repair'&&!s.lights} onClick={()=>run({type:'bodyCommand'})}>{s.lights?'Остановить привод':'Подать команду приводу'}</button><button aria-pressed={!!s.isolated} disabled={s.lights} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>
 <MeterPanel state={s} run={run}/>{observing&&<div className="lab-options"><p className="tiny">{canMeasure?'Команда активна: электрические наблюдения доступны.':canGuide?'Питание отключено: доступен независимый контроль направляющей.':'Подай команду для электрических наблюдений или отключи питание для контроля направляющей.'}</p><button disabled={!canMeasure} onClick={()=>run({type:'bodyRecord',kind:'motion'})}>Записать движение</button><button disabled={!canGuide} onClick={()=>run({type:'bodyRecord',kind:'guide'})}>Независимый контроль направляющей</button></div>}
 <details className="journal"><summary>Записи · {bodyLatest(s.body||[]).length} уникальных наблюдений</summary><ol>{bodyLatest(s.body||[]).map((r,i)=><li key={i}><span>{bodyRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></details></div>
 {free&&observing&&<p className="tiny" data-testid="body-live-status" aria-live="polite">{s.isolated?'Питание отключено.':!s.lights?'Привод остановлен.':bodyFixture(s.variant,s.repaired,s.doorPosition||'A',true).motion?'Стекло движется.':'Стекло не движется.'} Записи по желанию.</p>}
 {free&&<ConnectorPanel state={s} run={run}/>}
 {!free&&s.phase==='diagnose'&&<div className="card decision"><h3>Вывод</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'doorHarness'})}>Потеря питания в жгуте двери</button><button onClick={()=>run({type:'diagnose',fault:'windowJam'})}>Подтверждённое механическое препятствие</button></div></div>}
 {!free&&s.phase==='repair'&&<><ConnectorPanel state={s} run={run}/><div className="card decision"><button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='doorHarness'?(s.doorWork?.connector.stage==='complete'?'Подтвердить ремонт X2':'Восстановить соединение жгута'):'Устранить механическое препятствие'}</button></div></>}
 {s.phase==='retest'&&<div className="card decision"><p className="tiny" id="body-issue-readiness" data-testid="body-issue-readiness" aria-live="polite">{issueReady?'✓ Контроль завершён. Можно выдать автомобиль.':free?'Проверь движение стекла при открытой двери B с подключённым питанием.':failedRetest(s)}</p><button className="primary" disabled={!free&&!issueReady} aria-describedby="body-issue-readiness" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button>{free&&<button className="secondary" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button>}</div>}
 <MentorGuidance/></>;
}
