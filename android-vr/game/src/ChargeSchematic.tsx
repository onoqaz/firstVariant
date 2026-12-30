import {POINTS,type Action,type GameState,type Point} from './model';
// One simplified topology, used read-only in the order scheme and with the
// existing two-probe reducer at the actual alternator. No fault is highlighted.
const anchors=[{id:'generatorPlus',x:76,y:65,label:'B+'},{id:'batteryPlus',x:244,y:65,label:'+'},{id:'generatorCase',x:76,y:178,label:'31 · корпус'},{id:'batteryMinus',x:244,y:178,label:'− · 31'}] as const;
export default function ChargeSchematic({state:s,run}:{state:GameState;run?:(a:Action)=>void}){
 const active=!!run&&s.tool&&s.mode!=='off'&&s.phase!=='repair';
 const pick=(point:Point)=>{if(active)run?.({type:'probe',point});};
 return <svg className="scope-plot wiring-diagram charge-schematic" data-testid="charge-schematic" viewBox="0 0 320 226" role="group" aria-label="Система зарядки, АКБ и генератор">
  <rect x="12" y="8" width="128" height="204" rx="9" fill="#263b43" stroke="#78949a"/><rect x="180" y="8" width="128" height="204" rx="9" fill="#263b43" stroke="#78949a"/>
  <text x="76" y="27" textAnchor="middle">Генератор</text><text x="244" y="27" textAnchor="middle">АКБ</text>
  <path d="M76 65V94M76 140v38M244 65v33m0 43v37M76 65H134M154 65H244M76 178H244" stroke="#a6b9b3" strokeWidth="2" fill="none"/>
  <rect x="134" y="60" width="20" height="10" rx="2" fill="#675b40" stroke="#cfb377"/><text x="144" y="54" textAnchor="middle">линия</text>
  <circle cx="76" cy="117" r="23" fill="#192d33" stroke="#adc0b8" strokeWidth="2"/><path d="M61 117q7 -12 15 0t15 0" fill="none" stroke="#aec9bf" strokeWidth="2"/>
  <path d="M224 103h40m-31 8h22m-31 12h40m-31 8h22" stroke="#adc0b8" strokeWidth="2"/>
  <path d="M160 65v32m0 41v40" stroke="#a6b9b3" fill="none" strokeWidth="2"/><rect x="149" y="97" width="22" height="41" rx="3" fill="#675b40" stroke="#cfb377"/><text x="160" y="120" textAnchor="middle">R</text>
  <text x="160" y="222" textAnchor="middle">Условная цепь питания и нагрузки</text>
  {anchors.map(({id,x,y,label})=>{const red=!!run&&s.red===id,black=!!run&&s.black===id;return <g key={id} role={run?'button':undefined} tabIndex={run&&active?0:undefined} aria-label={run?POINTS[id]:undefined} aria-disabled={run?!active:undefined} data-testid={run?'point-'+id:undefined} onClick={run?()=>pick(id):undefined} onKeyDown={run?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(id);}}:undefined} style={{cursor:active?'pointer':'default',touchAction:'manipulation'}}>
   <rect x={x-43} y={y-22} width="86" height="44" rx="6" stroke={red?'#ff8f7b':black?'#aabae3':'#849f9d'} strokeWidth={red||black?3:1.5} fill={red?'#784238':black?'#3e4869':'#20363c'}/><text x={x} y={y+4} textAnchor="middle">{red?'● ':black?'● ':''}{label}</text>
  </g>;})}
 </svg>;
}
