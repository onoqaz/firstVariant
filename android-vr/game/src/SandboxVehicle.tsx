import type {KeyboardEvent,ReactNode} from 'react';
import {useState} from 'react';
import LabMeter,{LabTerminal} from './LabMeter';
import {labMeterInitial} from './labMeter';
import {ContactWorkView} from './ContactInspection';
import {contactOpen} from './contactInspection';
import {IGNITION_COMPONENTS,type IgnitionTarget} from './ignitionWork';
import {text} from './data/texts';
import {SANDBOX,sandboxVehicleName,sandboxSnapshot,sandboxPointLabels,sandboxWireLabels,pumpState,feedState,feedDamaged,type SandboxState,type SandboxAction} from './sandboxVehicle';
const ignitionTargets=(['breaker','condenser','coil','rotor'] as const) satisfies readonly IgnitionTarget[];
const outputLabels={stopped:'Двигатель остановлен',blocked:'Пуск недоступен — цепь разомкнута',noCrank:'Стартер не проворачивает двигатель',cranking:'Стартер крутит, двигатель не запускается',running:'Двигатель работает'};
type View='overview'|'starting'|'ignition'|'fuel'|'mechanical'|'charging';
const systemNames={starting:'АКБ и стартер',ignition:'Зажигание',fuel:'Топливоподача',mechanical:'Механика двигателя',charging:'Генератор'};
function Hit({id,label,children,onClick}:{id:string;label:string;children:ReactNode;onClick:()=>void}){
 return <g role="button" tabIndex={0} aria-label={label} data-testid={id} className="lab-terminal" onClick={onClick} onKeyDown={(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onClick();}}}>{children}</g>;
}
export default function SandboxVehicle({state:s,onAction:go,close}:{state:SandboxState;onAction:(a:SandboxAction)=>void;close:()=>void}){
 const [view,setView]=useState<View>('overview'),model=sandboxSnapshot(s),b=s.battery,w=s.ignition,p=pumpState(s),feed=feedState(s);
 const safe=s.isolated&&!s.command,feedSafe=safe&&!s.meter.red&&!s.meter.black&&!s.meter.wire&&!w.first&&!w.second,heldMeter=s.meterHeld?s.meter:labMeterInitial();
 const ignitionReading={conducting:'Проводит',open:'OL · разрыв',unconnected:'— —','pair-missing':'Нет сигнала','pair-ok':'Сигнал есть'}[model.ignitionReading];
 const battery=(action:Extract<SandboxAction,{type:'battery'}>['action'])=>go({type:'battery',action});
 const ignition=(action:Extract<SandboxAction,{type:'ignition'}>['action'])=>go({type:'ignition',action});
 const pump=(action:Extract<SandboxAction,{type:'pump'}>['action'])=>go({type:'pump',action});
 const meter=(action:Extract<SandboxAction,{type:'meter'}>['action'])=>go({type:'meter',action});
 const select=(v:View)=>{setView(v);};
 return <section className="card sandbox-vehicle" data-testid="sandbox-vehicle">
  <span className="kicker">ЗАКАЗ КЛИЕНТА · {sandboxVehicleName()}</span>
  <h2 data-testid="sandbox-complaint">{text('text.sandbox.noStart.complaint')}</h2>
  <div className="task" role="status" data-testid="sandbox-engine" data-state={model.engine}><b>{outputLabels[model.engine]}</b></div>
  {s.done?<div className="success" data-testid="sandbox-done"><strong>{text('text.sandbox.complete')}</strong>{s.index+1<SANDBOX.cases.length?<button data-testid="sandbox-next" onClick={()=>{go({type:'next'});select('overview');}}>Следующий автомобиль</button>:<span>{text('text.sandbox.allDone')}</span>}</div>:<>
   <div className="control-grid sandbox-commands"><button data-testid="sandbox-start" aria-pressed={s.command} onClick={()=>go({type:'start'})}>{s.command?'Остановить':'Повернуть ключ: пуск'}</button><button data-testid="sandbox-power" aria-pressed={s.isolated} onClick={()=>go({type:'power'})}>{s.isolated?'Подключить питание':'Отключить питание'}</button></div>
   <svg className="sandbox-map scope-plot" viewBox="0 0 340 230" role="img" aria-label="Подкапотное пространство ВАЗ-2101, все зоны диагностики">
    <rect x="8" y="5" width="324" height="218" rx="13" fill="#293b3d" stroke="#7f9b97"/><rect x="21" y="18" width="298" height="192" rx="8" fill="#18282b" stroke="#516664"/>
    <Hit id="sandbox-zone-starting" label={systemNames.starting} onClick={()=>select('starting')}><rect x="24" y="22" width="130" height="155" rx="8" fill={view==='starting'?'#536c62':'#304748'} stroke="#9bada6"/><text x="89" y="35" textAnchor="middle">АКБ</text><rect x="36" y="64" width="107" height="36" rx="4" fill="#536262"/><text x="90" y="88" textAnchor="middle">12 В</text><rect x="37" y="115" width="103" height="22" rx="5" fill="#637574"/><text x="88" y="130" textAnchor="middle">Стартер</text><path d="M55 60V115M125 60V115" stroke="#b9a778" strokeWidth="2"/></Hit>
    <Hit id="sandbox-zone-ignition" label={systemNames.ignition} onClick={()=>select('ignition')}><rect x="173" y="22" width="139" height="76" rx="7" fill={view==='ignition'?'#536c62':'#304748'} stroke="#9bada6"/><circle cx="270" cy="58" r="20" fill="#7a5943"/><rect x="194" y="64" width="40" height="22" rx="5" fill="#667b75"/><text x="248" y="93" textAnchor="middle">Зажигание</text></Hit>
    <Hit id="sandbox-zone-charging" label={systemNames.charging} onClick={()=>select('charging')}><rect x="175" y="111" width="78" height="60" rx="7" fill={view==='charging'?'#536c62':'#304748'} stroke="#9bada6"/><circle cx="214" cy="132" r="16" fill="#83928a" stroke="#c3bd9c"/><text x="214" y="165" textAnchor="middle">Генератор</text></Hit>
    <Hit id="sandbox-zone-mechanical" label={systemNames.mechanical} onClick={()=>select('mechanical')}><rect x="260" y="111" width="52" height="60" rx="7" fill={view==='mechanical'?'#536c62':'#304748'} stroke="#9bada6"/>{[120,130,140,150].map(y=><rect key={y} x="271" y={y} width="30" height="6" rx="2" fill="#84948b"/>)}<text x="286" y="165" textAnchor="middle">Мотор</text></Hit>
    <Hit id="sandbox-zone-fuel" label={systemNames.fuel} onClick={()=>select('fuel')}><rect x="23" y="183" width="289" height="24" rx="5" fill={view==='fuel'?'#536c62':'#304748'} stroke="#9bada6"/><text x="167" y="199" textAnchor="middle">Карбюратор и топливоподача</text></Hit>
    {s.meterHeld&&s.meter.mode==='V'&&Object.entries(SANDBOX.nodes).map(([id,p])=><LabTerminal key={id} id={id} label={id==='batteryPlus'?'30':id==='batteryMinus'?'31':id==='starterPlus'?'+S':id==='starterMinus'?'−S':id==='coilFeed'?'15':id==='generatorPlus'?'B+':'31'} x={p.x} y={p.y} state={heldMeter} dispatch={meter}/>)}
    {s.meterHeld&&s.meter.mode==='clamp'&&<Hit id="sandbox-clamp-starter" label="Охватить один провод стартера" onClick={()=>meter({type:'clamp',wire:'starter'})}><ellipse cx="55" cy="105" rx="20" ry="12" fill="transparent" pointerEvents="all"/><ellipse cx="55" cy="105" rx="18" ry="8" stroke="#e4bb70" strokeWidth="4" fill="none" pointerEvents="none"/></Hit>}
    {!s.meterHeld&&<text x="170" y="219" textAnchor="middle" style={{fontSize:10}}>Выбирай узлы под капотом</text>}
   </svg>
   {s.meterHeld?<LabMeter state={s.meter} dispatch={meter} fixture={model.fixture} pointLabels={sandboxPointLabels} wireLabels={sandboxWireLabels} modes={['V','clamp','off']} onRecord={()=>go({type:'record'})} records={s.records} caption="ВАЗ-2101" showPoints={false}/>:<p className="tiny">Мультиметр можно взять в сумке.</p>}
   {view==='starting'&&<section className="card" data-testid="sandbox-starting"><h3>АКБ и пусковая цепь</h3><p>Подключение АКБ: {b.detached?'отсоединена':'подключена'}</p>
    {!b.detached?<button data-testid="sandbox-battery-detach" disabled={!safe} onClick={()=>battery({type:'detach'})}>Отсоединить АКБ</button>:<><div className="meter-probes"><span className="red">Зажим +: {b.red||'снят'}</span><span className="black">Зажим −: {b.black||'снят'}</span></div>
    <div className="control-grid"><button className={b.selected==='red'?'active-control':''} onClick={()=>battery({type:'select',lead:'red'})}>Красный зажим</button><button className={b.selected==='black'?'active-control':''} onClick={()=>battery({type:'select',lead:'black'})}>Чёрный зажим</button><button data-testid="sandbox-charger-plus" onClick={()=>battery({type:'connect',terminal:'plus'})}>Вывод +</button><button data-testid="sandbox-charger-minus" onClick={()=>battery({type:'connect',terminal:'minus'})}>Вывод −</button><button data-testid="sandbox-charger-cycle" onClick={()=>battery({type:'cycle'})}>Цикл зарядного устройства</button><button data-testid="sandbox-charger-remove-red" onClick={()=>battery({type:'remove',lead:'red'})}>Снять красный зажим</button><button data-testid="sandbox-charger-remove-black" onClick={()=>battery({type:'remove',lead:'black'})}>Снять чёрный зажим</button><button data-testid="sandbox-battery-reconnect" onClick={()=>battery({type:'reconnect'})}>Подсоединить АКБ</button></div></>}
    <h3>{text('text.sandbox.feedTitle')}</h3>
    <svg className="sandbox-map scope-plot" viewBox="0 0 340 82" aria-label="Силовой провод между АКБ и стартером">
     <rect x="3" y="3" width="334" height="76" rx="7" fill="#20343b" stroke="#617a7a"/>
     <rect x="16" y="21" width="63" height="40" rx="4" fill="#476269"/><text x="47" y="45" textAnchor="middle">АКБ +</text>
     <rect x="261" y="21" width="63" height="40" rx="4" fill="#476269"/><text x="292" y="45" textAnchor="middle">30</text>
     {contactOpen(feed.work)?<><path d="M79 41H133 M207 41H261" stroke="#b7875f" strokeWidth="7"/><text x="170" y="32" textAnchor="middle">Снят</text></>:<Hit id="sandbox-feed-detach" label="Отсоединить силовой провод стартера" onClick={()=>go({type:'detachFeed'})}><rect x="80" y="12" width="180" height="58" rx="6" fill="transparent" pointerEvents="all"/><path d="M79 41H261" stroke="#b7875f" strokeWidth="7"/><circle cx="96" cy="41" r="9" fill="#bba985"/><circle cx="244" cy="41" r="9" fill="#bba985"/><text x="170" y="27" textAnchor="middle">Силовой провод</text></Hit>}
    </svg>
    {contactOpen(feed.work)&&feed.work&&<ContactWorkView work={feed.work} fault="starterSupply" free safe={feedSafe} damaged={feedDamaged(s)} go={action=>go({type:'feed',action})}/>}
   </section>}
   {view==='ignition'&&<section className="card" data-testid="sandbox-ignition"><h3>Распределитель и катушка</h3><p>{s.command&&model.engine!=='noCrank'&&model.engine!=='blocked'?(model.spark?'Искра на виртуальном индикаторе присутствует.':'Виртуальный индикатор: искры нет.'):'Индикатор искры доступен при вращении двигателя.'}</p>
    {w.stage==='idle'&&<><button data-testid="sandbox-ignition-cap" disabled={!safe} onClick={()=>ignition({type:'cap'})}>{w.capOpen?'Установить крышку':'Снять крышку распределителя'}</button><div className="control-grid">{ignitionTargets.map(t=><button key={t} data-testid={'sandbox-ignition-remove-'+t} disabled={!safe||!w.capOpen&&t!=='coil'} onClick={()=>ignition({type:'remove',target:t})}>Снять: {IGNITION_COMPONENTS[t].label}</button>)}</div></>}
    {w.target&&<><b>{IGNITION_COMPONENTS[w.target].label}</b>{w.stage==='removed'?<><button onClick={()=>ignition({type:'inspect'})}>Осмотреть</button>{s.meterHeld&&<div className="meter"><div className="meter-top">Проверка снятой детали · Ω</div><div className="lcd" data-testid="sandbox-ignition-reading">{ignitionReading}</div><div className="control-grid"><button data-testid="sandbox-ignition-probe-a" onClick={()=>ignition({type:'probe',point:'a'})}>Вывод 1</button><button data-testid="sandbox-ignition-probe-b" onClick={()=>ignition({type:'probe',point:'b'})}>Вывод 2</button><button data-testid="sandbox-ignition-clear" onClick={()=>ignition({type:'clear'})}>Снять щупы</button></div>{w.target==='breaker'&&<button onClick={()=>ignition({type:'cam',mode:w.cam==='closed'?'open':'closed'})}>Изменить положение контактов</button>}</div>}<div className="control-grid"><button data-testid="sandbox-ignition-original" onClick={()=>ignition({type:'fit',part:'original'})}>Прежняя деталь</button><button data-testid="sandbox-ignition-replacement" onClick={()=>ignition({type:'fit',part:'replacement'})}>Совместимая новая деталь</button></div></>:<button data-testid="sandbox-ignition-install" onClick={()=>ignition({type:'install'})}>Установить деталь</button>}</>}
   </section>}
   {view==='fuel'&&<section className="card" data-testid="sandbox-fuel-service"><h3>{text('text.sandbox.pumpTitle')}</h3>
    <button data-testid="sandbox-fuel" onClick={()=>go({type:'fuel'})}>Наблюдать подачу</button>
    <svg className="sandbox-map scope-plot" viewBox="0 0 340 128" aria-label="Закрытый модельный узел бензонасоса">
     <rect x="10" y="8" width="320" height="110" rx="8" fill="#253b40" stroke="#577173"/><rect x="24" y="24" width="124" height="76" rx="7" fill="#385255" stroke="#819692"/><text x="86" y="111" textAnchor="middle">Посадочное место</text>
     {p.stage==='mounted'?<Hit id="sandbox-pump-remove" label="Снять модельный насос" onClick={()=>pump({type:'remove'})}><rect x="47" y="31" width="80" height="52" rx="12" fill="#81948d" stroke="#aebbb4" strokeWidth="2"/><circle cx="87" cy="57" r="17" fill="#53665f" stroke="#c2c9b7"/><text x="87" y="61" textAnchor="middle" fill="#e8ecdf">Насос</text></Hit>:<><rect x="47" y="31" width="80" height="52" rx="12" fill="none" stroke="#839d93" strokeDasharray="5 4"/><text x="87" y="61" textAnchor="middle">Снят</text>{p.candidate&&<Hit id="sandbox-pump-install" label="Установить выбранный модельный насос" onClick={()=>pump({type:'install'})}><rect x="190" y="31" width="116" height="55" rx="9" fill="#526e64" stroke="#b1c5b8"/><text x="248" y="54" textAnchor="middle">Установить</text><text x="248" y="71" textAnchor="middle">узел</text></Hit>}</>}
    </svg>
    {p.stage==='removed'&&<><button data-testid="sandbox-pump-inspect" onClick={()=>pump({type:'inspect'})}>Осмотреть снятый узел</button><div className="control-grid"><button data-testid="sandbox-pump-original" aria-pressed={p.candidate==='original'} className={p.candidate==='original'?'active-control':''} onClick={()=>pump({type:'select',part:'original'})}>Прежний узел</button><button data-testid="sandbox-pump-replacement" aria-pressed={p.candidate==='replacement'} className={p.candidate==='replacement'?'active-control':''} onClick={()=>pump({type:'select',part:'replacement'})}>Совместимый новый узел</button></div></>}
    <p className="tiny">{text('text.sandbox.pumpGuard')}</p>
   </section>}
   {view==='mechanical'&&<section className="card"><h3>Механика двигателя</h3><p>Можно сравнить условные импульсы компрессии при вращении двигателя.</p><button data-testid="sandbox-compression" onClick={()=>go({type:'compression'})}>Наблюдать компрессию</button></section>}
   {view==='charging'&&<section className="card"><h3>Генератор</h3><p>Измерь напряжение B+ и АКБ в выбранном режиме. Зарядка возможна при работающем двигателе.</p></section>}
   <div className="control-grid"><button data-testid="sandbox-retry" onClick={()=>{go({type:'retry'});select('overview');}}>Повторить заказ</button><button data-testid="sandbox-finish" className="primary" onClick={()=>go({type:'finish'})}>Выдать автомобиль</button></div>
  </>}
  <div className="message" role="status" data-testid="sandbox-message">{s.message}</div><button className="secondary" data-testid="sandbox-close" onClick={close}>Вернуться во двор</button>
 </section>;
}
