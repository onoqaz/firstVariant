import {useEffect,useRef,useState,type KeyboardEvent,type PointerEvent} from 'react';
import {SMOKE_ZONES,mixtureSmoke,type MixtureFault,type MixtureRecord,type SmokeZone} from './advancedModel';
import {tracerCanRecord,type TracerTarget,type TracerTool} from './tracerPuzzle';
import type {SmokeSession} from './smokeWorld';
import './SmokeTracer.css';

const targets:{id:TracerTarget;test:string;x:number;y:number;w:number;h:number;label:string}[]=[
 {id:'port',test:'port',x:109,y:32,w:42,h:35,label:'Порт трассера'},
 {id:'cap',test:'cap',x:294,y:29,w:39,h:34,label:'Свободный порт'},
 {id:'wrong',test:'wrong',x:293,y:133,w:39,h:30,label:'Электроразъём'},
 {id:'корпус фильтра',test:'filter',x:118,y:92,w:71,h:49,label:'Корпус фильтра'},
 {id:'впускной стык',test:'joint',x:187,y:86,w:54,h:49,label:'Впускной стык'},
 {id:'вакуумная ветвь',test:'vacuum',x:239,y:132,w:51,h:38,label:'Вакуумная ветвь'}
];
// Desktop side console and mobile render at ~322 px. Keep callouts inside the
// actual diagram and separate the two lower-right targets.
const caption:Record<string,{x:number;y:number;anchor:'middle'|'end'}>={
 port:{x:126,y:29,anchor:'middle'},
 cap:{x:328,y:69,anchor:'end'},
 wrong:{x:329,y:170,anchor:'end'},
 filter:{x:153,y:151,anchor:'middle'},
 joint:{x:209,y:140,anchor:'middle'},
 vacuum:{x:236,y:181,anchor:'middle'}
};
const tools:{id:TracerTool;label:string;x:number}[]=[{id:'hose',label:'Шланг',x:49},{id:'plug',label:'Заглушка',x:163},{id:'lens',label:'Лупа',x:277}];
type Props={fault:MixtureFault;repaired:boolean;session:SmokeSession;rows:MixtureRecord[]};
export default function SmokeTracer({fault,repaired,session,rows}:Props){
 const verified=SMOKE_ZONES.filter(zone=>rows.some(r=>r.kind==='smoke'&&r.target===zone&&r.afterRepair===repaired)).length;
 return <TracerStation session={session} plumeAt={zone=>mixtureSmoke(fault,repaired,zone)===1} verified={verified}/>;
}
// A read-only observation port, shared by old and whole-car intake fixtures.
export function TracerStation({session,plumeAt,verified}:{session:SmokeSession;plumeAt:(zone:SmokeZone)=>boolean;verified?:number}){
 const {state:s,safe,send,record}=session;
 const svg=useRef<SVGSVGElement>(null),drag=useRef<{pointer:number;tool:TracerTool}|null>(null);
 const [tip,setTip]=useState<{x:number;y:number}|null>(null);
 useEffect(()=>{if(!safe){drag.current=null;setTip(null);}},[safe]);
 const recordable=tracerCanRecord(s,safe);
 const selected=targets.find(t=>s.observed===t.id);
 const plume=!!selected&&recordable&&plumeAt(s.observed!);
 const key=(e:KeyboardEvent,fn:()=>void)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fn();}};
 const moveTip=(e:PointerEvent)=>{const element=svg.current;if(!element)return;const p=element.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const m=element.getScreenCTM();if(m){const q=p.matrixTransform(m.inverse());setTip({x:q.x,y:q.y});}};
 const begin=(e:PointerEvent,tool:TracerTool)=>{if(!safe)return;e.preventDefault();send({type:'tool',tool});drag.current={pointer:e.pointerId,tool};moveTip(e);svg.current?.setPointerCapture(e.pointerId);};
 const end=(e:PointerEvent)=>{if(drag.current?.pointer!==e.pointerId)return;const tool=drag.current.tool,hit=targets.find(t=>{const r=svg.current?.querySelector('[data-testid="tracer-target-'+t.test+'"]')?.getBoundingClientRect();return r&&e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;});if(hit){send({type:'tool',tool});send({type:'target',target:hit.id});}drag.current=null;setTip(null);};
 return <section className="tracer-station" data-testid="tracer-station"><header><h4>Дымогенератор · осмотр впуска</h4>{verified!==undefined&&<span>Записано {verified}/3</span>}</header>
 <p className="tracer-notice">Виртуальный трассер без газа и давления. При смене режима стенд безопасно отключается, а записи сохраняются.</p>
 <svg ref={svg} className="tracer-scene" viewBox="0 0 340 225" role="group" aria-label="Перспективная схема поста трассера" onPointerMove={e=>{if(drag.current?.pointer===e.pointerId)moveTip(e);}} onPointerUp={end} onPointerCancel={()=>{drag.current=null;setTip(null);}}>
 <defs><linearGradient id="smokeBench" x1="0" x2="1" y1="0" y2="1"><stop stopColor="#344a4d"/><stop offset="1" stopColor="#162b32"/></linearGradient><linearGradient id="smokeMetal"><stop stopColor="#688181"/><stop offset=".6" stopColor="#3c545a"/><stop offset="1" stopColor="#263e47"/></linearGradient></defs>
 <rect x="1" y="1" width="338" height="223" rx="8" fill="#14272f"/>
 <path d="M10 138 L59 26 H312 L333 171 272 186 H12Z" fill="url(#smokeBench)" stroke="#567276"/>
 <g stroke="#374d52" opacity=".5"><path d="M19 152H322M29 165H315M42 129H325M59 26L12 175M122 26L91 186M187 26L171 186M251 26L251 185"/></g>
 {/* Original isometric instrument, pressure-free simulated connection. */}
 <g><path d="M15 65L30 51H93L82 65Z" fill="#8b754e" stroke="#b5a078"/><rect x="15" y="65" width="67" height="82" rx="4" fill="#544938" stroke="#b6a278"/><path d="M82 65L93 51V131L82 147Z" fill="#3b392f"/><rect x="25" y="77" width="48" height="23" rx="3" fill="#152d2f" stroke="#8c9d82"/><text x="49" y="91" textAnchor="middle" fill="#c4e2c9" fontSize="9">{s.running?'ТРАССЕР':'СТОП'}</text><circle cx="37" cy="113" r="5" fill={s.running?'#98dfac':'#746e58'}/><circle cx="64" cy="112" r="7" fill="#a89a70" stroke="#e2ce98"/><text x="49" y="135" textAnchor="middle" fontSize="8" fill="#e9dbb9">ПОСТ №2</text></g>
 <path d="M126 59L142 76H180L194 87H222L233 65H276L300 51" fill="none" stroke="#26373e" strokeWidth="20" strokeLinejoin="round"/>
 <path d="M126 59L142 76H180L194 87H222L233 65H276L300 51" fill="none" stroke="url(#smokeMetal)" strokeWidth="13" strokeLinejoin="round"/>
 <path d="M229 83V128L260 143" fill="none" stroke="#273b41" strokeWidth="15" strokeLinejoin="round"/><path d="M229 83V128L260 143" fill="none" stroke="#728b89" strokeWidth="8" strokeLinejoin="round"/>
 <g><path d="M126 89L140 79L177 79L189 89Z" fill="#687b75"/><rect x="118" y="89" width="71" height="42" rx="5" fill="#3f5551" stroke="#a0b2a1"/>{[0,1,2,3].map(i=><path key={i} d={'M'+(131+i*11)+' 94v32'} stroke="#7e9487" strokeWidth="4"/>)}</g>
 <g><rect x="192" y="79" width="18" height="22" rx="3" fill="#a58f66" stroke="#d9c397"/><rect x="214" y="79" width="18" height="22" rx="3" fill="#a58f66" stroke="#d9c397"/><path d="M210 79v22m4-22v22" stroke="#222e33" strokeWidth="2"/></g>
 <g><rect x="252" y="135" width="18" height="12" rx="3" fill="#70847b" stroke="#cad1b5"/><path d="M271 141L281 148" stroke="#536863" strokeWidth="9"/></g>
 <rect x="300" y="138" width="26" height="16" rx="3" fill="#374950" stroke="#819491"/><path d="M304 143h18m-18 6h18" stroke="#b7bcab"/>
 <rect x="116" y="43" width="22" height="14" rx="3" fill="#41585b" stroke="#d6c18b"/><circle cx="126" cy="50" r="4" fill={s.hose?'#94c5ad':'#172a2e'}/>
 <circle cx="307" cy="48" r="7" fill={s.sealed?'#99845e':'#172a2e'} stroke="#c8bd8f" strokeWidth="2"/>{s.sealed&&<path d="M300 40H314V48H300Z" fill="#d6c18b"/>}
 {s.hose&&<path d="M83 117 C113 121 91 36 126 50" stroke="#b2b89d" strokeWidth="5" fill="none"/>}
 {s.running&&<><path d="M126 59L142 76H180L194 87H222L233 65H276L300 51M229 83V128L260 143" className="tracer-flow"/><text x="328" y="17" fontSize="10" textAnchor="end" fill="#b9e4d4" stroke="#18292e" strokeWidth="2" paintOrder="stroke">Поток по контуру</text></>}
 {selected&&recordable&&<><ellipse cx={selected.x+selected.w/2} cy={selected.y+selected.h/2} rx={selected.w*.49} ry={selected.h*.43} fill="none" stroke="#f0d89d" strokeWidth="2.5" strokeDasharray="4 2"/>{plume&&<g className="tracer-plume" data-testid="tracer-plume"><path d={'M'+(selected.x+selected.w/2)+' '+(selected.y+selected.h/2)+'q-10 -18 4 -24t-3 -19'} stroke="#e2e6d8" strokeWidth="8" fill="none" strokeLinecap="round" opacity=".85"/><circle cx={selected.x+selected.w/2-3} cy={selected.y-9} r="9" fill="#d9e3d7" opacity=".5"/><circle cx={selected.x+selected.w/2+2} cy={selected.y-24} r="12" fill="#d9e3d7" opacity=".3"/></g>}</>}
 {targets.map(t=><g key={t.test} role="button" tabIndex={0} aria-label={t.label} data-testid={'tracer-target-'+t.test} onClick={()=>send({type:'target',target:t.id})} onKeyDown={e=>key(e,()=>send({type:'target',target:t.id}))}><rect x={t.x} y={t.y} width={t.w} height={t.h} rx="6" fill="transparent" stroke={s.observed===t.id?'#eacc82':'transparent'} strokeDasharray="3 3"/></g>)}
 {targets.map(t=><text key={'caption-'+t.test} x={caption[t.test].x} y={caption[t.test].y} textAnchor={caption[t.test].anchor} fontSize="10" fill="#f0eee0" stroke="#18292e" strokeWidth="2.8" paintOrder="stroke" strokeLinejoin="round" pointerEvents="none">{t.label}</text>)}
 <rect x="7" y="188" width="326" height="31" rx="5" fill="#243c44" stroke="#587379"/>
 {tools.map(t=><g role="button" tabIndex={0} key={t.id} data-testid={'tracer-tool-'+t.id} aria-label={t.label} aria-pressed={s.tool===t.id} onPointerDown={e=>begin(e,t.id)} onKeyDown={e=>key(e,()=>send({type:'tool',tool:t.id}))}><rect x={t.x-42} y="190" width="84" height="26" rx="5" fill={s.tool===t.id?'#6a664a':'#172c33'} stroke={s.tool===t.id?'#e1ca85':'#607a7e'}/><text x={t.x} y="206" textAnchor="middle" fontSize="11" fill="#e9e6d5">{t.label}</text></g>)}
 {tip&&<circle cx={tip.x} cy={tip.y} r="9" fill="#e0d197" opacity=".72" pointerEvents="none"/>}
 </svg>
 <div className="tracer-state"><span className={s.hose?'yes':''}>Шланг {s.hose?'✓':'—'}</span><span className={s.sealed?'yes':''}>Заглушка {s.sealed?'✓':'—'}</span><span className={s.running?'yes':''}>{s.running?'Подача ✓':'Подача —'}</span></div>
 <p data-testid="tracer-message" className="tracer-notice" aria-live="polite">{safe?s.note:'Останови двигатель, сними приборы и отключи питание.'}</p>
 <div className="control-grid"><button data-testid="tracer-power" aria-pressed={s.running} className={s.running?'active-control':''} onClick={()=>send({type:'switch'})}>{s.running?'Остановить трассер':'Включить трассер'}</button><button data-testid="tracer-reset" onClick={()=>send({type:'reset'})}>Убрать стенд</button></div>
 <div className="tracer-observation" data-testid="tracer-observation">{recordable?s.observed+': '+(plume?'виден след трассера':'выход трассера не наблюдается'):'Локальный осмотр ещё не выполнен'}</div>
 <button data-testid="tracer-record" className={recordable?'primary':''} disabled={!recordable} onClick={record}>Записать осмотр участка</button>
 <details><summary>Управление постом</summary><p>Выбери инструмент и коснись нужной области либо перетащи инструмент. Цветной контур показывает выбранную область, светлый след — только видимое наблюдение. Схема устройства условная.</p></details>
 </section>;
}
