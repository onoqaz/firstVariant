import {chargeFixture,chargeWave,CHARGE_LABELS,type ChargeRecord,type ChargeMode} from './chargeModel';
import {isChargeCase,type GameState,type Action} from './model';
export const chargeRecordText=(r:ChargeRecord)=>(r.kind==='battery'?'АКБ DC':r.kind==='generator'?'Выход DC':'Переменная составляющая')+' · '+r.value.toFixed(2)+' В · '+CHARGE_LABELS[r.mode];
export default function ChargeOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isChargeCase(s.variant))return null;const mode=s.chargeMode||'off',f=s.isolated?{battery:0,generator:0,ripple:0}:chargeFixture(s.variant,s.repaired,mode);
 const path=Array.from({length:151},(_,i)=>(i?'L':'M')+(10+i*2).toFixed(1)+' '+(72-(s.isolated?0:chargeWave(s.variant as 'chargeControl'|'chargeRipple',s.repaired,mode,i/150))*55).toFixed(2)).join(' ');
 return <><div className="card controls"><span className="kicker">М05 · М06 · М29</span><h3>Учебная система зарядки</h3><p>Сравни DC на источнике и АКБ, а также условную переменную составляющую. Числа и форма графика относятся только к вымышленному стенду.</p>
 <div className="lab-options">{(Object.keys(CHARGE_LABELS) as ChargeMode[]).map(k=><button key={k} className={k===mode?'active-control':''} onClick={()=>run({type:'chargeMode',mode:k})}>{CHARGE_LABELS[k]}</button>)}</div>
 <button className="secondary" onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить учебное питание':'Отключить учебное питание'}</button>
 {s.phase!=='repair'&&<><div className="bench-display"><div><small>АКБ DC</small><strong>{f.battery.toFixed(2)} В</strong></div><div><small>Выход DC</small><strong>{f.generator.toFixed(2)} В</strong></div><div><small>Переменная составляющая</small><strong>{f.ripple.toFixed(2)} В</strong></div></div>
 <svg className="scope-plot" viewBox="0 0 320 140" aria-label="Учебная форма пульсаций"><line x1="10" x2="310" y1="72" y2="72"/><path d={path} stroke="#a5deaa" fill="none" strokeWidth="2"/><text x="10" y="15">Условная AC составляющая</text></svg>
 <div className="lab-options"><button onClick={()=>run({type:'chargeRecord',kind:'battery'})}>Записать DC на АКБ</button><button onClick={()=>run({type:'chargeRecord',kind:'generator'})}>Записать DC на выходе</button><button onClick={()=>run({type:'chargeRecord',kind:'ripple'})}>Записать переменную составляющую</button></div></>}
 <div className="journal"><h3>Записи</h3><ol>{(s.charge||[]).map((r,i)=><li key={i}><span>{chargeRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></div></div>
 {s.phase==='diagnose'&&<div className="card decision"><h3>Вывод</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'chargeControl'})}>Низкое DC при нормальных учебных пульсациях</button><button onClick={()=>run({type:'diagnose',fault:'chargeRipple'})}>Избыточная переменная составляющая</button></div></div>}
 {s.phase==='repair'&&<button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='chargeControl'?'Восстановить условное регулирование':'Восстановить условный выпрямитель'}</button>}
 {s.phase==='retest'&&<button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button>}<button className="hint" onClick={()=>run({type:'hint'})}>Спросить у мастера</button></>;
}
