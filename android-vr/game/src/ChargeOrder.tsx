import {CHARGE_PARTS,CHARGE_STATUS_TEXT,chargeStatus,chargeWorkInitial,type ChargePart,type ChargeWorkAction} from './chargeWork';
import {MentorGuidance} from './OrderEvidence';
import ChargeSchematic from './ChargeSchematic';
import {CHARGE_SERVICE} from './data/vehicleProfiles';
import MeterPanel from './MeterPanel';
import {meterReading,hasRetest} from './model';
import {chargeWave,chargeLatest,CHARGE_LABELS,type ChargeRecord,type ChargeMode} from './chargeModel';
import {isChargeCase,type GameState,type Action} from './model';
export const chargeRecordText=(r:ChargeRecord)=>(r.kind==='battery'?'АКБ DC':r.kind==='generator'?'Выход DC':'Переменная составляющая')+' · '+r.value.toFixed(2)+' В · '+CHARGE_LABELS[r.mode];
export function ChargeSummary({state:s}:{state:GameState}){
 if(!isChargeCase(s.variant))return null;
 return <div className="card controls" data-testid="charge-summary"><span className="kicker">М05 · М06 · М29</span><h3>Система зарядки</h3><p>Подойди к генератору под капотом. Наведи на «{CHARGE_SERVICE.label}», нажми E или коснись метки: там управление режимом двигателя, приборы и ремонт.</p><div className="task"><b>{s.phase==='repair'?'Работа с генератором':s.phase==='retest'?'Контроль результата':'Осмотр и измерения'}</b><span>{CHARGE_LABELS[s.chargeMode||'off']} · {s.isolated?'питание отключено':'цепь подключена'}</span><span>Записи по желанию. {CHARGE_STATUS_TEXT[chargeStatus(s)]}</span></div></div>;
}
export default function ChargeOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isChargeCase(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>Работа принята. Вернись к машине.</span></div>;
 if(s.phase==='intro')return null;
 const issueReady=s.phase==='retest'&&hasRetest(s);
 const mode=s.chargeMode||'off',actual=meterReading(s),scopeConnected=s.mode==='AC'&&actual!==null;
 const path=Array.from({length:151},(_,i)=>(i?'L':'M')+(10+i*2).toFixed(1)+' '+(72-(!scopeConnected||!actual?.value?0:chargeWave(s.variant as 'chargeControl'|'chargeRipple',s.repaired,mode,i/150))*55).toFixed(2)).join(' ');
 return <><div className="card controls" data-testid="charge-work"><span className="kicker">М05 · М06 · М29</span><h3>Система зарядки · под капотом</h3><p>Режим двигателя меняет условия проверки. Подключай щупы к выбранным клеммам на схеме или непосредственно у машины.</p>
 <div className="task" data-testid="charge-functional-output" data-state={chargeStatus(s)}><b>{CHARGE_STATUS_TEXT[chargeStatus(s)]}</b><span>Результат текущего режима; измерения и записи по желанию.</span></div>

 <div className="lab-options">{(Object.keys(CHARGE_LABELS) as ChargeMode[]).map(k=><button key={k} aria-pressed={k===mode} disabled={!!s.isolated||(s.phase==='repair'&&k!=='off')} className={k===mode?'active-control':''} onClick={()=>run({type:'chargeMode',mode:k})}>{CHARGE_LABELS[k]}</button>)}</div>
 <button className="secondary" disabled={s.lights} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
 {s.phase!=='repair'&&<MeterPanel state={s} run={run} pointView={<ChargeSchematic state={s} run={run}/>}/>}
 {s.phase!=='repair'&&<><p className="tiny">Условная форма переменной составляющей появляется после подключения щупов в режиме V~. Это визуализация данной модели, не осциллограмма реального автомобиля.</p><svg className="scope-plot" viewBox="0 0 320 140" aria-label="Форма пульсаций"><line x1="10" x2="310" y1="72" y2="72"/>{scopeConnected&&<path d={path} stroke="#a5deaa" fill="none" strokeWidth="2"/>}<text x="10" y="15">{scopeConnected?'Переменная составляющая':'Подключи щупы в V~'}</text></svg></>}
 <details className="journal"><summary>Записи · {chargeLatest(s.charge||[]).length} уникальных</summary><ol>{chargeLatest(s.charge||[]).map((r,i)=><li key={i}><span>{chargeRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></details></div>
 <ChargeRepair state={s} run={run}/>
 {s.phase==='retest'&&<div className="card decision"><p className="tiny" id="charge-issue-readiness" data-testid="charge-issue-readiness" aria-live="polite">{issueReady?'✓ Контроль завершён. Можно выдать автомобиль.':'Проверь зарядку в режиме нагрузки.'}</p><button className="primary" aria-describedby="charge-issue-readiness" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></div>}<button data-testid="charge-retry" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button><MentorGuidance state={s}/></>;
}

function ChargeRepair({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isChargeCase(s.variant))return null;
 const w=s.chargeWork??chargeWorkInitial(s.variant,s.repaired),send=(action:ChargeWorkAction)=>run({type:'chargeWork',action});
 return <div className="card" data-testid="charge-repair">
 <h3>Генератор · задняя часть</h3>
 {!w.open?<button data-testid="charge-open" onClick={()=>send({type:'open'})}>Открыть сервисный узел</button>:<>
 <svg viewBox="0 0 320 145" className="harness-route" aria-label="Сокращённая модель сервисного узла генератора"><rect x="7" y="7" width="306" height="130" rx="18" fill="#26393d" stroke="#889a90"/><circle cx="160" cy="72" r="31" fill="#455e60" stroke="#91a6a1"/><circle cx="160" cy="72" r="12" fill="#1b2c30" stroke="#8c9e96"/>
 {(Object.entries(CHARGE_PARTS) as [ChargePart,(typeof CHARGE_PARTS)[ChargePart]][]).map(([part,row],i)=>{const x=i?220:20,removed=w.removed===part;return <g key={part} role="button" tabIndex={0} aria-label={'Снять '+row.label.toLowerCase()} data-testid={'charge-part-'+part} onClick={()=>send({type:'remove',part})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();send({type:'remove',part});}}}><rect x={x} y="39" width="80" height="62" rx="7" fill={removed?'#152628':row.color} stroke={removed?'#d7b66d':'#aab7aa'} strokeDasharray={removed?'5 3':undefined}/><text x={x+40} y="117" textAnchor="middle" fontSize="12" fill="#dce8df">{row.short}</text>{removed?<text x={x+40} y="73" textAnchor="middle" fontSize="11" fill="#e3ce9d">Снята</text>:<><path d={`M${x+14} 60h52m-52 16h52`} stroke="#d5c4a2" strokeWidth="3"/><circle cx={x+10} cy="48" r="3" fill="#aebcb4"/><circle cx={x+70} cy="91" r="3" fill="#aebcb4"/></>}</g>;})}
 </svg>
 {w.removed&&<div className="task"><b>Снятая деталь: {CHARGE_PARTS[w.removed].label}</b><button data-testid="charge-inspect" onClick={()=>send({type:'inspect'})}>Осмотреть</button><div className="control-grid"><button data-testid="charge-replace" onClick={()=>send({type:'replace'})}>Установить исправную деталь</button><button data-testid="charge-reinstall" onClick={()=>send({type:'reinstall'})}>Вернуть прежнюю</button></div></div>}
 <button data-testid="charge-close" onClick={()=>send({type:'close'})}>Собрать генератор</button></>}
 <p className="tiny">Сокращённая работа на изолированном виртуальном узле; не заводская инструкция по разборке.</p>
 </div>;
}
