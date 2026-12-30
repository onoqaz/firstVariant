import type {KeyboardEvent,PointerEvent} from 'react';
import {isNtc,ntcFixture,ntcRecordText,type NtcTemp} from './ntcModel';
import {POINTS,type GameState,type Action,type Point} from './model';
import MeterPanel from './MeterPanel';
import {OrderEvidence} from './OrderEvidence';

export function NtcDiagram({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const nodes:[Point,number,number,string][]=[['ntcSupply',110,35,'5 В'],['ntcInput',110,104,'Вход ECT'],['ntcReturn',110,192,'Возврат ECT'],['ntcGround',110,244,'Масса ЭБУ'],['ntcPin1',242,104,'1'],['ntcPin2',242,192,'2']];
 const pick=(point:Point)=>run({type:'probe',point});
 const key=(e:KeyboardEvent<SVGGElement>,point:Point)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(point);}};
 return <svg className="harness-route ntc-schematic" viewBox="0 0 320 270" role="group" aria-label="Схема датчика температуры ECT: точки измерения">
 <rect x="9" y="9" width="160" height="254" rx="7" fill="#263b41" stroke="#93aaa8"/><text x="18" y="25">ЭБУ · делитель</text>
 <rect x="87" y="54" width="46" height="28" rx="3" fill="#af925d" stroke="#e8d39a"/><text x="110" y="72" fill="#162529" textAnchor="middle">2,49 к</text>
 <path d="M110 35V54M110 82V104H154M110 192H154M110 192V244" fill="none" stroke="#c8c9a9" strokeWidth="3"/>
 <rect x="210" y="72" width="100" height="152" fill="#33484b" stroke="#91a9a7" rx="6"/><text x="260" y="89" textAnchor="middle">NTC</text>
 <path d="M242 104V127L235 132L249 140L235 148L249 156L242 163V192M231 163L254 137" fill="none" stroke="#e6c074" strokeWidth="3"/>
 {!s.ntcUnplugged&&<path d="M154 104H242M154 192H242" fill="none" stroke="#a5c4b6" strokeWidth="3"/>}
 <text x="187" y="143" textAnchor="middle">{s.ntcUnplugged?'×':'X3'}</text><text x="187" y="159" textAnchor="middle">{s.ntcUnplugged?'разъём снят':'разъём'}</text>
 {nodes.map(([point,x,y,label])=><g key={point}><text pointerEvents="none" x={point.startsWith('ntcPin')?x+20:x-15} y={y+4} textAnchor={point.startsWith('ntcPin')?'start':'end'} style={{fontSize:point==='ntcReturn'||point==='ntcGround'?9:10}}>{label}</text>
 <g role="button" tabIndex={0} aria-label={POINTS[point]} data-testid={'ntc-node-'+point} onClick={()=>pick(point)} onKeyDown={e=>key(e,point)}>
 <rect x={x-20} y={y-16} width="40" height="32" rx="5" fill="transparent" pointerEvents="all"/><circle cx={x} cy={y} r="10" fill={s.red===point?'#eb795f':s.black===point?'#8190a0':'#d7b971'} stroke="#162529" strokeWidth="2"/></g></g>)}
 </svg>;
}
export default function NtcOrder({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isNtc(s.variant))return null;
 const temp=s.ntcTemp||20,f=ntcFixture(s.variant,s.repaired,temp),on=s.lights&&!s.isolated&&!s.ntcUnplugged,working=s.phase!=='repair';
 const move=(e:PointerEvent<SVGSVGElement>)=>{const r=e.currentTarget.getBoundingClientRect(),t:NtcTemp=(e.clientX-r.left)/r.width<.5?20:80;if(working&&t!==temp)run({type:'ntcTemp',temp:t});};
 return <><div className="card controls" data-testid="ntc-order"><span className="kicker">М21 · М27</span><h3>Температура двигателя · ECT</h3>
 <p>В карте этой модели: NTC 2490 Ω при 20 °C, 330 Ω при 80 °C; источник 5 В и подтяжка 2490 Ω. Это паспорт вымышленной машины, не универсальные нормы. Контрольный вывод 5 В доступен на её диагностическом адаптере; вскрывать ЭБУ не требуется.</p>
 <p className="tiny">Под капотом: корпус ECT и разъём X3 на выходе корпуса охлаждения, контрольный адаптер ЭБУ рядом с двигателем. Щупы и разъём можно выбрать в мире или на схеме. Выводы NTC в 3D доступны после разъединения X3. Сравни два стабилизированных температурных состояния модели. В реальности условия и метод измерения задаёт документация: горячую систему охлаждения не вскрывают.</p>
 <svg className="scope-plot ntc-thermal" data-testid="ntc-thermal" viewBox="0 0 320 100" role="group" aria-label="Перемещение между холодной и прогретой точками" style={{touchAction:'none'}} onPointerDown={e=>{if(working){e.currentTarget.setPointerCapture(e.pointerId);move(e);}}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))move(e);}} onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId)){move(e);e.currentTarget.releasePointerCapture(e.pointerId);}}}>
 <rect x="15" y="8" width="290" height="82" rx="8" fill="#273c44" stroke="#829a9c"/><rect x="30" y="48" width="260" height="12" rx="6" fill="#3d6f94"/><rect x="160" y="48" width="130" height="12" rx="6" fill="#b87549"/><circle cx={temp===20?50:270} cy="54" r="16" fill="#e1bd77" stroke="#15242a" strokeWidth="3"/><text x="50" y="31" textAnchor="middle">Холодная</text><text x="270" y="31" textAnchor="middle">Прогретая</text><text x="160" y="82" textAnchor="middle">Потяни ползунок ↔</text></svg>
 <label className="door-slider">Температурная точка<input aria-label="Температурная точка" type="range" min="0" max="1" step="1" disabled={!working} value={temp===20?0:1} onChange={e=>run({type:'ntcTemp',temp:e.target.value==='0'?20:80})}/></label>
 <div className="control-grid"><button data-testid="ntc-thermometer" disabled={!working} onClick={()=>run({type:'ntcRecord',kind:'thermometer'})}>Записать термометр</button><button data-testid="ntc-scan" disabled={!working} onClick={()=>run({type:'ntcRecord',kind:'scan'})}>Записать ECT сканера</button></div>
 <p data-testid="ntc-live">ECT сканера: {on?f.scan+' °C':'нет данных (цепь не активна)'}</p>
 <div className="control-grid"><button onClick={()=>run({type:'toggleLights'})}>{s.lights?'Выключить цепь ECT':'Включить цепь ECT'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>
 <button data-testid="ntc-unplug" disabled={!working} onClick={()=>run({type:'ntcUnplug'})}>{s.ntcUnplugged?'Соединить разъём ECT':'Разъединить разъём ECT'}</button>
 <NtcDiagram state={s} run={run}/><MeterPanel state={s} run={run}/><OrderEvidence state={s} testId="ntc-checklist"/>
 <div className="journal"><h3>Записи</h3><ol>{(s.ntc||[]).map((r,i)=><li key={i}><span>{ntcRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></div></div>
 {s.phase==='diagnose'&&<div className="card decision"><h3>Вывод</h3><div className="lab-options"><button onClick={()=>run({type:'diagnose',fault:'ntcBias'})}>Смещена характеристика NTC</button><button onClick={()=>run({type:'diagnose',fault:'ntcReturn'})}>Потери в обратной цепи ECT</button></div></div>}
 {s.phase==='repair'&&<button className="primary" onClick={()=>run({type:'repair',fault:s.guess!})}>{s.guess==='ntcBias'?'Заменить NTC на деталь по паспорту':'Восстановить обратную цепь ECT'}</button>}
 {s.phase==='retest'&&<button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button>}<button className="hint" aria-describedby={s.phase==='diagnose'||s.phase==='retest'?'mentor-hint-state':undefined} onClick={()=>run({type:'hint'})}>Спросить у мастера</button></>;
}
