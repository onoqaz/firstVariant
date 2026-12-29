import './compat-fitment.css';
import type {CompatAction,CompatCareer,CompatJob,Candidate} from './compatCareer';
import {FIT_SURFACES,FIT_POINTS,FIT_COMMANDS,fitGauge,fitOutput,fitShape,fitmentReady,gaugeText,fitLogicText,type FitAction,type FitPoint,type FitShape,type FitSurface} from './compatFitment';
type Props={career:CompatCareer;job:CompatJob;candidate:Candidate;onAction:(a:CompatAction)=>void};
const center=165;
function Drawing({shape,first,second,choose}:{shape:FitShape;first:FitPoint|null;second:FitPoint|null;choose:(point:FitPoint)=>void}){
 const width=shape.width*4,spacing=shape.spacing*4,left=center-width/2,right=center+width/2,mountLeft=center-spacing/2,mountRight=center+spacing/2;
 const coords:Record<FitPoint,[number,number]>={'connector-left':[left,73],'connector-right':[right,73],'mount-left':[mountLeft,175],'mount-right':[mountRight,175]};
 const p1=first?coords[first]:null,p2=second?coords[second]:null;
 const marker=(p:FitPoint)=>{const [x,y]=coords[p],active=p===first||p===second;return <g key={p} role="button" tabIndex={0} data-testid={'compat-jaw-'+p} aria-label={FIT_POINTS[p]} onClick={()=>choose(p)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(p);}}}><rect x={x-20} y={y-21} width="40" height="42" rx="4" fill="transparent"/><circle cx={x} cy={y} r="8" stroke={active?'#fff1a5':'#c4d5c9'} strokeWidth="2.4" fill={active?'#d8aa60':'#46686a'}/></g>;};
 return <svg className="fitment-drawing" viewBox="0 0 330 220" role="group" aria-label="Измерительный чертёж колодки и крепления">
  <defs><pattern id="fitGrid" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M10 0H0V10" stroke="#2f464a" fill="none" strokeWidth=".6"/></pattern></defs><rect width="330" height="220" fill="#102326"/><rect width="330" height="220" fill="url(#fitGrid)"/>
  <text x="165" y="18" textAnchor="middle" fill="#d2e0d6" fontSize="12">Колодка {shape.connector} · вид со стороны контактов</text>
  <rect x={left} y="39" width={width} height="68" rx="8" fill="#567273" stroke="#a9c2bb" strokeWidth="2"/>
  {shape.key==='up'?<rect x={center-10} y="35" width="20" height="13" rx="2" fill="#d1b579"/>:shape.key==='left'?<rect x={left-3} y="81" width="12" height="16" rx="2" fill="#d1b579"/>:<rect x={right-9} y="81" width="12" height="16" rx="2" fill="#d1b579"/>}
  {Array.from({length:shape.pins},(_,i)=><g key={i}><circle cx={left+(i+1)*width/(shape.pins+1)} cy="70" r="4.5" fill="#c7ac75" stroke="#263b3b"/><text x={left+(i+1)*width/(shape.pins+1)} y="88" textAnchor="middle" fill="#e5e7d8" fontSize="8">{i+1}</text></g>)}
  <text x="165" y="125" textAnchor="middle" fill="#b8ccc2" fontSize="11">Крепёж {shape.mount} · вид сверху</text>
  <rect x={mountLeft-15} y="151" width={spacing+30} height="49" rx="10" fill="#5a6562" stroke="#b9c8bc" strokeWidth="2"/>
  <circle cx={mountLeft} cy="175" r="11" fill="#172b2e" stroke="#a1b7ac"/><circle cx={mountRight} cy="175" r="11" fill="#172b2e" stroke="#a1b7ac"/>
  {p1&&<path d={`M${p1[0]} ${p1[1]-17}v34`} stroke="#f4d08a" strokeWidth="2.5"/>}{p2&&<path d={`M${p2[0]} ${p2[1]-17}v34`} stroke="#f4d08a" strokeWidth="2.5"/>}
  {p1&&p2&&<path d={`M${p1[0]} ${p1[1]}L${p2[0]} ${p2[1]}`} stroke="#f4d08a" strokeDasharray="4 3" strokeWidth="2.5"/>}
  {(Object.keys(coords) as FitPoint[]).map(marker)}
 </svg>;
}
export default function CompatFitmentPanel({career,job,candidate,onAction}:Props){
 const s=career.fitment;if(!s)return null;
 const act=(action:FitAction)=>onAction({type:'fitment',action});
 const shape=fitShape(job,candidate,career.setup,s.surface,s.assembled),reading=fitGauge(s,job,candidate,career.setup),observed=fitOutput(s,job,candidate,career.setup);
 return <section className="fitment-panel task" data-testid="compat-fitment">
  <span className="kicker">М40 · М41 / ФИЗИЧЕСКАЯ ПРИМЕРКА</span><b>Штангенциркуль, колодка и крепление</b>
  <p>Сравни исходный узел и донора, а затем реально собранный вариант. Две губки на гранях колодки измеряют ширину; две губки в центрах отверстий — межосевое расстояние. Контакты и ключ видны на чертеже.</p>
  <div className="control-grid">{(Object.entries(FIT_SURFACES) as [FitSurface,string][]).map(([value,label])=><button key={value} aria-pressed={s.surface===value} data-testid={'compat-fit-'+value} onClick={()=>act({type:'surface',value})}>{label}</button>)}</div>
  {shape&&<Drawing shape={shape} first={s.jaw1} second={s.jaw2} choose={point=>act({type:'jaw',point})}/>}
  <div className="control-grid">{(Object.entries(FIT_POINTS) as [FitPoint,string][]).map(([point,label])=><button key={point} data-testid={'compat-point-'+point} onClick={()=>act({type:'jaw',point})}>{label}</button>)}</div>
  <div className="lcd" data-testid="compat-fit-reading">{reading?reading.value.toFixed(1)+' мм':'— —'}</div>
  <div className="control-grid"><button data-testid="compat-fit-clear" onClick={()=>act({type:'clear'})}>Снять губки</button><button className="primary" data-testid="compat-fit-record" onClick={()=>act({type:'recordGauge'})}>Записать размер</button></div>
  <p>Примерка не меняет детали автомобиля. Только выбранный и документированный комплект допускается к сборке.</p>
  <button data-testid="compat-fit-assemble" onClick={()=>act({type:'assemble'})}>{career.setup==='none'?'Примерить без переходника':'Состыковать выбранный комплект'}</button>
  {s.assembled&&s.surface==='assembly'&&<div className="fitment-logic"><b>Функциональная проверка на отдельном стенде</b><span>Задай команду A и B, подключи регистратор к выходу, запиши фактический отклик. Это не распиновка и не подключение реального автомобиля.</span>
   <div className="control-grid">{(['rest','active'] as const).map(value=><button key={value} data-testid={'compat-fit-command-'+value} aria-pressed={s.command===value} onClick={()=>act({type:'command',value})}>{FIT_COMMANDS[value]}</button>)}</div>
   <svg className="fitment-drawing fitment-signal" viewBox="0 0 330 105" role="group" aria-label="Виртуальный командный вход и выход"><rect x="12" y="16" width="90" height="52" rx="5" fill={s.command==='active'?'#5c8a78':'#425d5f'} stroke="#bfd0c8"/><text x="57" y="47" fill="#e3e9de" textAnchor="middle" fontSize="11">Команда {s.command==='active'?'B':'A'}</text><path d="M102 42h75" stroke="#b1c5bc" strokeWidth="3"/><rect x="177" y="16" width="138" height="52" rx="5" fill={observed?.output?'#6b9578':'#30494d'} stroke="#b6ccc1"/><g data-testid="compat-fit-output" role="button" tabIndex={0} aria-label="Подключить регистратор к выходу" onClick={()=>act({type:'outputProbe'})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act({type:'outputProbe'});}}}><rect x="177" y="16" width="138" height="52" rx="5" fill="transparent"/><circle cx="193" cy="42" r="8" fill={s.probe?'#e3c06d':'#7b9694'}/><text x="250" y="46" fill="#e4e8dc" textAnchor="middle" fontSize="11">Выход</text></g><text x="165" y="89" textAnchor="middle" fill="#b8cdc2" fontSize="11">Подключи регистратор к обозначенному выходу</text></svg>
   <button data-testid="compat-fit-output-button" onClick={()=>act({type:'outputProbe'})}>Подключить регистратор к выходу</button>
   <div className="lcd" data-testid="compat-fit-output-reading">{observed?(observed.output?'Активен':'Неактивен'):'— —'}</div>
   <button className="primary" data-testid="compat-fit-output-record" onClick={()=>act({type:'recordOutput'})}>Записать отклик</button>
  </div>}
  <div className="task" data-testid="compat-fit-progress"><b>{fitmentReady(s,job,candidate,career.setup)?'✓ Физическое сопряжение и функция подтверждены':'Размеры '+s.gauges.length+'/6 · отклик '+s.logic.length+'/2'}</b><span>Изменение детали или переходника требует новой проверки соответствующих наблюдений.</span></div>
  <details open><summary>Записи сравнения</summary><ol className="known-list">{s.gauges.map(r=><li key={r.surface+r.feature}>{gaugeText(r)}</li>)}{s.logic.map(r=><li key={r.command}>{fitLogicText(r)}</li>)}</ol></details>
 </section>;
}
