import {MentorGuidance} from './OrderEvidence';
import {DoorMotion,ConnectorPanel,GuidePanel} from './DoorWork';
import MeterPanel from './MeterPanel';
import {physicalBodyWorkflow} from './orderWorkflow';
import {bodyCommand} from './vehicleCommands';
import {bodyFixture,bodyLatest,type BodyRecord} from './bodyModel';
import {hasRetest,isBodyCase,type GameState,type Action} from './model';
export const bodyRecordText=(r:BodyRecord)=>(r.kind==='voltage'?'Питание '+r.value.toFixed(2)+' В':r.kind==='current'?'Ток '+r.value.toFixed(2)+' А':r.kind==='motion'?(r.value?'Движение есть':'Движения нет'):'Контроль направляющей '+r.value+'/100 ('+(r.value===100?'свободный ход':'ограниченный ход')+')')+' · положение '+r.position;
export function BodySummary({state:s}:{state:GameState}){
 if(!isBodyCase(s.variant))return null;
 const count=bodyLatest(s.body||[]).length;
 return <div className="card controls" data-testid="body-summary">
 <span className="kicker">М07 · М08 · М10</span><h3>Стеклоподъёмник · дверь</h3>
 <p>Подойди к левой двери автомобиля. Наведи на «Дверь · привод и X2», нажми E или коснись метки: там механизм двери. Измерения на клеммах и проводах у двери; положение и команда — в HUD.</p>
 <div className="task"><b>Записей: {count}</b><span>Дверь {s.doorPosition||'A'} · {s.isolated?'питание отключено':s.lights?'команда активна':'привод остановлен'}</span></div>
 </div>;
}
export default function BodyOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isBodyCase(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>Работа принята. Вернись к машине.</span></div>;
 if(s.phase==='intro')return null;
 const command=bodyCommand(s),canMeasure=s.lights&&!s.isolated,canGuide=!s.lights&&!!s.isolated;
 const free=physicalBodyWorkflow(s),observing=s.phase==='diagnose'||s.phase==='retest',issueReady=s.phase==='retest'&&hasRetest(s),connectorTest=s.isolated&&s.doorWork&&['unplugged','retained'].includes(s.doorWork.connector.stage);
 return <><div className="card controls" data-testid="body-work"><span className="kicker">М07 · М08 · М10</span><h3>Стеклоподъёмник</h3><p>Меняй положение двери и наблюдай привод. Механическую часть проверяй только после остановки и отключения питания.</p>
 {(!free||connectorTest)&&<DoorMotion state={s} run={run}/>}
 {free?<><p data-testid="body-service-state">{s.isolated?'Питание отключено · сервисный режим':'Питание подключено'}</p><button data-testid="body-service-mode" aria-pressed={!!s.isolated} onClick={()=>run({type:'servicePower'})}>{s.isolated?'Подключить питание цепи':'Сервисный режим · остановить привод и снять щупы'}</button><p className="tiny">Измерения на клеммах двери и проводах в мире. Положение и команда — в HUD.</p></>:<div className="control-grid" style={{marginTop:8}}><button data-testid="body-command-local" aria-pressed={command.pressed} disabled={command.disabled} onClick={()=>run(command.action)}>{command.label}</button><button aria-pressed={!!s.isolated} disabled={s.lights} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>}
 {!free&&<MeterPanel state={s} run={run}/>} {observing&&!free&&<div className="lab-options"><p className="tiny">{canMeasure?'Команда активна: электрические наблюдения доступны.':canGuide?'Питание отключено: доступен независимый контроль направляющей.':'Подай команду для электрических наблюдений или отключи питание для контроля направляющей.'}</p><button disabled={!canMeasure} onClick={()=>run({type:'bodyRecord',kind:'motion'})}>Записать движение</button><button disabled={!canGuide} onClick={()=>run({type:'bodyRecord',kind:'guide'})}>Независимый контроль направляющей</button></div>}
 {!free&&<details className="journal"><summary>Записи · {bodyLatest(s.body||[]).length} уникальных наблюдений</summary><ol>{bodyLatest(s.body||[]).map((r,i)=><li key={i}><span>{bodyRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></details>}</div>
 {observing&&<p className="tiny" data-testid="body-live-status" aria-live="polite">{s.isolated?'Питание отключено.':!s.lights?'Привод остановлен.':bodyFixture(s.variant,s.repaired,s.doorPosition||'A',true).motion?'Стекло движется.':'Стекло не движется.'} Записи по желанию.</p>}
 {s.variant==='doorHarness'?<ConnectorPanel state={s} run={run}/>:<GuidePanel state={s} run={run}/>}
 {!free&&s.phase==='retest'&&<div className="card decision"><p className="tiny" id="body-issue-readiness" data-testid="body-issue-readiness" aria-live="polite">{issueReady?'✓ Контроль завершён. Можно выдать автомобиль.':s.variant==='doorHarness'?'Проверь движение стекла при открытой двери B с подключённым питанием.':'Включи привод и убедись, что стекло движется.'}</p><button className="primary" aria-describedby="body-issue-readiness" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button><button className="secondary" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button></div>}
 {!free&&<MentorGuidance/>}</>;
}
