import {failedRetest} from './orderEvidence';
import {hintLevel,hintProgressText} from './hintLadder';
import ChargeSchematic from './ChargeSchematic';
import {CHARGE_SERVICE} from './data/vehicleProfiles';
import MeterPanel from './MeterPanel';
import {meterReading,hasRetest} from './model';
import {chargeWave,chargeChecks,chargeLatest,chargeMissingText,CHARGE_LABELS,type ChargeRecord,type ChargeMode} from './chargeModel';
import {isChargeCase,type GameState,type Action} from './model';
export const chargeRecordText=(r:ChargeRecord)=>(r.kind==='battery'?'АКБ DC':r.kind==='generator'?'Выход DC':'Переменная составляющая')+' · '+r.value.toFixed(2)+' В · '+CHARGE_LABELS[r.mode];
export function ChargeSummary({state:s}:{state:GameState}){
 if(!isChargeCase(s.variant))return null;
 const count=chargeChecks(s.charge||[],s.repaired).filter(c=>c.record).length;
 return <div className="card controls" data-testid="charge-summary"><span className="kicker">М05 · М06 · М29</span><h3>Система зарядки</h3><p>Подойди к генератору под капотом. Наведи на «{CHARGE_SERVICE.label}», нажми E или коснись метки: там управление режимом двигателя, приборы и ремонт.</p><div className="task"><b>{s.phase==='repair'?'Согласованный ремонт':s.repaired?'Контроль после ремонта':'Наблюдения до ремонта'} · {count}/5</b><span>{CHARGE_LABELS[s.chargeMode||'off']} · {s.isolated?'питание отключено':'цепь подключена'}</span></div></div>;
}
export default function ChargeOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isChargeCase(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>Работа принята. Вернись к машине.</span></div>;
 if(s.phase==='intro')return null;
 const observing=s.phase==='diagnose'||s.phase==='retest',issueReady=s.phase==='retest'&&hasRetest(s);
 const checks=chargeChecks(s.charge||[],s.repaired),count=checks.filter(c=>c.record).length,missing=chargeMissingText(s.charge||[],s.repaired);const mode=s.chargeMode||'off',actual=meterReading(s),scopeConnected=s.mode==='AC'&&actual!==null;
 const path=Array.from({length:151},(_,i)=>(i?'L':'M')+(10+i*2).toFixed(1)+' '+(72-(!scopeConnected||!actual?.value?0:chargeWave(s.variant as 'chargeControl'|'chargeRipple',s.repaired,mode,i/150))*55).toFixed(2)).join(' ');
 return <><div className="card controls" data-testid="charge-work"><span className="kicker">М05 · М06 · М29</span><h3>Система зарядки · под капотом</h3><p>Режим двигателя меняет условия проверки. Подключай щупы к выбранным клеммам на схеме или непосредственно у машины.</p>
 {observing&&<><div className="task" data-testid="charge-checklist"><b>{s.repaired?'Контроль после ремонта':'Доказательства до ремонта'} · {count}/5</b>{checks.map(c=><div className="tiny" key={c.id} data-testid={'charge-cell-'+c.id} data-recorded={c.record?'true':'false'}>{c.record?'✓ '+chargeRecordText(c.record):'○ '+c.label}</div>)}<span className="tiny">{missing||'Все пять обязательных записей получены. Повторять одинаковые замеры не требуется.'}</span></div><span className="tiny" id="mentor-hint-state" data-testid="mentor-hint-state" data-hint-level={hintLevel(s.mentorHint,s.phase)} aria-live="polite">{hintProgressText(s.mentorHint,s.phase)}</span></>}
 <div className="lab-options">{(Object.keys(CHARGE_LABELS) as ChargeMode[]).map(k=><button key={k} aria-pressed={k===mode} disabled={!!s.isolated||(s.phase==='repair'&&k!=='off')} className={k===mode?'active-control':''} onClick={()=>run({type:'chargeMode',mode:k})}>{CHARGE_LABELS[k]}</button>)}</div>
 <button className="secondary" disabled={s.lights} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
 <MeterPanel state={s} run={run} pointView={<ChargeSchematic state={s} run={run}/>}/>
 {s.phase!=='repair'&&<><p className="tiny">Условная форма переменной составляющей появляется после подключения щупов в режиме V~. Это визуализация данной модели, не осциллограмма реального автомобиля.</p><svg className="scope-plot" viewBox="0 0 320 140" aria-label="Форма пульсаций"><line x1="10" x2="310" y1="72" y2="72"/>{scopeConnected&&<path d={path} stroke="#a5deaa" fill="none" strokeWidth="2"/>}<text x="10" y="15">{scopeConnected?'Переменная составляющая':'Подключи щупы в V~'}</text></svg></>}
 <details className="journal"><summary>Записи · {chargeLatest(s.charge||[]).length} уникальных</summary><ol>{chargeLatest(s.charge||[]).map((r,i)=><li key={i}><span>{chargeRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></details></div>
 {s.phase==='diagnose'&&<div className="card decision"><h3>Вывод</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'chargeControl'})}>Низкое DC при нормальных пульсациях</button><button onClick={()=>run({type:'diagnose',fault:'chargeRipple'})}>Избыточная переменная составляющая</button></div></div>}
 {s.phase==='repair'&&<button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='chargeControl'?'Восстановить работу регулятора':'Восстановить выпрямитель'}</button>}
 {s.phase==='retest'&&<div className="card decision"><p className="tiny" id="charge-issue-readiness" data-testid="charge-issue-readiness" aria-live="polite">{issueReady?'✓ Контроль завершён. Можно выдать автомобиль.':failedRetest(s)}</p><button className="primary" disabled={!issueReady} aria-describedby="charge-issue-readiness" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button></div>}<button className="hint" aria-describedby={s.phase==='diagnose'||s.phase==='retest'?'mentor-hint-state':undefined} onClick={()=>run({type:'hint'})}>Спросить у мастера</button></>;
}
