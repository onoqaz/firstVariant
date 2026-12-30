import type {KeyboardEvent,PointerEvent} from 'react';
import {isNtc,ntcFixture,ntcRecordText,ntcUnit,TEMPS,NTC_KINDS,ntcConnectorProblem,ntcScanProblem,ntcResistanceProblem,type NtcKind,type NtcTemp} from './ntcModel';
import {INSTRUMENT_MODE_LABELS} from './instrument';
import './ntc-work.css';
import {POINTS,type GameState,type Action,type Point} from './model';
import MeterPanel from './MeterPanel';
import {EvidenceDetails} from './OrderEvidence';
import {careerEvidence} from './orderEvidence';

export function NtcDiagram({state:s,run}:{state:GameState;run?:(a:Action)=>void}){
 const nodes:[Point,number,number,string][]=[['ntcSupply',110,35,'5 В'],['ntcInput',110,104,'Вход ECT'],['ntcReturn',110,192,'Возврат ECT'],['ntcGround',110,244,'Масса ЭБУ'],['ntcPin1',242,104,'1'],['ntcPin2',242,192,'2']];
 const pick=(point:Point)=>run?.({type:'probe',point});
 const key=(e:KeyboardEvent<SVGGElement>,point:Point)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(point);}};
 return <svg className="harness-route ntc-schematic" viewBox="0 0 320 270" role={run?'group':'img'} aria-label="Схема датчика температуры ECT: точки измерения">
 <rect x="9" y="9" width="160" height="254" rx="7" fill="#263b41" stroke="#93aaa8"/><text x="18" y="25">ЭБУ · делитель</text>
 <rect x="87" y="54" width="46" height="28" rx="3" fill="#af925d" stroke="#e8d39a"/><text x="110" y="72" fill="#162529" textAnchor="middle">2,49 к</text>
 <path d="M110 35V54M110 82V104H154M110 192H154M110 192V244" fill="none" stroke="#c8c9a9" strokeWidth="3"/>
 <rect x="210" y="72" width="100" height="152" fill="#33484b" stroke="#91a9a7" rx="6"/><text x="260" y="89" textAnchor="middle">NTC</text>
 <path d="M242 104V127L235 132L249 140L235 148L249 156L242 163V192M231 163L254 137" fill="none" stroke="#e6c074" strokeWidth="3"/>
 {!s.ntcUnplugged&&<path d="M154 104H242M154 192H242" fill="none" stroke="#a5c4b6" strokeWidth="3"/>}
 <text x="187" y="143" textAnchor="middle">{s.ntcUnplugged?'×':'X3'}</text><text x="187" y="159" textAnchor="middle">{s.ntcUnplugged?'разъём снят':'разъём'}</text>
 {nodes.map(([point,x,y,label])=><g key={point}><text pointerEvents="none" x={point.startsWith('ntcPin')?x+20:x-15} y={y+4} textAnchor={point.startsWith('ntcPin')?'start':'end'} style={{fontSize:point==='ntcReturn'||point==='ntcGround'?9:10}}>{label}</text>
 {run?<g role="button" tabIndex={0} aria-label={POINTS[point]} data-testid={'ntc-node-'+point} onClick={()=>pick(point)} onKeyDown={e=>key(e,point)}>
 <rect x={x-20} y={y-16} width="40" height="32" rx="5" fill="transparent" pointerEvents="all"/><circle cx={x} cy={y} r="10" fill={s.red===point?'#eb795f':s.black===point?'#8190a0':'#d7b971'} stroke="#162529" strokeWidth="2"/></g>:<circle cx={x} cy={y} r="8" fill="#d7b971" stroke="#162529" strokeWidth="2"/>}</g>)}
 </svg>;
}

const observations:Record<NtcKind,string>={thermometer:'Независимый термометр',scan:'ECT сканера',source:'V⎓ · источник 5 В ↔ опорная масса ЭБУ',signal:'V⎓ · вход ECT ↔ опорная масса ЭБУ',return:'V⎓ · возврат ECT ↔ опорная масса ЭБУ',resistance:'Ω · выводы NTC 1 ↔ 2 (X3 снят)'};
function NtcMatrix({state:s}:{state:GameState}){
 const current=(s.ntc||[]).filter(record=>record.afterRepair===s.repaired),count=current.length;
 return <section className="ntc-observations" data-testid="ntc-checklist">
  <h4>{s.repaired?'После ремонта':'До ремонта'} · {count}/12 наблюдений</h4>
  <table><thead><tr><th scope="col">Наблюдение</th>{TEMPS.map(temp=><th scope="col" key={temp} className={temp===(s.ntcTemp||20)?'ntc-current-temp':''}>{temp} °C</th>)}</tr></thead><tbody>
  {NTC_KINDS.map(kind=><tr key={kind}><th scope="row">{observations[kind]}</th>{TEMPS.map(temp=>{const row=current.find(r=>r.temp===temp&&r.kind===kind);return <td key={temp} data-testid={'ntc-cell-'+temp+'-'+kind} data-recorded={row?'true':'false'} className={row?'recorded':'missing'}>{row?'✓ '+row.value.toFixed(kind==='source'||kind==='signal'||kind==='return'?2:0)+' '+ntcUnit(kind):'— нет'}</td>;})}</tr>)}
  </tbody></table><p className="tiny">Три напряжения сравниваются по отдельности с одной опорной массой. Сопротивление — только с разъединённым X3 и отключённым питанием.</p>
 </section>;
}
function NtcState({state:s}:{state:GameState}){
 return <div className="ntc-state" data-testid="ntc-state" role="status"><strong>{s.ntcTemp||20} °C · {s.repaired?'после':'до'} ремонта</strong>
  <span>Питание: {s.isolated?'отключено':'подключено'} · цепь ECT: {s.lights?'включена':'выключена'}</span>
  <span>X3: {s.ntcUnplugged?'разъединён':'соединён'} · прибор: {s.tool?INSTRUMENT_MODE_LABELS[s.mode]:'на верстаке'} · щупы {s.red||s.black?'подключены':'сняты'}</span>
 </div>;
}
export function NtcWork({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isNtc(s.variant))return null;
 const temp=s.ntcTemp||20,f=ntcFixture(s.variant,s.repaired,temp),scanIssue=ntcScanProblem(s),connectorIssue=ntcConnectorProblem(s),working=s.phase==='diagnose'||s.phase==='retest';
 const setTemp=(t:NtcTemp)=>{if(working&&t!==temp)run({type:'ntcTemp',temp:t});};
 const move=(e:PointerEvent<SVGSVGElement>)=>{const rect=e.currentTarget.getBoundingClientRect();setTemp((e.clientX-rect.left)/rect.width<.5?20:80);};
 return <div className="card controls ntc-work" data-testid="ntc-work">
  <h3>ECT · контрольный адаптер под капотом</h3><NtcState state={s}/>
  <NtcMatrix state={s}/>
  <div className="control-grid">{TEMPS.map(t=><button key={t} data-testid={'ntc-temp-'+t} aria-pressed={t===temp} className={t===temp?'active-control':''} disabled={!working} onClick={()=>setTemp(t)}>{t} °C · {t===20?'холодная':'прогретая'}</button>)}</div>
  <svg className="scope-plot ntc-thermal" data-testid="ntc-thermal" viewBox="0 0 320 78" role="group" aria-label="Выбор стабилизированной температуры" style={{touchAction:'none'}} onPointerDown={e=>{if(working)e.currentTarget.setPointerCapture(e.pointerId);}} onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){move(e);e.currentTarget.releasePointerCapture(e.pointerId);}}}>
   <rect x="15" y="8" width="290" height="63" rx="8" fill="#273c44" stroke="#829a9c"/><rect x="30" y="38" width="260" height="12" rx="6" fill="#3d6f94"/><rect x="160" y="38" width="130" height="12" rx="6" fill="#b87549"/><circle cx={temp===20?50:270} cy="44" r="14" fill="#e1bd77" stroke="#15242a" strokeWidth="3"/><text x="50" y="23" textAnchor="middle">20 °C</text><text x="270" y="23" textAnchor="middle">80 °C</text><text x="160" y="65" textAnchor="middle">Выбранная точка {temp} °C</text>
  </svg>
  <label className="door-slider">Температурная точка<input aria-label="Температурная точка" type="range" min="0" max="1" step="1" disabled={!working} value={temp===20?0:1} onChange={e=>setTemp(e.target.value==='0'?20:80)}/></label>
  <div className="control-grid"><button data-testid="ntc-thermometer" disabled={!working} onClick={()=>run({type:'ntcRecord',kind:'thermometer'})}>Записать термометр</button><button data-testid="ntc-scan" disabled={!working} aria-describedby="ntc-scan-condition" onClick={()=>run({type:'ntcRecord',kind:'scan'})}>Записать ECT сканера</button></div>
  <p id="ntc-scan-condition" data-testid="ntc-live" className="tiny">{scanIssue||'ECT сканера: '+f.scan+' °C'}</p>
  <div className="control-grid"><button onClick={()=>run({type:'toggleLights'})}>{s.lights?'Выключить цепь ECT':'Включить цепь ECT'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>
  <button data-testid="ntc-unplug" disabled={!working} aria-describedby="ntc-connector-condition" onClick={()=>run({type:'ntcUnplug'})}>{s.ntcUnplugged?'Соединить разъём ECT':'Разъединить разъём ECT'}</button>
  <p id="ntc-connector-condition" data-testid="ntc-connector-condition" className="tiny">{connectorIssue||'X3 доступен для изменения: цепь обесточена, щупы сняты.'}</p>
  {s.mode==='ohm'&&<p data-testid="ntc-ohm-condition" className="tiny">{ntcResistanceProblem(s)||'Ω: два вывода NTC выбраны в допустимом состоянии.'}</p>}
  <NtcDiagram state={s} run={run}/><MeterPanel state={s} run={run}/>
 </div>;
}
export default function NtcOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isNtc(s.variant))return null;
 return <><div className="card controls" data-testid="ntc-order"><span className="kicker">М21 · М27</span><h3>Температура двигателя · ECT</h3>
 <p>Паспорт этой модели: NTC 2490 Ω при 20 °C, 330 Ω при 80 °C; источник 5 В, подтяжка 2490 Ω. Это не универсальные нормы.</p>
 <p className="tiny">Работа с измерениями находится под капотом: наведи на «Контрольный адаптер ECT» и нажми E или коснись объекта. X3 и щупы доступны непосредственно в мире; крупный план позволяет выбирать те же точки.</p>
 <NtcState state={s}/><NtcMatrix state={s}/>
 {(s.phase==='diagnose'||s.phase==='retest')&&<EvidenceDetails state={s}>{careerEvidence(s,s.phase==='retest').rows.filter(r=>!r.recorded).map(r=><div className="evidence-row tiny" key={r.id} data-testid={'evidence-'+r.id} data-recorded="false"><strong>{r.label}</strong><small>{r.conditions}{r.missingPoints?.length?' · ещё '+r.missingPoints.join(', '):''}</small></div>)}</EvidenceDetails>}
 <div className="journal"><h3>Записи</h3><ol>{(s.ntc||[]).map((row,i)=><li key={i}><span>{ntcRecordText(row)}</span><small>{row.afterRepair?'после':'до'} ремонта</small></li>)}</ol></div></div>
 {s.phase==='diagnose'&&<div className="card decision"><h3>Вывод</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'ntcBias'})}>Смещена характеристика NTC</button><button onClick={()=>run({type:'diagnose',fault:'ntcReturn'})}>Потери в обратной цепи ECT</button></div></div>}
 {s.phase==='repair'&&<button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='ntcBias'?'Заменить NTC на деталь по паспорту':'Восстановить обратную цепь ECT'}</button>}
 {s.phase==='retest'&&<button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button>}<button className="hint" aria-describedby={s.phase==='diagnose'||s.phase==='retest'?'mentor-hint-state':undefined} onClick={()=>run({type:'hint'})}>Спросить у мастера</button></>;
}
