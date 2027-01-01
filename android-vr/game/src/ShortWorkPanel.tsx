import './short-work.css';
import {useState} from 'react';
import {physicalFuseWorkflow} from './orderWorkflow';
import type {GameState,Action} from './model';
import {SHORT_BRANCHES,SHORT_LAYOUT,SHORT_SHEETS,SHORT_SECTIONS,shortReading,shortFuseReading,shortInstruction,shortText,shortReady,type ShortAction,type ShortBranch,type ShortProbe,type ShortSheet,type ShortWork} from './shortModel';
type Props={state:GameState;run:(a:Action)=>void;viewOnly?:boolean};
const isBranch=(sheet:ShortSheet):sheet is ShortBranch=>SHORT_BRANCHES.includes(sheet as ShortBranch);
const probeNames:Record<ShortProbe,string>={up:'вход секции',down:'выход секции',ground:'масса 31',fuseA:'Вывод 1 F1',fuseB:'Вывод 2 F1'};
function Port({x,y,label,id,selected,onClick}:{x:number;y:number;label:string;id:string;selected?:'red'|'black';onClick:()=>void}){
 return <g role="button" tabIndex={0} aria-label={label} data-testid={id} onClick={onClick} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onClick();}}}><rect x={x-29} y={y-25} width="58" height="50" rx="6" fill="transparent"/><circle cx={x} cy={y} r="11" fill={selected==='red'?'#e98a7c':selected==='black'?'#92b6cb':'#d8c68b'} stroke="#183034" strokeWidth="2"/><text x={x} y={y-16} textAnchor="middle" fontSize="12" fill="#d9e8df">{label}</text></g>;
}
function Connector({x,y,open,label}:{x:number;y:number;open:boolean;label:string}){
 return <g><rect x={x-18} y={y-8} width="12" height="16" rx="2" fill="#859d9c"/><rect x={open?x+9:x-4} y={y-8} width="12" height="16" rx="2" fill="#859d9c"/>{open?<path d={`M${x-6} ${y}h5 m10 0h-4`} stroke="#e4a67c" strokeWidth="2"/>:<path d={`M${x-6} ${y}h14`} stroke="#dfd695" strokeWidth="2"/>}<text x={x} y={y+23} textAnchor="middle" fill="#d9e8df" fontSize="11">{label}</text></g>;
}
function SheetDiagram({s,act,viewOnly}:{s:ShortWork;act:(a:ShortAction)=>void;viewOnly:boolean}){
 const sheet=s.sheet;
 if(sheet==='power')return <svg className="scope-plot short-sheet" viewBox={s.fuse==='removed'&&!viewOnly?'0 0 330 210':'0 0 330 130'} role={s.fuse==='removed'&&!viewOnly?'group':'img'} aria-label="Лист 1: АКБ, F1 и переход X1/1">
  <g stroke="#a9bcb4" fill="none" strokeWidth="2"><path d="M30 48H105M155 48H294M30 48V78m-10 0h20m-14 7h8"/><rect x="105" y="33" width="50" height="30" rx="4"/><path d="M105 48h12m18 0h20" stroke="#dcb67a"/></g>
  <text x="30" y="28" textAnchor="middle" fill="#e3e9df">30</text><text x="30" y="105" textAnchor="middle" fill="#e3e9df">31</text><text x="130" y="23" textAnchor="middle" fill="#e3e9df">F1</text><text x="130" y="80" textAnchor="middle" fill="#cdd7d0" fontSize="11">{s.fuse==='blown'||s.fuse==='tripped'?'разомкнут':s.fuse==='removed'?'снят':'штатный'}</text><text x="268" y="34" textAnchor="middle" fill="#d0e2d9" fontSize="11">X1/1 → лист 2</text><circle cx="295" cy="48" r="8" fill="#cfbe83"/>
  {s.fuse==='removed'&&!viewOnly&&<><rect x="95" y="130" width="140" height="60" rx="8" fill="#a44c40" stroke="#e0b494"/><text x="165" y="149" fontSize="12" textAnchor="middle" fill="#f8e9df">F1 · 10 А</text><Port x={109} y={177} label="1" id="short-probe-fuseA" selected={s.red==='fuseA'?'red':s.black==='fuseA'?'black':undefined} onClick={()=>act({type:'probe',point:'fuseA'})}/><Port x={221} y={177} label="2" id="short-probe-fuseB" selected={s.red==='fuseB'?'red':s.black==='fuseB'?'black':undefined} onClick={()=>act({type:'probe',point:'fuseB'})}/></>}
 </svg>;
 if(sheet==='junction')return <svg className="scope-plot short-sheet" viewBox="0 0 330 170" role="img" aria-label="Лист 2: переход X1/1 и три ответвления S2">
  <g stroke="#a6bfb3" fill="none" strokeWidth="2"><path d="M27 35H165V63M65 63H265M65 63v72M165 63v72M265 63v72"/></g>
  <circle cx="165" cy="63" r="5" fill="#dfc584"/><text x="165" y="52" textAnchor="middle" fill="#e6ebe0" fontSize="12">S2</text><text x="62" y="23" fill="#d4e3d9" textAnchor="middle" fontSize="11">X1/1 ← лист 1</text>
  {SHORT_BRANCHES.map((b,i)=><g key={b}><Connector x={65+i*100} y={94} open={s.branches[b].source} label={SHORT_LAYOUT[b].source}/><text x={65+i*100} y="156" textAnchor="middle" fill="#e4e9df" fontSize="11">Лист {SHORT_LAYOUT[b].sheet} ↓</text></g>)}
 </svg>;
 const b=SHORT_LAYOUT[sheet],ends=s.branches[sheet],selected=(p:ShortProbe)=>s.red===p?'red':s.black===p?'black':undefined;
 const probe=(point:ShortProbe)=>{if(!viewOnly)act({type:'probe',point});};
 return <svg className="scope-plot short-sheet" viewBox="0 0 330 185" role="group" aria-label={'Лист '+b.sheet+': разъёмы, два участка и масса 31'}>
  <g stroke="#a6bfb3" fill="none" strokeWidth="2"><path d="M22 75H45M64 75H145M178 75H264M284 75h21v30m-17 0h34m-25 8h16"/><path d="M88 75v-24M240 75v-24M165 145v17m-17 0h34m-25 8h16"/></g>
  <Connector x={55} y={75} open={ends.source} label={b.source}/><Connector x={164} y={75} open={ends.split} label={b.split}/><Connector x={275} y={75} open={ends.load} label={b.load}/>
  <text x="38" y="18" fill="#d9e8df" fontSize="10">← лист 2</text><text x="292" y="128" fill="#d9e8df" fontSize="10" textAnchor="middle">Нагрузка</text>
  <path d="M75 112h75m30 0h75" stroke={s.stage==='mounted'?'#92c99c':'#829da1'} strokeDasharray="4 3" strokeWidth="1"/><text x="112" y="126" fill="#d9e8df" fontSize="10" textAnchor="middle">Секция A</text><text x="218" y="126" fill="#d9e8df" fontSize="10" textAnchor="middle">Секция B</text>
  {viewOnly?<><circle cx="88" cy="51" r="7" fill="#dcc98c"/><circle cx="240" cy="51" r="7" fill="#dcc98c"/><text x="165" y="145" fill="#e0ebdf" textAnchor="middle">31</text></>:<><Port x={88} y={51} label="A" id="short-probe-up" selected={selected('up')} onClick={()=>probe('up')}/><Port x={240} y={51} label="B" id="short-probe-down" selected={selected('down')} onClick={()=>probe('down')}/><Port x={165} y={146} label="31" id="short-probe-ground" selected={selected('ground')} onClick={()=>probe('ground')}/></>}
 </svg>;
}

export function ShortWorkPanel({state,run,viewOnly=false}:Props){
 const [referenceSheet,setReferenceSheet]=useState<ShortSheet>('power');
 const actual=state.shortWork;if(!actual)return null;const free=physicalFuseWorkflow(state),s=viewOnly?{...actual,sheet:referenceSheet,visited:[referenceSheet]}:actual;
 const act=(action:ShortAction)=>run({type:'shortWork',action});
 const safe=!!state.isolated&&!state.lights&&!state.red&&!state.black&&!state.clampWire;
 const selected=!!state.tool&&state.mode==='ohm',read=safe&&(!free||selected)?shortReading(s):null,fuseReading=safe&&selected?shortFuseReading(s):null;
 const currentBranch=isBranch(s.sheet)?s.sheet:null,ends=currentBranch?s.branches[currentBranch]:null;
 const work=!viewOnly&&(free?state.phase!=='intro'&&state.phase!=='done':state.phase==='repair');
 const before=s.records.filter(r=>!r.after),after=s.records.filter(r=>r.after);
 const link=(sheet:ShortSheet,label:string)=><button key={sheet} className="secondary" data-testid={'short-link-'+sheet} onClick={()=>viewOnly?setReferenceSheet(sheet):act({type:'navigate',sheet})}>{label}</button>;
 return <section className="card short-work" data-testid={viewOnly?'short-map':'short-work'}>
  <h3>F1 и три ответвления</h3>
  {viewOnly&&<p>Срабатывание F1 не объясняет причину. Схема условная.</p>}
  <div className="task"><b data-testid="short-sheet-title">Лист {SHORT_SHEETS[s.sheet]}</b>{!viewOnly&&!free&&<span>Маршрут: {s.visited.map(p=>SHORT_SHEETS[p].split(' · ')[0]).join(' → ')} · листов открыто {s.visited.length}/5</span>}</div>
  <SheetDiagram s={s} act={act} viewOnly={!work}/>
  <div className="control-grid">{free&&!viewOnly?<>{link('power','F1')}{link('junction','S2')}{SHORT_BRANCHES.map(b=>link(b,SHORT_LAYOUT[b].label))}</>:s.sheet==='power'?link('junction','X1/1 → Лист 2 · S2'):s.sheet==='junction'?<>{link('power','X1/1 ← Лист 1')}{SHORT_BRANCHES.map(b=>link(b,SHORT_LAYOUT[b].source+' → Лист '+SHORT_LAYOUT[b].sheet+' · '+SHORT_LAYOUT[b].label))}</>:link('junction','← Лист 2 · S2')}</div>
  {work&&<>
   <div className="task" data-testid="short-safety"><b>{safe?'Источник обесточен, основные щупы сняты':'Работа заблокирована: останови свет, сними щупы, отключи питание'}</b><span>Омметр проверяет только отделённую проводку. Не используй этот режим на подключённой нагрузке или неизвестной системе.</span></div>
   {free&&<div className="task" data-testid="short-held-meter"><div className="control-grid"><b>Мультиметр</b>{state.tool?<button data-testid="short-meter-ohm" aria-pressed={selected} onClick={()=>run({type:'mode',mode:'ohm'})}>Ω</button>:<span>В сумке</span>}</div>{state.tool&&<><div className="lcd" data-testid={s.sheet==='power'?'short-meter-reading':'short-reading'}>{s.sheet==='power'?(fuseReading===null?'— —':fuseReading==='OL'?'OL':fuseReading.toFixed(2)+' Ω'):(read?read.value===null?'OL':read.value.toFixed(2)+' Ω':'— —')}</div><span>{selected?(s.next==='red'?'Красный щуп':'Чёрный щуп'):'Выбери Ω'}</span></>}{(s.red||s.black)&&s.sheet==='power'&&<button data-testid="short-fuse-clear" onClick={()=>act({type:'clear'})}>Снять щупы</button>}</div>}
   {s.sheet==='power'&&<div className="task"><b>Паспорт F1 · штатная защита</b><span>Номинал из фиктивного паспорта автомобиля: 10 А. Не заменять защиту перемычкой или более высоким номиналом.</span>{(free?s.fuse!=='removed':s.fuse==='blown')?<button data-testid="short-remove-fuse" onClick={()=>act({type:'fuseRemove'})}>Снять F1</button>:s.fuse==='removed'?<div className="control-grid"><button data-testid="short-fuse-specified" onClick={()=>act({type:'fuseInstall',part:'specified'})}>Установить F1 10 A</button><button data-testid="short-fuse-larger" onClick={()=>act({type:'fuseInstall',part:'larger'})}>Предложить F1 20 A</button></div>:<span>✓ F1 восстановлен по паспорту</span>}</div>}
   {currentBranch&&ends&&<><div className="control-grid">
    {(['source','load','split'] as const).map(side=><button key={side} aria-pressed={ends[side]} data-testid={'short-connector-'+side} onClick={()=>act({type:'connector',side})}>{ends[side]?'Соединить':'Разъединить'} {side==='source'?SHORT_LAYOUT[currentBranch].source:side==='load'?SHORT_LAYOUT[currentBranch].load:SHORT_LAYOUT[currentBranch].split+' · середина'}</button>)}
   </div>
   <div className="task"><b>Отделённая проводка</b>{!free&&<div className="lcd" data-testid="short-reading">{read?read.value===null?'OL':read.value.toFixed(2)+' Ω':'— —'}</div>}<span>Красный: {s.red?probeNames[s.red]:'не подключён'} · Чёрный: {s.black?probeNames[s.black]:'не подключён'}</span><div className="control-grid">{!free&&(['up','down','ground'] as const).map(p=><button key={p} data-testid={'short-point-'+p} onClick={()=>act({type:'probe',point:p})}>{probeNames[p]}</button>)}<button data-testid="short-clear" onClick={()=>act({type:'clear'})}>Снять оба щупа</button></div><button className="primary" data-testid="short-record" onClick={()=>act({type:'record'})}>Записать сопротивление секции</button></div>
   {ends.split&&(free?['search','mounted'].includes(s.stage):s.stage==='search')&&<div className="task"><b>{free?'Секции жгута':'Локализация по записям'}</b><div className="control-grid"><button data-testid="short-select-up" onClick={()=>act({type:'select',section:'up'})}>{free?'Снять секцию A':'Согласовать секцию A'}</button><button data-testid="short-select-down" onClick={()=>act({type:'select',section:'down'})}>{free?'Снять секцию B':'Согласовать секцию B'}</button></div></div>}
   {s.target?.branch===currentBranch&&s.stage!=='mounted'&&<div className="task" data-testid="short-repair-actions"><b>{free?'Выбранный участок':'Согласованный участок'} · {SHORT_SECTIONS[s.target.segment]}</b>{s.stage==='selected'?<button data-testid="short-remove-section" onClick={()=>act({type:'removeSection'})}>Снять повреждённую секцию</button>:s.stage==='removed'?<><span>Паспорт: совместимая секция с защитой от перетирания и штатным креплением.</span><div className="control-grid"><button data-testid="short-part-shielded" onClick={()=>act({type:'choosePart',part:'shielded'})}>{free?'Установить защищённую секцию':'Паспортная защищённая секция'}</button><button data-testid="short-part-bare" onClick={()=>act({type:'choosePart',part:'bare'})}>Провод без защитной оболочки</button><button data-testid="short-part-wrong" onClick={()=>act({type:'choosePart',part:'wrong'})}>Секция другой длины/крепления</button></div></>:s.stage==='part'?<button data-testid="short-mount" onClick={()=>act({type:'mount'})}>Уложить секцию и закрепить защиту</button>:null}</div>}
   </>}
   <div className="task" data-testid="short-progress"><b>{free?'Работа с ветвью':shortReady(s)?'✓ Поиск, ремонт и контроль завершены':'План локализации'}</b><span>{shortInstruction(s,free)}</span></div>
   <details open className="journal"><summary>Сопротивления · до {before.length} / после {after.length}</summary><ol data-testid="short-records">{[...before,...after].map(r=><li key={r.branch+r.segment+String(r.after)}>{shortText(r)}</li>)}</ol></details>
  </>}
 </section>;
}
