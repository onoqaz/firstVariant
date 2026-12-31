import {useEffect,useState} from 'react';
import ScopeInstrument from './ScopeInstrument';
import {MentorGuidance} from './OrderEvidence';
import {blankCursor,isTiming,timingFixture,timingTrace,timingAngle,timingCursorsValid,timingRecordText,type TimingMode,type TimingCursor} from './engineEvidenceModel';
import {scopeReady,hasRetest,type Action,type GameState} from './model';
export function TimingService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const [cursors,setCursors]=useState<TimingCursor>(blankCursor);
 const mode=s.timingMode||'idle',active=s.lights&&!s.isolated,working=s.phase!=='repair';
 useEffect(()=>setCursors(blankCursor),[mode,s.repaired,s.seed,s.lights,s.isolated]);
 if(!isTiming(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>Угловой режим восстановлен.</span></div>;
 const fault=s.variant,f=timingFixture(fault,s.repaired,mode),rows=s.timingRecords||[],wiring=s.scopeWiring||{A:null,B:null,ref:null,selected:'A' as const};
 const angle=cursors.spark!==null&&cursors.tdc!==null?timingAngle(f.rpm,cursors.spark,cursors.tdc):null;
 return <><section className="card controls timing-order" data-testid="timing-order"><h3>Момент искры · угловой контроль</h3>
 <p>В архиве доступны цель ЭБУ, событие искры и независимая метка ВМТ сжатия цилиндра 1. Это безопасный архив вымышленной машины: мотор в реальности не запускается и никакого подключения к высокому напряжению нет.</p>
 <div className="control-grid"><button className={active?'active-control':''} onClick={()=>run({type:'toggleLights'})}>{s.lights?'Остановить просмотр архива':'Включить просмотр архива'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание модели':'Отключить питание модели'}</button></div>
 {working&&<><h4>Сопоставимые режимы архива</h4><div className="control-grid">{(['idle','load'] as TimingMode[]).map(m=><button key={m} className={m===mode?'active-control':''} aria-pressed={m===mode} data-testid={'timing-mode-'+m} onClick={()=>run({type:'timingMode',mode:m})}>{m==='idle'?'A · 1000 об/мин':'B · 1500 об/мин'}</button>)}</div>
 <div className="engine-live" data-testid="timing-scanner"><span className="kicker">СКАНЕР · целевой угол и входы</span><div className="engine-cell"><b>Обороты</b><strong>{active?f.rpm+' об/мин':'—'}</strong></div><div className="engine-cell"><b>Цель ЭБУ</b><strong data-testid="timing-command">{active?f.command+'° BTDC':'—'}</strong><button onClick={()=>run({type:'timingRecord',kind:'command'})}>Записать целевой угол</button></div><div className="engine-cell"><b>Вход температуры ЭБУ</b><strong data-testid="timing-ecu-temp">{active?f.ecuTemp+'°C':'—'}</strong><small>{active?'Ограничение: '+(f.limited?'активно':'не активно'):'Архив не выбран'}</small><button onClick={()=>run({type:'timingRecord',kind:'ecuTemperature'})}>Записать температуру ЭБУ</button></div></div></>}
 <ScopeInstrument timing={{cursors,onCursor:(kind,time)=>setCursors(c=>({...c,[kind]:time})),captureReady:timingCursorsValid(fault,s.repaired,mode,cursors),timeReady:t=>t>=2&&t<=5}} wiring={wiring} active={active} working={working} ready={scopeReady(s)}
 readVoltage={(node,t)=>timingTrace(fault,s.repaired,mode,node,t)}
 onSelect={lead=>run({type:'scopeSelect',lead})} onConnect={node=>run({type:'scopeProbe',node})} onClear={()=>{setCursors(blankCursor);run({type:'scopeClear'})}}
 onRecord={({timeDiv,channels})=>run({type:'timingRecord',kind:'event',timeDiv,channels,cursors})}/>
 {working&&<><div className="task" data-testid="timing-measured"><b>Расчёт по двум курсорам</b><span>УОЗ = 0,006 × RPM × (tВМТ − tискры), при стабильной скорости этой записи.</span><strong>{angle===null?'—':angle.toFixed(1)+'° · '+(angle>=0?'до ВМТ':'после ВМТ')}</strong><small>Угловая неопределённость паспорта ±{f.uncertainty}°. Выбери оба фронта, не произвольные точки с тем же интервалом.</small></div>
 <section className="scope-secondary"><h4>Независимые наблюдения</h4><p>Эта температура получена другим прибором; относительный CKP/CMP — отдельный проверенный архив той же модели. Они не выводятся из PID угла.</p><div className="engine-cell"><b>Независимый термометр</b><strong data-testid="timing-thermometer">{active?f.therm+'°C':'—'}</strong><button onClick={()=>run({type:'timingRecord',kind:'thermometer'})}>Записать отдельный термометр</button></div><div className="engine-cell"><b>Сравнение фазовой опоры</b>
 <svg className="scope-plot" viewBox="0 0 320 112" role="img" aria-label="Две сопоставимые архивные фазовые отметки CKP/CMP"><g stroke="#4d6866" strokeWidth="1">{[38,98,158,218,278].map(x=><line key={x} x1={x} y1="13" x2={x} y2="92"/>)}</g><g fill="none" strokeWidth="2.5">{active&&<><path d="M38 43H98V25H108V43H278" stroke="#81c9ab"/><path d="M38 79H158V61H172V79H278" stroke="#b6c9e5" strokeDasharray="4 3"/><path d={'M38 88H'+(158+f.phaseOffset*3)+'V70H'+(172+f.phaseOffset*3)+'V88H278'} stroke="#e0ba74"/></>}</g><g fontSize="9" fill="#d4e2dc"><text x="9" y="36">CKP</text><text x="7" y="70">CMP</text><text x="38" y="107">┄ эталон</text><text x="174" y="107">━ наблюдение</text></g></svg>
 <strong data-testid="timing-phase-offset">{active?f.phaseOffset+'° от эталона':'—'}</strong><small>Это сравнительный архив относительной фазы, не самостоятельная геометрическая ВМТ.</small><button onClick={()=>run({type:'timingRecord',kind:'phase'})}>Записать CKP/CMP и эталон</button></div><div className="engine-cell"><b>Документированный контроль входа температуры</b><p>Отдельная проверка уже выполнена профильным постом. Останови просмотр, сними щупы и отключи питание, чтобы прочитать результат.</p><p data-testid="timing-input-report">{!active&&s.isolated&&!s.scopeWiring?.A&&!s.scopeWiring?.B&&!s.scopeWiring?.ref?f.tempInputReport.replace('возврат','сигнальная масса'):'Отчёт доступен при отключённой модели.'}</p><button onClick={()=>run({type:'timingRecord',kind:'input'})}>Записать независимый отчёт входа</button></div></section></>}
 <p className="tiny">Записи по желанию. Фазовая опора обслуживается на отдельном профильном посту.</p>
 {rows.length>0&&<div className="journal"><h3>Угловые записи</h3><ol>{rows.map((r,i)=><li key={i}><span>{timingRecordText(r)}</span><small>{r.afterRepair?'после':'до'} ремонта</small></li>)}</ol></div>}
 </section>
 <TimingInputPart state={s} run={run}/>
 {s.phase==='retest'&&<div className="card decision"><p data-testid="timing-issue-readiness">{hasRetest(s)?'Архивы A и B в норме. Можно выдать автомобиль.':'Включи архив и сравни цель, событие искры, независимую температуру и фазовую опору.'}</p><button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button><button className="secondary" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button></div>}
 <MentorGuidance/></>;
}
function TimingInputPart({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const removed=s.timingWork?.removed,remove=()=>run({type:'timingWork',action:'remove'});
 return <div className="card harness-card" data-testid="timing-input-part"><h3>Модельный вход температуры</h3><p>Работа с виртуальным низковольтным адаптером только при отключённом архиве и снятых щупах. Угол зажигания вручную не меняется.</p>
 <svg className="harness-route connector-graphic" viewBox="0 0 320 124" aria-label="Входной температурный модуль архива">
 <rect x="20" y="22" width="280" height="83" rx="8" fill="#2c4143" stroke="#8eaaa7"/>
 <path d="M38 64H132M185 64H280" stroke="#8eb1a0" strokeWidth="5"/>
 {removed?<rect x="132" y="43" width="54" height="42" fill="#13292c"/>:<g role="button" tabIndex={0} aria-label="Снять модельный вход температуры" data-testid="timing-remove-input" onClick={remove} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();remove();}}}><rect x="132" y="43" width="54" height="42" rx="5" fill="#b69c66" stroke="#e3c68a" strokeWidth="2"/><path d="M146 60H171M146 69H171" stroke="#435a55" strokeWidth="3"/><rect x="112" y="33" width="94" height="62" fill="transparent"/></g>}
 <text x="160" y="17" textAnchor="middle">Вход температуры</text></svg>
 {removed&&<div className="control-grid"><button data-testid="timing-install-new" onClick={()=>run({type:'timingWork',action:'replace'})}>Установить исправный вход</button><button onClick={()=>run({type:'timingWork',action:'reinstall'})}>Установить прежний вход</button></div>}
 </div>;
}
export function TimingReferencePost({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isTiming(s.variant))return null;
 const report=s.timingWork?.phaseReport,ready=s.isolated&&!s.lights&&!s.scopeWiring?.A&&!s.scopeWiring?.B&&!s.scopeWiring?.ref;
 return <div className="card controls" data-testid="timing-reference-post"><h3>Профильный пост фазовой опоры</h3><p>Здесь специалист проверяет независимую фазовую опору. Результат работы в игре — новый архив, без настройки УОЗ, вмешательства в двигатель или реальной распиновки.</p>
 <div className="control-grid"><button onClick={()=>run({type:'toggleLights'})}>{s.lights?'Остановить просмотр архива':'Включить просмотр архива'}</button><button onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание модели':'Отключить питание модели'}</button></div>
 {(s.scopeWiring?.A||s.scopeWiring?.B||s.scopeWiring?.ref)&&<button onClick={()=>run({type:'scopeClear'})}>Снять щупы осциллографа</button>}
 <p className="tiny">{ready?'Архив отключён. Профильный пост доступен.':'Останови архив, сними щупы и отключи питание перед передачей.'}</p>
 <button data-testid="timing-reference-dispatch" onClick={()=>run({type:'timingWork',action:'dispatch'})}>Передать фазовую опору профильному посту</button>
 {report&&report!=='none'&&<p data-testid="timing-reference-report" role="status">{report==='completed'?'Профильный пост: фазовая опора восстановлена. Новый архив доступен.':'Профильный пост: фазовая опора в норме. Температурный вход не изменён.'}</p>}
 </div>;
}
export default function TimingOrder({state:s}:{state:GameState;run?:(a:Action)=>void}){
 if(!isTiming(s.variant))return null;
 return <div className="card controls" data-testid="timing-summary"><h3>Угловой контроль</h3><p>Сравни архивные осциллограммы и независимую температуру у контрольного блока. Фазовая опора проверяется на отдельном профильном посту. Записи по желанию; реальный двигатель и калибровки не используются.</p><MentorGuidance state={s}/></div>;
}
