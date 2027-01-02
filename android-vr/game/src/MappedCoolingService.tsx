import type {ReactNode} from 'react';
import type {Action,GameState} from './model';
import {MAPPED,mappedParts,mappedReading,mappedRequest,mappedTarget,mappedStatus,mappedStatusText,type MappedWork,type MappedAction} from './mappedCooling';
import {mappedCommand} from './vehicleCommands';
export function MappedCoolingReference(){return <svg viewBox="0 0 340 278" className="harness-route" role="img" aria-label="Принцип управления охлаждением F265">
 <rect x="5" y="5" width="330" height="268" rx="11" fill="#172d32" stroke="#748a86"/>
 <g stroke="#a7c3bc" strokeWidth="2" fill="none"><path d="M170 50v35M90 106H38v100H99M250 106h54v100h-64M170 126v29"/><path d="M97 185h146" strokeDasharray="4 4"/><path d="M99 224H51V126M240 224h50V126" stroke="#7cb5bc" strokeWidth="3"/></g>
 <g fill="#2d4548" stroke="#748a86"><rect x="105" y="21" width="130" height="29" rx="6"/><rect x="90" y="85" width="160" height="42" rx="5"/><rect x="110" y="155" width="120" height="34" rx="6"/><rect x="99" y="204" width="141" height="38" rx="5"/></g>
 <g textAnchor="middle" fontSize="12" fill="#e0ebe1"><text x="170" y="40">Simos 3.3 · цель</text><text x="170" y="101">F265 · нагреватель<tspan x="170" dy="15">воскового элемента</tspan></text><text x="170" y="177">Ход клапана</text><text x="170" y="219">Радиатор · поток</text><text x="170" y="233">и теплообмен</text><text x="54" y="151">G62</text><text x="285" y="151">G83</text><text x="170" y="260">Условная схема, не распиновка</text></g>
 </svg>}
export function MappedCoolingService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const w=s.mappedWork;if(!w)return null;
 const send=(action:MappedAction)=>run({type:'mappedWork',action}),cmd=mappedCommand(s);
 return <section className="card" data-testid="mapped-service"><MappedCoolingBody work={w} send={send} controls={<>
 <div className="control-grid"><button data-testid="mapped-crank" disabled={cmd.disabled} aria-pressed={cmd.pressed} onClick={()=>run(cmd.action)}>{cmd.label}</button><button data-testid="mapped-power" aria-pressed={!!s.isolated} onClick={()=>run({type:'isolate'})}>{s.isolated?'Вернуть рабочий режим':'Снять приборы · сервисный режим'}</button></div>
 <div className="control-grid"><button data-testid="mapped-idle" disabled={!w.engine} aria-pressed={w.mode==='idle'} onClick={()=>send({type:'mode',mode:'idle'})}>Холостой ход</button><button data-testid="mapped-load" disabled={!w.engine} aria-pressed={w.mode==='load'} onClick={()=>send({type:'mode',mode:'load'})}>Нагрузка</button></div>
</>} feedback={<div role="status" className="message" data-testid="message">{s.message}</div>}/></section>;
}
export function MappedCoolingBody({work:w,send,controls,feedback,instrument,probeBusy=false}:{work:MappedWork;send:(a:MappedAction)=>void;controls?:ReactNode;feedback:ReactNode;instrument?:ReactNode;probeBusy?:boolean}){
 const status=mappedStatus(w);
 return <>
 <div className="task"><strong data-testid="mapped-output" data-state={status}>{mappedStatusText[status]}</strong><span>{w.mode==='idle'?'Холостой ход':'Условная нагрузка'} · <span data-testid="mapped-heat">{w.heat}</span> дел.</span></div>
 {controls}
 <div className="control-grid"><button data-testid="mapped-cycle" disabled={!w.engine} onClick={()=>send({type:'cycle'})}>Тепловой цикл</button><button data-testid="mapped-cool" disabled={w.engine||!!w.removed||w.heat===MAPPED.ambient} onClick={()=>send({type:'cool'})}>Дать остыть</button></div>
 <div className="task" data-testid="mapped-thermal"><b>Теплообмен · независимые индексы</b><div>Вход радиатора: <span data-testid="mapped-inlet">{w.inlet}</span> · выход: <span data-testid="mapped-outlet">{w.outlet}</span></div><div>Поток через радиатор: <span data-testid="mapped-flow">{Math.round(w.flow*100)}%</span></div></div>
 <div className="card"><b>Сканер Simos</b>{w.scannerHeld?<><button data-testid="mapped-scanner" disabled={!!w.removed} aria-pressed={w.scannerConnected} onClick={()=>send({type:w.scannerConnected?'disconnect':'connect',tool:'scanner'})}>{w.scannerConnected?'Отсоединить':'Подключить к виртуальному каналу'}</button>
 {w.scannerConnected&&<dl data-testid="mapped-scan"><dt>Цель ЭБУ</dt><dd data-testid="mapped-target">{mappedTarget(w)}</dd><dt>G62 · двигатель</dt><dd data-testid="mapped-g62">{w.heat}</dd><dt>G83 · выход радиатора</dt><dd data-testid="mapped-g83">{w.outlet}</dd><dt>Команда нагревателя</dt><dd data-testid="mapped-request">{mappedRequest(w)?'Есть':'Нет'}</dd></dl>}</>:<p>Сканер в сумке.</p>}<p className="tiny">Температуры — условные индексы, не °C и не заводские PID.</p></div>
 {instrument??<> <div className="card"><b>Мультиметр с клещами</b>{w.meterHeld?<><p className="tiny">{w.removed?'Снятая деталь · виртуальная проверка целостности':'Ток нагревателя F265 · условный индекс'}</p><button data-testid="mapped-meter" aria-pressed={!!w.meterPoint} onClick={()=>send({type:w.meterPoint?'disconnect':'connect',tool:'meter'})}>{w.meterPoint?'Снять измеритель':w.removed?'Подключить щупы на сухом макете':'Установить клещи на ветвь'}</button><div className="lcd" data-testid="mapped-reading">{mappedReading(w)}</div></>:<p>Мультиметр в сумке.</p>}</div>
</>}
 <div className="card"><h3>F265 · термостат и разъём</h3><div className="control-grid">{mappedParts.map(part=><button key={part} data-testid={'mapped-part-'+part} disabled={!!w.removed} onClick={()=>send({type:'remove',part})}><svg viewBox="0 0 130 62" role="img" aria-label={MAPPED.parts[part].label}><g stroke="#aac0b6" strokeWidth="2" fill="#526967">{part==='thermostat'?<><ellipse cx="65" cy="19" rx="28" ry="8"/><rect x="44" y="20" width="42" height="27" rx="6"/><ellipse cx="65" cy="47" rx="31" ry="7"/><path d="M65 16V6m-10 22h20m-20 7h20m-20 7h20" fill="none"/></>:<><rect x="23" y="16" width="43" height="30" rx="6"/><rect x="72" y="19" width="32" height="24" rx="5"/><path d="M15 25h8m-8 12h8m43-12h6m-6 12h6m32-12h12m-12 12h12" fill="none"/></>}</g></svg><span>{MAPPED.parts[part].label}</span><br/><small>{w.removed===part?'Снят':'Снять'}</small></button>)}</div>
 {w.removed?<div className="task"><strong>{MAPPED.parts[w.removed].label} снят</strong><div className="control-grid"><button data-testid="mapped-replace" disabled={!!w.meterPoint||probeBusy} onClick={()=>send({type:'replace'})}>Установить совместимую деталь</button><button data-testid="mapped-reinstall" disabled={!!w.meterPoint||probeBusy} onClick={()=>send({type:'reinstall'})}>Вернуть прежнюю</button></div></div>:<p className="tiny">Для снятия: останови и остуди модель, включи сервисный режим (приборы снимутся с сухого макета).</p>}

 {feedback}<p className="tiny">Только виртуальная модель. Не подавай питание на реальный термостат на воздухе и не открывай горячий контур. Индексы и электрические значения учебные, не заводские допуски.</p></div></>;
}
