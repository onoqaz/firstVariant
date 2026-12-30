import {ShortWorkPanel} from './ShortWorkPanel';
import {isTiming} from './engineEvidenceModel';
import {TrimSupplyDiagram} from './TrimOrder';
import {NtcDiagram} from './NtcOrder';
import {isNtc} from './ntcModel';
import MeterPanel from './MeterPanel';
import {SensorDiagram} from './SensorOrder';
import {POINTS,voltage,isStarterCase,isRelayCase,isMixtureCase,isSignalCase,isSleepCase,isChargeCase,isBodyCase,isSensorCase,type GameState,type Point,type Action} from './model';
type Node={point:Point;x:number;y:number};
export default function OrderDiagram({state:s,run,onBack,onReference}:{state:GameState;run:(a:Action)=>void;onBack:()=>void;onReference:()=>void}){
 const starter=isStarterCase(s.variant),relay=isRelayCase(s.variant);
 const available=!isTiming(s.variant)&&!isMixtureCase(s.variant)&&!isSignalCase(s.variant)&&!isSleepCase(s.variant)&&!isChargeCase(s.variant)&&!isBodyCase(s.variant)&&!isSensorCase(s.variant)&&!isNtc(s.variant);
 let nodes:Node[]=starter?[{point:'batteryPlus',x:25,y:15},{point:'starterPlus',x:25,y:75},{point:'starterMinus',x:25,y:135},{point:'batteryMinus',x:25,y:195}]:relay?[{point:'batteryPlus',x:15,y:10},{point:'fuseIn',x:15,y:51},{point:'fuseOut',x:15,y:92},{point:'relayIn',x:15,y:133},{point:'relayOut',x:15,y:188},{point:'lampPlus',x:15,y:229},{point:'lampMinus',x:15,y:270},{point:'batteryMinus',x:15,y:311},{point:'relayCoil',x:185,y:140},{point:'relayReturn',x:185,y:223}]:[{point:'batteryPlus',x:25,y:10},{point:'fuseIn',x:25,y:55},{point:'fuseOut',x:25,y:100},{point:'lampPlus',x:25,y:145},{point:'lampMinus',x:25,y:190},{point:'batteryMinus',x:25,y:235}];
 const main=relay?nodes.slice(0,-2):nodes;
 const display=s.tool&&s.mode==='V'&&s.red&&s.black?voltage(s,s.red,s.black).toFixed(2):'— —';
 return <div className="card order-schematic"><span className="kicker">М10 · СХЕМА ТЕКУЩЕГО ЗАКАЗА</span><h2>Электрическая цепь</h2>
 {isTiming(s.variant)?<><p>Два независимых низковольтных адаптера архива: метка ВМТ сжатия цилиндра 1 и датчик события искры. Подключения и временные курсоры находятся в панели осциллографа заказа.</p><svg className="scope-plot" viewBox="0 0 320 120" role="img" aria-label="Независимые адаптеры момента искры"><g fill="none" stroke="#a7c3bc" strokeWidth="2"><rect x="12" y="14" width="128" height="36" rx="5"/><rect x="180" y="14" width="128" height="36" rx="5"/><path d="M76 50v26h-16m184-26v26h16M160 90v12m-12 0h24m-18 6h12"/></g><text x="76" y="28" textAnchor="middle">ВМТ сжатия</text><text x="76" y="43" textAnchor="middle">цилиндр 1</text><text x="244" y="28" textAnchor="middle">Событие искры</text><text x="244" y="43" textAnchor="middle">без ВВ контакта</text><text x="160" y="84" textAnchor="middle">Общая опора</text></svg></>:isMixtureCase(s.variant)&&s.trim?<><TrimSupplyDiagram state={s} run={run}/><p>Измерения питающей ветви в выбранном режиме A/B.</p><MeterPanel state={s} run={run}/></>:isNtc(s.variant)?<><NtcDiagram state={s}/><p>Подтяжка ЭБУ и NTC образуют делитель. Сравни источник, вход и возврат по отдельности с опорной массой; сопротивление NTC измеряй после изоляции. Рабочий крупный план открывается у контрольного адаптера ECT под капотом.</p></>:isSensorCase(s.variant)?<><SensorDiagram state={s} run={run}/><p>Две сигнальные ветви получают общую опору; сравни показания источника, опоры, массы и входов.</p><MeterPanel state={s} run={run}/></>:!available?<><p>Выбери физические точки на схеме; те же клеммы доступны в 3D.</p>{(isSleepCase(s.variant)||isChargeCase(s.variant)||isBodyCase(s.variant))&&<MeterPanel state={s} run={run}/>}</>:<>
 <p>Выбирай точки на схеме как щупы мультиметра. Это та же цепь, что в 3D, скрытая неисправность не выделяется.</p>{relay&&<p>В этой машине выключатель S1 создаёт команду, обмотка реле её получает. 86 — вход от S1, 85 — возврат обмотки к 31 (АКБ −). Пунктир обозначает механическое действие реле, а не электрический провод.</p>}
 <svg className="scope-plot wiring-diagram" viewBox={relay?'0 0 340 352':'0 0 340 278'} role="img" aria-label="Схема измерительных точек текущего заказа">
 {main.slice(1).map((n,i)=>relay&&n.point==='relayOut'?<g key={n.point} stroke="#e3c882" fill="none" strokeWidth="2"><path d="M90 162V165L105 178 M90 183V188"/><circle cx="90" cy="165" r="2.5"/><circle cx="90" cy="183" r="2.5"/></g>:<line key={n.point} x1={main[i].x+75} y1={main[i].y+29} x2={n.x+75} y2={n.y} stroke="#8eaaa2"/>)}
 {relay&&<g aria-label="Цепь управления реле K1">
  <path d="M165 24H260V48 M260 83V140 M260 169V182 M260 211V223 M260 252V325H165" stroke="#8eaaa2" strokeWidth="2" fill="none"/>
  <g data-testid="relay-command-source"><rect x="185" y="48" width="150" height="35" rx="4" fill="#344f52" stroke="#9ebcaa"/><text x="260" y="61" textAnchor="middle">Выключатель S1</text><text x="260" y="75" textAnchor="middle">источник команды</text></g>
  <path d="M260 182 l-7 5 14 5 -14 5 14 5 -7 5 v4" stroke="#88c3bc" strokeWidth="2" fill="none"/>
  <text x="271" y="181" textAnchor="start" fontSize="9">Обмотка K1</text>
  <path d="M110 176H176V196H245" stroke="#acb9ae" strokeDasharray="4 3" fill="none"/>
  <text x="252" y="270" textAnchor="end" fontSize="9">возврат к 31</text>
  <text x="260" y="112" textAnchor="middle" fontSize="9">цепь управления</text>
 </g>}
 {nodes.map(n=><g key={n.point} data-testid={'schematic-point-'+n.point} role="button" tabIndex={0} aria-label={'Схема: '+POINTS[n.point]} onClick={()=>run({type:'probe',point:n.point})} onKeyDown={ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();run({type:'probe',point:n.point});}}}><rect x={n.x} y={n.y} width="150" height="29" rx="4" fill={s.red===n.point?'#854747':s.black===n.point?'#53626a':'#304749'} stroke={s.red===n.point?'#ef9284':'#95b3a8'}/>{n.point==='relayCoil'||n.point==='relayReturn'?<text x={n.x+75} y={n.y+12} textAnchor="middle"><tspan x={n.x+75}>{n.point==='relayCoil'?'K1/86 · обмотка':'K1/85 · обмотка'}</tspan><tspan x={n.x+75} dy="11">{n.point==='relayCoil'?'от S1':'возврат к 31'}</tspan></text>:n.point==='relayIn'||n.point==='relayOut'?<text x={n.x+75} y={n.y+12} textAnchor="middle"><tspan x={n.x+75}>{n.point==='relayIn'?'K1/30 · вход':'K1/87 · выход'}</tspan><tspan x={n.x+75} dy="11">силовой контакт</tspan></text>:n.point==='lampMinus'?<text x={n.x+75} y={n.y+12} textAnchor="middle"><tspan x={n.x+75}>Масса правой фары</tspan><tspan x={n.x+75} dy="11">31</tspan></text>:<text x={n.x+75} y={n.y+18} textAnchor="middle">{POINTS[n.point]}</text>}</g>)}</svg>
 <div className="control-grid"><button onClick={()=>run({type:s.tool?'returnTool':'takeTool'})}>{s.tool?'Вернуть прибор':'Взять прибор'}</button><button onClick={()=>run({type:'clearProbes'})}>Снять щупы со схемы</button></div>
 <div className="lcd" data-testid="schematic-meter">{display}<small> В</small></div>
 <p>{s.red?'Красный: '+POINTS[s.red]:'Красный щуп не выбран'}<br/>{s.black?'Чёрный: '+POINTS[s.black]:'Чёрный щуп не выбран'}</p>
 <button className="primary" onClick={()=>run({type:'measure'})}>Записать показание со схемы</button></>}
 {s.shortWork&&(s.phase==='diagnose'||s.phase==='repair')&&<ShortWorkPanel state={s} run={run} viewOnly/>}
 <button className="secondary" onClick={onReference}>Справочник клемм · КПК</button><button className="secondary" onClick={onBack}>Вернуться к заказу</button></div>;
}
