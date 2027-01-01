import {RELAY_SERVICE} from './relayWork';
import {isRelayCase,isSleepCase,type GameState} from './model';
import {freePhysicalWorkflow} from './orderWorkflow';
import {SLEEP_BRANCHES,SLEEP_LABELS,FUSE_R} from './sleepModel';
import {SLEEP_POINTS} from './instrument';
// Reference-only component drawings belong to the current order schematic.
// Do not attach actions, instrument picks or physical service controls here.
function RelaySocketReference(){
 const points=Object.entries(RELAY_SERVICE.probes);
 return <>
  <h3>Колодка реле K1</h3>
  <svg className="harness-route" viewBox="0 0 340 142" role="img" aria-label="Колодка реле K1, вид в игре" data-testid="relay-socket-reference">
   <rect x="7" y="7" width="326" height="128" rx="9" fill="#172a30" stroke="#657e82"/>
   {points.map(([id,point])=>{const x=point.position[0]<-.8?88:252,y=point.position[1]>1.45?43:101;return <g key={id} data-terminal={id}>
    <rect x={x-64} y={y-20} width="128" height="43" rx="6" fill="#34494d" stroke="#819f9d"/>
    <rect x={x-6} y={y-13} width="12" height="15" rx="2" fill="#16252b" stroke="#c2ad73"/>
    <text x={x} y={y+16} fontSize="11" textAnchor="middle" fill="#e5e8db">{point.label}</text>
   </g>;})}
  </svg>
  <p className="tiny">Вид в игре. 30–87 — силовая цепь, 86–85 — управление. Щупы и работа с деталью под капотом.</p>
  <h3>Где искать детали</h3>
  <svg className="harness-route" viewBox="0 0 340 190" role="img" aria-label="Расположение K1 и S1 под капотом, вид сверху" data-testid="relay-location-reference">
   <rect x="12" y="6" width="316" height="178" rx="10" fill="#172a30" stroke="#657e82"/>
   <rect x="28" y="15" width="284" height="141" rx="12" fill="#263b40" stroke="#839b98"/>
   <path d="M28 32H312M28 146H312" stroke="#738e88" strokeWidth="2"/><rect x="134" y="55" width="70" height="71" rx="8" fill="#3b4b50" stroke="#798c8a"/><text x="169" y="93" textAnchor="middle" fontSize="12" fill="#c6d4ca">Мотор</text>
   {Object.entries(RELAY_SERVICE.targets).map(([id,t])=>{const x=170+t.position[0]*90,y=80+t.position[2]*75;return <g key={id} data-world-target={id}><circle cx={x} cy={y} r="7" fill="#86c7c0" stroke="#e1e8ce" strokeWidth="1.5"/><path d={`M${x+8} ${y}H${x+16}`} stroke="#a2c5bb"/><text x={x+19} y={y+4} fontSize="11" fill="#eef1df">{id==='K1'?'K1 · реле':'S1 · фишка'}</text></g>;})}
   <path d="M166 163V176L160 170M166 176L172 170" fill="none" stroke="#d7b971" strokeWidth="2"/><text x="182" y="173" fill="#e4eadf" fontSize="11">перед машины</text>
  </svg>
  <p className="tiny">Вид сверху, перед машины снизу. Бирюзовые таблички в мире открывают сами детали. Не заводская схема расположения.</p>
 </>;
}
function SleepCircuitReference(){
 // Parallel loads share supply and mass. No game-state fields or fault
 // condition enter this reference. Labels and resistances are canonical.
 return <>
  <h3>Питание защищённых ветвей</h3>
  <svg className="harness-route wiring-diagram" viewBox="0 0 340 258" role="img" aria-label="Три параллельные защищённые ветви от АКБ" data-testid="sleep-circuit-reference">
   <rect x="5" y="5" width="330" height="248" rx="9" fill="#172a30" stroke="#657e82"/>
   <text x="18" y="24" fontSize="12" fill="#e4eadf">АКБ + (30)</text>
   <path d="M56 39H284M56 218H284" stroke="#a5c2b7" strokeWidth="2.5" fill="none"/>
   {SLEEP_BRANCHES.map((branch,i)=>{const x=56+i*114,[fuse,load]=SLEEP_LABELS[branch].split(' · '),[input,output]=SLEEP_POINTS[branch];return <g key={branch} data-branch={branch}>
    <path d={`M${x} 39V77M${x} 112V152M${x} 187V218`} stroke="#a5c2b7" strokeWidth="2.5" fill="none"/>
    <circle cx={x} cy="39" r="3" fill="#c8dcd2"/><circle cx={x} cy="218" r="3" fill="#c8dcd2"/>
    <rect x={x-28} y="77" width="56" height="35" rx="4" fill="#2c4548" stroke="#d7b971" strokeWidth="1.5"/>
    <text x={x} y="99" textAnchor="middle" fontSize="13" fill="#e4eadf">{fuse}</text>
    <circle cx={x} cy="65" r="5" fill="#d7b971" data-point={input}/><circle cx={x} cy="125" r="5" fill="#d7b971" data-point={output}/>
    <text x={x+10} y="68" fontSize="10" fill="#c8dcd2">вход</text><text x={x+10} y="128" fontSize="10" fill="#c8dcd2">выход</text>
    <rect x={x-43} y="152" width="86" height="35" rx="5" fill="#34494d" stroke="#819f9d"/>
    <text x={x} y="174" textAnchor="middle" fontSize="12" fill="#e4eadf">{load}</text>
   </g>;})}
   <text x="18" y="242" fontSize="12" fill="#e4eadf">АКБ − (31)</text>
  </svg>
  <p className="tiny">Точки до и после каждого предохранителя — для замера падения напряжения; общий ток измеряется клещами на одном проводе АКБ.</p>
  <h3>Сопротивления предохранителей модели</h3>
  <dl className="tiny">{SLEEP_BRANCHES.map(branch=><div className="tune-line" key={branch}><dt>{SLEEP_LABELS[branch]}</dt><dd data-testid={'sleep-reference-resistance-'+branch}>{FUSE_R[branch].toFixed(3)} Ом</dd></div>)}</dl>
  <p className="tiny">Расчётный ток (мА) = мВ / Ом. Значения относятся к этой модели, не таблице реальных предохранителей.</p>
 </>;
}
const references=[{id:'relay-k1',matches:(s:GameState)=>isRelayCase(s.variant),Drawing:RelaySocketReference},{id:'sleep-branches',matches:(s:GameState)=>isSleepCase(s.variant)&&freePhysicalWorkflow(s),Drawing:SleepCircuitReference}];
export function OrderComponentReferences({state}:{state:GameState}){
 const visible=references.filter(ref=>ref.matches(state));
 return visible.length?<section data-testid="order-component-references" aria-label="Справочные схемы деталей">{visible.map(({id,Drawing})=><section key={id} data-component-reference={id}><Drawing/></section>)}</section>:null;
}
