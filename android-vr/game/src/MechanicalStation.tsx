import {useEffect,useState,type PointerEvent} from 'react';
import {MECHANICAL_SAMPLES,mechanicalArchive,mechanicalReady,type MechanicalProfile} from './mechanicalEvidence';
import type {Action,GameState} from './model';
import type {SignalFault,SignalRecord} from './advancedModel';
import './mechanical-evidence.css';
const x=(i:number)=>30+i*30,y=(v:number)=>62-v*.44;
export default function MechanicalStation({state:s,fault,record,run}:{state:GameState;fault:SignalFault;record?:SignalRecord;run:(a:Action)=>void}){
 const [profile,setProfile]=useState<MechanicalProfile>('matched'),[manual,setCursors]=useState<(number|null)[]>([null,null,null,null]);
 const ready=mechanicalReady(s);
 useEffect(()=>setCursors([null,null,null,null]),[ready,profile,s.repaired]);
 const traces=mechanicalArchive(fault,s.repaired,profile),cursors=traces.map((trace,i)=>manual[i]??trace.samples.indexOf(Math.max(...trace.samples))),choose=(i:number,k:number)=>setCursors(old=>old.map((v,j)=>i===j?k:v));
 const select=(e:PointerEvent<SVGSVGElement>,i:number)=>{if(!ready)return;const matrix=e.currentTarget.getScreenCTM();if(!matrix)return;const p=e.currentTarget.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const local=p.matrixTransform(matrix.inverse());choose(i,Math.max(0,Math.min(MECHANICAL_SAMPLES-1,Math.round((local.x-30)/30))));};
 return <section className="scope-secondary mechanical-station" data-testid="mechanical-station">
  <h4>Независимый механический контроль</h4>
  <p>Не вклад работающего двигателя. Отдельный пост уже получил архив измерений непосредственно по цилиндрам; сравни их в одном режиме. Пики рассчитываются по архиву автоматически; курсор можно передвинуть. Это нормализованный индекс, не давление в барах.</p>
  <p data-testid="mechanical-safe" className="scope-capture-status">{ready?'Архив доступен · двигатель остановлен, приборы сняты, питание отключено':'Останови двигатель, сними приборы и отключи питание для независимого архива.'}</p>
  <div className="control-grid"><button data-testid="mechanical-profile-matched" aria-pressed={profile==='matched'} onClick={()=>setProfile('matched')}>Архив P · одна серия</button><button data-testid="mechanical-profile-mixed" aria-pressed={profile==='mixed'} onClick={()=>setProfile('mixed')}>Архив P/Q · разные условия</button></div>
  {ready&&<><p data-testid="mechanical-condition">{profile==='matched'?'Один метод, одинаковый режим и температура во всех четырёх записях.':'Цилиндр 2: другая серия Q, условия отличаются. Эти значения нельзя сопоставить.'}</p>
   <div className="mechanical-traces">{traces.map((trace,i)=>{const cursor=cursors[i],value=cursor===null?null:trace.samples[cursor];return <div className="mechanical-trace" key={trace.cylinder}>
    <header><b>Цилиндр {trace.cylinder} · {trace.condition}</b><span data-testid={'mechanical-value-'+trace.cylinder}>{value===null?'—':value+' / 100'}</span></header>
    <svg viewBox="0 0 300 76" data-testid={'mechanical-trace-'+trace.cylinder} role="img" aria-label={'Запись механического поста, цилиндр '+trace.cylinder} onPointerDown={e=>select(e,i)}>
     <rect x="30" y="9" width="240" height="53" fill="#122629" stroke="#4f6867"/>
     {[25,50,75,100].map(v=><g key={v}><line x1="30" x2="270" y1={y(v)} y2={y(v)} stroke="#344e4b"/><text x="27" y={y(v)+3} textAnchor="end" fontSize="8" fill="#b9cec1">{v}</text></g>)}
     <path d={trace.samples.map((v,n)=>(n?'L':'M')+x(n)+' '+y(v)).join(' ')} fill="none" stroke="#91ceb2" strokeWidth="2.5"/>
     {cursor!==null&&<><line x1={x(cursor)} x2={x(cursor)} y1="9" y2="62" stroke="#e8c381" strokeWidth="1.5" strokeDasharray="3 2"/><circle cx={x(cursor)} cy={y(value!)} r="3.5" fill="#f5d48c"/></>}
     <text x="270" y="73" fill="#b9cec1" fontSize="8" textAnchor="end">окно записи</text>
    </svg>
    <label className="mechanical-cursor"><span>Курсор</span><input type="range" min="0" max={MECHANICAL_SAMPLES-1} step="1" value={cursor??0} data-testid={'mechanical-cursor-'+trace.cylinder} aria-label={'Курсор цилиндра '+trace.cylinder} onChange={e=>choose(i,Number(e.target.value))}/></label>
   </div>;})}</div>
  </>}
  {ready&&manual.some(v=>v!==null)&&<button onClick={()=>setCursors([null,null,null,null])}>Вернуть курсоры к пикам</button>}
  <p data-testid="mechanical-control-value">{record?'Записанный индекс: '+record.value+'/100':'Пока нет записи независимой проверки'}</p>
  <button disabled={!ready||profile!=='matched'} data-testid="mechanical-record" onClick={()=>run({type:'recordSignal',kind:'mechanical',mechanical:{profile,cursors}})}>Записать независимые измерения</button>
 </section>;
}
