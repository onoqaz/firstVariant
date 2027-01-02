import {CHARGE_PARTS,CHARGE_STATUS_TEXT,chargeStatus,chargeWorkInitial,type ChargePart,type ChargeWorkAction,type ChargeWork} from './chargeWork';
import {CHARGE_SERVICE} from './data/vehicleProfiles';
import {CHARGE_LABELS,type ChargeRecord} from './chargeModel';
import {isChargeCase,type GameState,type Action} from './model';
export const chargeRecordText=(r:ChargeRecord)=>(r.kind==='battery'?'АКБ DC':r.kind==='generator'?'Выход DC':'Переменная составляющая')+' · '+r.value.toFixed(2)+' В · '+CHARGE_LABELS[r.mode];
export function ChargeSummary({state:s}:{state:GameState}){
 if(!isChargeCase(s.variant))return null;
 return <div className="card controls" data-testid="charge-summary"><span className="kicker">М05 · М06 · М29</span><h3>Система зарядки</h3><p>Подойди к генератору под капотом. Наведи на «{CHARGE_SERVICE.label}», нажми E или коснись метки: там ремонт. Щупы ставь на клеммы в мире, режим двигателя и прибор — в HUD.</p><div className="task"><b>{s.phase==='repair'?'Работа с генератором':s.phase==='retest'?'Контроль результата':'Осмотр и измерения'}</b><span>{CHARGE_LABELS[s.chargeMode||'off']} · {s.isolated?'питание отключено':'цепь подключена'}</span><span>Записи по желанию. {CHARGE_STATUS_TEXT[chargeStatus(s)]}</span></div></div>;
}
export default function ChargeOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isChargeCase(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>Работа принята. Вернись к машине.</span></div>;
 if(s.phase==='intro')return null;
 return <><div className="card controls" data-testid="charge-work">
 <h3>Генератор · сервисный узел</h3>
 <p role="status" data-testid="charge-service-state">{s.isolated?'Питание отключено · сервисный режим':'Питание подключено'}</p>
 <button data-testid="charge-service-mode" aria-pressed={!!s.isolated} disabled={!!s.chargeWork?.open} onClick={()=>run({type:'servicePower'})}>{s.isolated?'Подключить питание цепи':'Сервисный режим · остановить двигатель и снять щупы'}</button>
 <p className="tiny">DC и AC измеряй на клеммах АКБ и генератора в мире. Режим двигателя — в HUD.</p>
 </div><ChargeRepair state={s} run={run}/></>;
}

function ChargeRepair({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isChargeCase(s.variant))return null;
 return <IntegratedChargeRepair work={s.chargeWork??chargeWorkInitial(s.variant,s.repaired)} send={action=>run({type:'chargeWork',action})}/>;
}
// Shared vehicle component; housing arrangement is illustrative, not a factory exploded drawing.
export function IntegratedChargeRepair({work:w,send}:{work:ChargeWork;send:(action:ChargeWorkAction)=>void}){
 return <div className="card" data-testid="charge-repair">
 <h3>Генератор · задняя часть</h3>
 {!w.open?<button data-testid="charge-open" onClick={()=>send({type:'open'})}>Открыть сервисный узел</button>:<>
 <svg viewBox="0 0 320 145" className="harness-route" role="group" aria-label="Задняя часть генератора: регулятор и выпрямитель в одном корпусе"><rect x="7" y="7" width="306" height="130" rx="18" fill="#26393d" stroke="#889a90"/><ellipse cx="160" cy="66" rx="111" ry="56" fill="#52666a" stroke="#a9b5aa" strokeWidth="3"/>{[0,1,2,3,4].map(i=><path key={i} d={'M'+(72+i*44)+' 27v12'} stroke="#283e43" strokeWidth="5"/>)}<circle cx="160" cy="66" r="24" fill="#34484b" stroke="#91a6a1"/><circle cx="160" cy="66" r="10" fill="#1b2c30" stroke="#8c9e96"/>
 {(Object.entries(CHARGE_PARTS) as [ChargePart,(typeof CHARGE_PARTS)[ChargePart]][]).map(([part,row],i)=>{const x=i?174:66,removed=w.removed===part;return <g key={part} role="button" tabIndex={0} aria-label={'Снять '+row.label.toLowerCase()} data-testid={'charge-part-'+part} onClick={()=>send({type:'remove',part})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();send({type:'remove',part});}}}><rect x={x} y="37" width="80" height="58" rx="7" fill={removed?'#152628':row.color} stroke={removed?'#d7b66d':'#aab7aa'} strokeDasharray={removed?'5 3':undefined}/><text x={x+40} y="114" textAnchor="middle" fontSize="12" fill="#dce8df">{row.short}</text>{removed?<text x={x+40} y="73" textAnchor="middle" fontSize="11" fill="#e3ce9d">Снята</text>:<><path d={`M${x+14} 60h52m-52 16h52`} stroke="#d5c4a2" strokeWidth="3"/><circle cx={x+10} cy="48" r="3" fill="#aebcb4"/><circle cx={x+70} cy="91" r="3" fill="#aebcb4"/></>}</g>;})}
 </svg>
 {w.removed&&<div className="task"><b>Снятая деталь: {CHARGE_PARTS[w.removed].label}</b><button data-testid="charge-inspect" onClick={()=>send({type:'inspect'})}>Осмотреть</button><div className="control-grid"><button data-testid="charge-replace" onClick={()=>send({type:'replace'})}>Установить исправную деталь</button><button data-testid="charge-reinstall" onClick={()=>send({type:'reinstall'})}>Вернуть прежнюю</button></div></div>}
 <button data-testid="charge-close" onClick={()=>send({type:'close'})}>Собрать генератор</button></>}
 <p className="tiny">Сокращённая работа на изолированном виртуальном узле; не заводская инструкция по разборке.</p>
 </div>;
}
