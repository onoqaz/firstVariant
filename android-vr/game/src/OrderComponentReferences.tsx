import {RELAY_SERVICE} from './relayWork';
import {isRelayCase,type GameState} from './model';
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
 </>;
}
const references=[{id:'relay-k1',matches:(s:GameState)=>isRelayCase(s.variant),Drawing:RelaySocketReference}];
export function OrderComponentReferences({state}:{state:GameState}){
 const visible=references.filter(ref=>ref.matches(state));
 return visible.length?<section data-testid="order-component-references" aria-label="Справочные схемы деталей">{visible.map(({id,Drawing})=><section key={id} data-component-reference={id}><Drawing/></section>)}</section>:null;
}
