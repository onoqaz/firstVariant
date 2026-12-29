import {useRef,type KeyboardEvent,type PointerEvent} from 'react';
import {STOCK_MAP,TUNE_MODES,type MapIndex,type TuneRegime,type TuneResult} from './advancedModel';
import './TuningPlot.css';
type Props={map:MapIndex;baseline:Partial<Record<TuneRegime,TuneResult>>;results:Partial<Record<TuneRegime,TuneResult>>;onEdit:(mode:TuneRegime,value:number)=>void;onRestore:()=>void;restoreLabel:string;goal?:boolean};
const modes=[0,1,2] as const,x=(i:TuneRegime)=>60+100*i,y=(value:number)=>116-(value-85)*3;
export default function TuningPlot({map,baseline,results,onEdit,onRestore,restoreLabel,goal=false}:Props){
 const svg=useRef<SVGSVGElement>(null),drag=useRef<{mode:TuneRegime;pointer:number}|null>(null);
 const ready=modes.every(i=>baseline[i]?.response===100);
 const tested=modes.filter(i=>results[i]?.response===map[i]).length;
 const update=(e:PointerEvent,mode:TuneRegime)=>{const panel=svg.current;if(!panel)return;const p=panel.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const m=panel.getScreenCTM();if(!m)return;const v=Math.max(85,Math.min(115,Math.round(85+(116-p.matrixTransform(m.inverse()).y)/3)));if(v!==map[mode])onEdit(mode,v);};
 const begin=(e:PointerEvent,mode:TuneRegime)=>{e.preventDefault();drag.current={mode,pointer:e.pointerId};svg.current?.setPointerCapture(e.pointerId);};
 const move=(e:PointerEvent)=>{if(drag.current?.pointer===e.pointerId)update(e,drag.current.mode);};
 const end=(e:PointerEvent)=>{if(drag.current?.pointer===e.pointerId)update(e,drag.current.mode);drag.current=null;};
 const key=(e:KeyboardEvent,mode:TuneRegime)=>{if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();onEdit(mode,Math.max(85,Math.min(115,map[mode]+(e.key==='ArrowUp'?1:-1))));}};
 const path=(vals:MapIndex)=>modes.map((i)=>`${i===0?'M':'L'}${x(i)} ${y(vals[i])}`).join(' ');
 const showResult=(i:TuneRegime)=>results[i]?.response===map[i]?results[i]:undefined;
 return <section className="tuning-plot" data-testid="tuning-plot"><header><strong>Стенд · кандидат и штатный эталон</strong><span>{tested}/3 испытано</span></header>
 <svg ref={svg} className="tune-curve" viewBox="0 0 320 151" role="group" aria-label="Три условных индекса отклика, перетаскиваемые точки" onPointerMove={move} onPointerUp={end} onPointerCancel={()=>drag.current=null}>
 <rect x="32" y="17" width="276" height="110" rx="4" fill="#112830" stroke="#506c6e"/>
 {[85,90,100,110,115].map(v=><g key={v}><line x1="34" x2="306" y1={y(v)} y2={y(v)} stroke={v===100?'#9aab9b':'#3d5659'} strokeDasharray={v===100?'5 2':undefined}/><text x="27" y={y(v)+3} textAnchor="end" fill="#bbc9c3" fontSize="9">{v}</text></g>)}
 {goal&&modes.map(i=><rect key={i} x={x(i)-19} y={y(i===1?108:102)} width="38" height={12} rx="2" fill="#aebf94" opacity=".18" stroke="#bbcfaa"/>)}
 {ready&&<path d={path(STOCK_MAP)} fill="none" stroke="#8ed4af" strokeWidth="2.5" strokeDasharray="6 4"/>}
 <path data-testid="tune-candidate-curve" d={path(map)} fill="none" stroke="#dfbb77" strokeWidth="3"/>
 {modes.map(i=><g key={i} role="slider" tabIndex={0} aria-label={'График: '+TUNE_MODES[i]} aria-valuemin={85} aria-valuemax={115} aria-valuenow={map[i]} data-testid={'tune-graph-point-'+i} onPointerDown={e=>begin(e,i)} onKeyDown={e=>key(e,i)}>
 <circle cx={x(i)} cy={y(map[i])} r="13" fill="transparent"/><circle cx={x(i)} cy={y(map[i])} r="6" fill="#f4c97e" stroke="#533f2c" strokeWidth="2"/><text x={x(i)+12} y={y(map[i])+4} fontSize="10" fill="#f4d9a4">{map[i]}</text><text x={x(i)} y="141" textAnchor="middle" fontSize="10" fill="#c2d3cd">{['Низкая','Средняя','Высокая'][i]}</text></g>)}
 </svg>
 <div className="tune-key"><span style={{color:'#8ed4af'}}>┄ эталон {ready?'100':'не записан'}</span><span style={{color:'#dfbb77'}}>━ кандидат</span>{goal&&<span>▧ диапазон цели</span>}</div>
 <p>Перетащи точку или используй ползунки. Линия объединяет три условных режима для чтения графика; это не непрерывная карта автомобиля.</p>
 <div className="tune-result-grid">{modes.map(i=>{const r=showResult(i),b=baseline[i];return <div key={i} className={r?r.safe?'tune-tested':'tune-risk':''} data-testid={'tune-plot-result-'+i}><b>{['Низкая','Средняя','Высокая'][i]}</b><span>{r?(r.safe?'Допустимо':'Риск'):'Не испытано'}</span>{r&&<><small>Отклик {b?.response??'—'} → {r.response}</small><small>Резерв {b?.thermalReserve??'—'} → {r.thermalReserve}</small><small>Устойчивость {r.stability}</small></>}</div>})}</div>
 <button className="secondary" data-testid="tune-plot-restore" onClick={onRestore}>{restoreLabel}</button>
 </section>;
}
