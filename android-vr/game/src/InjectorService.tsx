import type {KeyboardEvent} from 'react';
import type {GameState,Action,Fault} from './model';
import {injectorCommand} from './vehicleCommands';
import {injectorProfile,injectorOpen,injectorResult,injectorResultText,injectorPulse,type InjectorAction,type InjectorWork} from './injectorWork';
export function InjectorRail({state:s,fault,choose,work}:{state?:GameState;fault?:Fault;choose?:(n:number)=>void;work?:InjectorWork}){
 const w=work??s?.injectorWork,can=!!choose&&s?.phase!=='done',profile=injectorProfile(s?.variant??fault);
 if(profile.kind==='central'){
  const open=w?.target===1;
  return <svg viewBox="0 0 340 228" className="harness-route" aria-label="Единая центральная форсунка над дросселем">
   <rect x="5" y="5" width="330" height="218" rx="10" fill="#1a2c31" stroke="#748a86"/>
   <path d="M135 18v37m70 -37v37M127 55v87h86V55" fill="none" stroke="#a9b8ac" strokeWidth="3"/>
   <text x="99" y="28" textAnchor="end">Воздух</text><path d="M116 20v27m-5 -8 5 8 5 -8" stroke="#96c1cc" fill="none"/>
   <g {...(can&&choose?{role:'button',tabIndex:0,'aria-label':open?'Центральная форсунка, разъём снят':'Центральная форсунка, снять разъём','data-testid':'injector-cylinder-1',onClick:()=>choose(1),onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(1);}}}:{})}>
    <rect x="98" y="49" width="217" height="75" rx="7" fill={open?'#5b5140':'transparent'} stroke={open?'#e2b966':'#748a86'}/><rect x="153" y="57" width="34" height="52" rx="6" fill="#48605c" stroke="#b8c6af"/><rect x="162" y="106" width="16" height="13" rx="3" fill="#aab5a3"/><path d={open?'M187 68h9m14 0h9':'M187 68h32'} stroke="#e4c78d" strokeWidth="4"/><rect x={open?219:205} y="58" width="23" height="22" rx="4" fill="#ad9f76"/><text x="259" y="98" textAnchor="middle">Форсунка</text><text x="259" y="114" textAnchor="middle">{open?'Разъём снят':'Разъём'}</text></g>
   <path d="M136 132l68 -17" stroke="#d9b577" strokeWidth="5"/><text x="221" y="139">Дроссель</text><path d="M170 142v19m-112 0h224M58 161v22m74 -22v22m76 -22v22m74 -22v22" fill="none" stroke="#91aba9" strokeWidth="3"/>
   {[58,132,208,282].map((x,i)=><g key={i}><rect x={x-22} y="183" width="44" height="25" rx="4" fill="#344c50" stroke="#aab5a3"/><text x={x} y="200" textAnchor="middle">{i+1}</text></g>)}
  </svg>;
 }
 return <svg viewBox="0 0 340 152" className="harness-route" aria-label="Топливная рампа с четырьмя форсунками"><rect x="5" y="5" width="330" height="142" rx="10" fill="#1a2c31" stroke="#748a86"/><rect x="37" y="25" width="266" height="24" rx="9" fill="#8b9b8e" stroke="#c4cdb7"/><text x="170" y="41" textAnchor="middle" fontSize="12" fill="#223433">Рампа</text>{profile.cylinders.map((n,i)=>{const x=55+i*77,open=w?.target===n;return <g key={n} {...(can&&choose?{role:'button',tabIndex:0,'aria-label':(open?'Выбранная форсунка ':'Отсоединить форсунку ')+n,'data-testid':'injector-cylinder-'+n,onClick:()=>choose(n),onKeyDown:(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();choose(n);}}}:{})}><rect x={x-31} y="50" width="62" height="91" rx="5" fill={open?'#5b5140':'transparent'} stroke={open?'#e2b966':'none'}/><rect x={x-11} y="49" width="22" height="41" rx="5" fill="#48605c" stroke="#b8c6af"/><rect x={x-7} y="89" width="14" height="20" rx="3" fill="#aab5a3"/><path d={open?`M${x+11} 66h8m7 0h7`:`M${x+11} 66h23`} stroke="#e4c78d" strokeWidth="3"/><rect x={x+22} y="58" width="13" height="16" rx="2" fill={open?'#997e4b':'#59716b'}/><text x={x} y="127" fontSize="13" textAnchor="middle" fill="#e5eadc">{n}</text></g>})}</svg>;
}
export function InjectorService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const w=s.injectorWork;if(!w)return null;
 const command=injectorCommand(s),go=(action:InjectorAction)=>run({type:'injectorWork',action}),active=s.phase!=='done',result=injectorResult(s),pulse=injectorPulse(w,s.variant),profile=injectorProfile(s.variant);
 return <section className="card" data-testid="injector-service"><h3>{profile.title}</h3><div className="task" data-testid="injector-output" data-state={result}><b>{injectorResultText[result]}</b></div>
 {active&&<div className="control-grid"><button data-testid="injector-crank" disabled={command.disabled} aria-pressed={command.pressed} onClick={()=>run(command.action)}>{command.label}</button><button data-testid="injector-power" disabled={s.lights||injectorOpen(w)} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button></div>}
 <InjectorRail state={s} choose={n=>go({type:'disconnect',cylinder:n})}/>
 <InjectorToolWork work={w} fault={s.variant} active={active} go={go}/>
 <div role="status" className="message" data-testid="message">{s.message}</div>
 <p className="tiny">{profile.fixture} Топливо и давление отсутствуют. <a href={profile.source} target="_blank" rel="noreferrer">{profile.sourceLabel}</a>.</p></section>;
}

export function InjectorToolWork({work:w,fault,active,go,faulted=true,failedCylinder}:{work:InjectorWork;fault?:Fault;faulted?:boolean;failedCylinder?:number;active:boolean;go:(a:InjectorAction)=>void}){
 const pulse=injectorPulse(w,fault,faulted,failedCylinder),profile=injectorProfile(fault);
 return <> {active&&<><div className="task"><b>Тестер форсунок</b><svg viewBox="0 0 300 105" className="harness-route" aria-label="Тестер и его соединитель"><rect x="10" y="10" width="130" height="85" rx="9" fill="#a67b42" stroke="#e5ce89"/><rect x="22" y="24" width="106" height="32" rx="5" fill="#263b36"/><circle cx="39" cy="40" r="8" fill={pulse==='click'?'#62d5a0':pulse==='open'?'#e67565':'#64736b'} stroke="#aabbab"/><text x="54" y="44" fontSize="12" fill="#e8eadb">{pulse==='click'?'ЩЕЛЧОК':pulse==='open'?'НЕТ ОТКЛИКА':'ГОТОВ'}</text><rect x="38" y="65" width="73" height="18" rx="4" fill="#574b34"/><text x="74" y="78" fontSize="10" textAnchor="middle" fill="#f0e4ca">ИМПУЛЬС</text><path d={w.connected?'M140 58Q180 95 230 50H265':'M140 58Q180 95 230 75'} fill="none" stroke="#b5c4b8" strokeWidth="4"/><rect x="230" y={w.connected?38:63} width="33" height="24" rx="4" fill="#697d74" stroke="#b7c8b9"/>{w.connected&&<rect x="265" y="28" width="25" height="44" rx="5" fill="#adbbab"/>}<text x="205" y="19" fontSize="11" fill="#e6eadf">{w.connected?'Соединён':'Разъединён'}</text></svg>
 <p className="tiny">{w.held?'Тестер в руках':'Тестер в сумке'}</p>
 {w.target!==null&&<><p>{profile.kind==='central'?'Центральная форсунка':'Форсунка '+w.target} · штатный разъём снят</p><div className="control-grid"><button data-testid="injector-connect" disabled={!w.held||w.connected} onClick={()=>go({type:'attach'})}>Подключить тестер</button><button data-testid="injector-pulse" disabled={!w.connected} onClick={()=>go({type:'pulse'})}>Подать импульс</button><button data-testid="injector-detach" disabled={!w.connected} onClick={()=>go({type:'detach'})}>Отсоединить тестер</button></div></>}
 <div className="lcd" data-testid="injector-reading" data-state={pulse} style={{fontSize:18,whiteSpace:'normal'}}>{pulse==='click'?'Щелчок · отклик есть':pulse==='open'?'Отклика нет':'— —'}</div>
 <p className="tiny">Только электрический отклик на виртуальном сухом адаптере. Щелчок не доказывает расход, герметичность или факел распыла.</p></div>
 {w.target!==null&&<div className="control-grid"><button data-testid="injector-replace" disabled={w.connected} onClick={()=>go({type:'replace'})}>Установить и соединить</button><button data-testid="injector-reconnect" disabled={w.connected} onClick={()=>go({type:'reconnect'})}>Соединить прежнюю</button></div>}</>}</>;
}
