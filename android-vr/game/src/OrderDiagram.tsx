import {NtcDiagram} from './NtcOrder';
import {isNtc} from './ntcModel';
import MeterPanel from './MeterPanel';
import {SensorDiagram} from './SensorOrder';
import {POINTS,voltage,isStarterCase,isRelayCase,isMixtureCase,isSignalCase,isSleepCase,isChargeCase,isBodyCase,isSensorCase,type GameState,type Point,type Action} from './model';
type Node={point:Point;x:number;y:number};
export default function OrderDiagram({state:s,run,onBack}:{state:GameState;run:(a:Action)=>void;onBack:()=>void}){
 const starter=isStarterCase(s.variant),relay=isRelayCase(s.variant);
 const available=!isMixtureCase(s.variant)&&!isSignalCase(s.variant)&&!isSleepCase(s.variant)&&!isChargeCase(s.variant)&&!isBodyCase(s.variant)&&!isSensorCase(s.variant)&&!isNtc(s.variant);
 let nodes:Node[]=starter?[{point:'batteryPlus',x:25,y:15},{point:'starterPlus',x:25,y:75},{point:'starterMinus',x:25,y:135},{point:'batteryMinus',x:25,y:195}]:relay?[{point:'batteryPlus',x:15,y:10},{point:'fuseIn',x:15,y:51},{point:'fuseOut',x:15,y:92},{point:'relayIn',x:15,y:133},{point:'relayOut',x:15,y:174},{point:'lampPlus',x:15,y:215},{point:'lampMinus',x:15,y:256},{point:'batteryMinus',x:15,y:297},{point:'relayCoil',x:185,y:154}]:[{point:'batteryPlus',x:25,y:10},{point:'fuseIn',x:25,y:55},{point:'fuseOut',x:25,y:100},{point:'lampPlus',x:25,y:145},{point:'lampMinus',x:25,y:190},{point:'batteryMinus',x:25,y:235}];
 const main=relay?nodes.slice(0,-1):nodes;
 const display=s.tool&&s.mode==='V'&&s.red&&s.black?voltage(s,s.red,s.black).toFixed(2):'— —';
 return <div className="card order-schematic"><span className="kicker">М10 · СХЕМА ТЕКУЩЕГО ЗАКАЗА</span><h2>Электрическая цепь</h2>
 {isNtc(s.variant)?<><NtcDiagram state={s} run={run}/><p>Подтяжка ЭБУ и NTC образуют делитель. Сравни вход и возврат относительно опорной массы; сопротивление NTC измеряй отдельно после изоляции.</p><MeterPanel state={s} run={run}/></>:isSensorCase(s.variant)?<><SensorDiagram/><p>Две сигнальные ветви получают общую опору; сравни показания источника, опоры, массы и входов.</p><MeterPanel state={s} run={run}/></>:!available?<><p>Выбери физические точки на схеме; те же клеммы доступны в 3D.</p>{(isSleepCase(s.variant)||isChargeCase(s.variant)||isBodyCase(s.variant))&&<MeterPanel state={s} run={run}/>}</>:<>
 <p>Выбирай точки на схеме как щупы мультиметра. Это та же цепь, что в 3D, скрытая неисправность не выделяется.</p>{relay&&<p>В этой машине выключатель S1 создаёт команду, обмотка реле её получает. Возврат обмотки — к АКБ −. Пунктир обозначает механическое действие реле, а не электрический провод.</p>}
 <svg className="scope-plot wiring-diagram" viewBox={relay?'0 0 340 338':'0 0 340 278'} role="img" aria-label="Схема измерительных точек текущего заказа">
 {main.slice(1).map((n,i)=><line key={n.point} x1={main[i].x+75} y1={main[i].y+29} x2={n.x+75} y2={n.y} stroke="#8eaaa2"/>)}
 {relay&&<g aria-label="Цепь управления реле K1">
  <path d="M165 24H260V48 M260 83V154 M260 183V199 M260 232V311H165" stroke="#8eaaa2" strokeWidth="2" fill="none"/>
  <g data-testid="relay-command-source"><rect x="185" y="48" width="150" height="35" rx="4" fill="#344f52" stroke="#9ebcaa"/><text x="260" y="61" textAnchor="middle">Выключатель S1</text><text x="260" y="75" textAnchor="middle">источник команды</text></g>
  <path d="M260 199 l-7 5 14 6 -14 6 14 6 -7 5 v5" stroke="#88c3bc" strokeWidth="2" fill="none"/>
  <text x="269" y="199" textAnchor="start" fontSize="9">Обмотка K1</text>
  <path d="M165 168H176V215H245" stroke="#acb9ae" strokeDasharray="4 3" fill="none"/>
  <text x="252" y="253" textAnchor="end" fontSize="9">возврат к АКБ −</text>
  <text x="260" y="112" textAnchor="middle" fontSize="9">цепь управления</text>
 </g>}
 {nodes.map(n=><g key={n.point} role="button" tabIndex={0} aria-label={'Схема: '+POINTS[n.point]} onClick={()=>run({type:'probe',point:n.point})} onKeyDown={ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();run({type:'probe',point:n.point});}}}><rect x={n.x} y={n.y} width="150" height="29" rx="4" fill={s.red===n.point?'#854747':s.black===n.point?'#53626a':'#304749'} stroke={s.red===n.point?'#ef9284':'#95b3a8'}/>{n.point==='relayCoil'?<text x={n.x+75} y={n.y+12} textAnchor="middle"><tspan x={n.x+75}>Вывод обмотки реле K1</tspan><tspan x={n.x+75} dy="11">со стороны S1</tspan></text>:n.point==='relayIn'||n.point==='relayOut'?<text x={n.x+75} y={n.y+12} textAnchor="middle"><tspan x={n.x+75}>{n.point==='relayIn'?'Вход':'Выход'} силового</tspan><tspan x={n.x+75} dy="11">контакта K1</tspan></text>:<text x={n.x+75} y={n.y+18} textAnchor="middle">{POINTS[n.point]}</text>}</g>)}</svg>
 <div className="control-grid"><button onClick={()=>run({type:s.tool?'returnTool':'takeTool'})}>{s.tool?'Вернуть прибор':'Взять прибор'}</button><button onClick={()=>run({type:'clearProbes'})}>Снять щупы со схемы</button></div>
 <div className="lcd" data-testid="schematic-meter">{display}<small> В</small></div>
 <p>{s.red?'Красный: '+POINTS[s.red]:'Красный щуп не выбран'}<br/>{s.black?'Чёрный: '+POINTS[s.black]:'Чёрный щуп не выбран'}</p>
 <button className="primary" onClick={()=>run({type:'measure'})}>Записать показание со схемы</button></>}
 <button className="secondary" onClick={onBack}>Вернуться к заказу</button></div>;
}
