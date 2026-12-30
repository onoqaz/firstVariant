import {useRef,useState} from 'react';
import {POINTS,type ClassicPoint,type GameState} from './model';
import './PowerCircuitDiagram.css';

type Kind='light'|'starter'|'relay';
type Terminal={point:ClassicPoint;y:number;title:string;detail:string;side?:'command'};
type Layout={width:number;height:number;bus:number;cardX:number;cardWidth:number;nodes:Terminal[]};
const supply=(y:number):Terminal=>({point:'batteryPlus',y,title:'АКБ + · 30',detail:'Питание'});
const ground=(y:number):Terminal=>({point:'batteryMinus',y,title:'АКБ − · 31',detail:'Масса'});
const fuseIn=(y:number):Terminal=>({point:'fuseIn',y,title:'F1 · вход',detail:'Предохранитель'});
const fuseOut=(y:number):Terminal=>({point:'fuseOut',y,title:'F1 · выход',detail:'После защиты'});
const lampIn=(y:number):Terminal=>({point:'lampPlus',y,title:'Правая фара +',detail:'Питание нагрузки'});
const lampOut=(y:number):Terminal=>({point:'lampMinus',y,title:'Масса фары · 31',detail:'Правая фара'});
const layouts:Record<Kind,Layout>={
 light:{width:320,height:352,bus:58,cardX:80,cardWidth:224,nodes:[supply(30),fuseIn(86),fuseOut(144),lampIn(203),lampOut(271),ground(326)]},
 starter:{width:320,height:292,bus:58,cardX:80,cardWidth:224,nodes:[supply(30),{point:'starterPlus',y:94,title:'Стартер + · 30',detail:'Силовой вывод'},{point:'starterMinus',y:188,title:'Масса двигателя · 31',detail:'Минусовая цепь стартера'},ground(258)]},
 relay:{width:480,height:476,bus:60,cardX:82,cardWidth:154,nodes:[
  supply(34),fuseIn(84),fuseOut(138),{point:'relayIn',y:190,title:'K1/30 · вход',detail:'Силовой контакт'},{point:'relayOut',y:264,title:'K1/87 · выход',detail:'К нагрузке'},
  lampIn(316),lampOut(382),ground(438),
  {point:'relayCoil',y:190,title:'K1/86 · обмотка',detail:'От выключателя S1',side:'command'},
  {point:'relayReturn',y:264,title:'K1/85 · обмотка',detail:'Масса (31)',side:'command'}
 ]}
};

// These symbols convey the electrical topology of the fictional model, not
// a hidden fault or instantaneous switch/relay state. Terminals retain the
// existing reducer IDs, meter sequence and current measurement conditions.
function Wire({d}:{d:string}){return <path d={d} className="power-wire" fill="none"/>;}
function Battery({x,start,end}:{x:number;start:number;end:number}){
 const mid=(start+end)/2;
 return <g aria-hidden="true" className="power-symbol"><Wire d={`M${x} ${start}H21V${mid-8} M21 ${mid+8}V${end}H${x}`}/><path d={`M8 ${mid-8}H34 M14 ${mid+8}H28`} className="power-symbol-line"/><text x="38" y={mid-4} textAnchor="middle">+</text><text x="38" y={mid+12} textAnchor="middle">−</text></g>;
}
function Fuse({x,start,end}:{x:number;start:number;end:number}){
 const mid=(start+end)/2;
 return <g aria-hidden="true" className="power-symbol"><Wire d={`M${x} ${start}V${mid-11} M${x} ${mid+11}V${end}`}/><rect x={x-8} y={mid-11} width="16" height="22" rx="1" className="power-symbol-body"/><path d={`M${x} ${mid-11}V${mid+11}`} className="power-symbol-line"/></g>;
}
function Lamp({x,start,end}:{x:number;start:number;end:number}){
 const mid=(start+end)/2;
 return <g aria-hidden="true" className="power-symbol"><Wire d={`M${x} ${start}V${mid-12} M${x} ${mid+12}V${end}`}/><circle cx={x} cy={mid} r="12" className="power-symbol-body"/><path d={`M${x-8} ${mid-8}l16 16 M${x+8} ${mid-8}l-16 16`} className="power-symbol-line"/></g>;
}
function Motor({x,start,end}:{x:number;start:number;end:number}){
 const mid=(start+end)/2;
 return <g aria-hidden="true" className="power-symbol"><Wire d={`M${x} ${start}V${mid-15} M${x} ${mid+15}V${end}`}/><circle cx={x} cy={mid} r="15" className="power-symbol-body"/><text x={x} y={mid+4} textAnchor="middle">M</text></g>;
}
function RelayPower(){
 return <>
  <Battery x={60} start={34} end={438}/>
  <Wire d="M60 34V84"/><Fuse x={60} start={84} end={138}/><Wire d="M60 138V190"/>
  <g aria-hidden="true" className="power-symbol"><Wire d="M60 190V210 M60 241V264"/><circle cx="60" cy="210" r="3" className="power-contact"/><circle cx="60" cy="241" r="3" className="power-contact"/><path d="M60 210L75 237" className="power-symbol-line"/></g>
  <Wire d="M60 264V316"/><Lamp x={60} start={316} end={382}/><Wire d="M60 382V438"/>
  <g data-electrical-branch="command" aria-label="Электрическая цепь управления реле K1">
   <Wire d="M60 34V9H268V69 M268 97V190"/>
   <g data-testid="relay-command-source"><rect x="289" y="57" width="178" height="44" rx="5" className="power-command-card"/><text x="299" y="75" className="terminal-title">Выключатель S1</text><text x="299" y="91" className="terminal-detail">Источник команды</text></g>
   <path d="M268 69L282 93" className="power-symbol-line"/><circle cx="268" cy="69" r="3" className="power-contact"/><circle cx="268" cy="97" r="3" className="power-contact"/>
   <Wire d="M268 190V212 M268 242V264 M268 264V465H60V438"/>
   <rect x="259" y="212" width="18" height="30" rx="1" className="power-symbol-body"/>
   <circle cx="60" cy="34" r="3.4" className="power-junction"/><circle cx="60" cy="438" r="3.4" className="power-junction"/>
  </g>
  <g aria-label="Механическая связь реле K1" data-mechanical-link="K1"><path d="M78 227H259" className="power-link" fill="none"/><text x="168" y="220" textAnchor="middle" className="terminal-detail">Механическая связь K1</text></g>
 </>;
}
function DiagramWires({kind}:{kind:Kind}){
 if(kind==='relay')return <RelayPower/>;
 if(kind==='starter')return <><Battery x={58} start={30} end={258}/><Wire d="M58 30V94"/><Motor x={58} start={94} end={188}/><Wire d="M58 188V258"/></>;
 return <><Battery x={58} start={30} end={326}/><Wire d="M58 30V86"/><Fuse x={58} start={86} end={144}/><Wire d="M58 144V203"/><Lamp x={58} start={203} end={271}/><Wire d="M58 271V326"/></>;
}

export default function PowerCircuitDiagram({kind,state,onProbe}:{kind:Kind;state:Pick<GameState,'red'|'black'>;onProbe?:(point:ClassicPoint)=>void}){
 const l=layouts[kind],viewport=useRef<HTMLDivElement>(null),[zoom,setZoom]=useState(100);
 const reset=()=>{setZoom(100);if(viewport.current)viewport.current.scrollLeft=0;};
 return <div className="power-schematic">
  <div className="power-schematic-toolbar" aria-label="Масштаб схемы">
   <button type="button" data-testid="schematic-zoom-out" aria-label="Уменьшить схему" disabled={zoom===100} onClick={()=>setZoom(v=>Math.max(100,v-25))}>−</button>
   <output aria-live="polite" data-testid="schematic-zoom">{zoom}%</output>
   <button type="button" data-testid="schematic-zoom-in" aria-label="Увеличить схему" disabled={zoom===150} onClick={()=>setZoom(v=>Math.min(150,v+25))}>+</button>
   <button type="button" data-testid="schematic-zoom-fit" onClick={reset}>Вписать</button>
  </div>
  {zoom>100&&<p className="power-pan-help">Проведи по схеме вбок, чтобы увидеть всю ширину. Щупы остаются на выбранных клеммах.</p>}
  <div className="power-schematic-viewport" ref={viewport} data-testid="schematic-viewport">
   <svg className="scope-plot wiring-diagram power-sheet" viewBox={`0 0 ${l.width} ${l.height}`} style={{width:zoom+'%',maxWidth:'none',margin:0}} role="group" aria-label="Схема измерительных точек текущего заказа">
    <DiagramWires kind={kind}/>
    {l.nodes.map(n=>{
     const command=n.side==='command',x=command?268:l.bus,cardX=command?289:l.cardX,w=command?178:l.cardWidth;
     const red=state.red===n.point,black=state.black===n.point,lead=red&&black?'both':red?'red':black?'black':'none';
     return <g key={n.point} className="power-terminal" data-testid={'schematic-point-'+n.point} data-lead={lead} role={onProbe?'button':undefined} tabIndex={onProbe?0:undefined} aria-label={'Схема: '+POINTS[n.point]} onClick={onProbe?()=>onProbe?.(n.point):undefined} onKeyDown={onProbe?e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();onProbe?.(n.point);}}:undefined}>
      <Wire d={`M${x} ${n.y}H${cardX}`}/>
      <circle cx={x} cy={n.y} r="4.5" className="power-terminal-dot"/>
      <rect x={cardX} y={n.y-20} width={w} height="40" rx="4" className="power-terminal-card"/>
      <text x={cardX+10} y={n.y-3} className="terminal-title">{n.title}</text><text x={cardX+10} y={n.y+12} className="terminal-detail">{n.detail}</text>
      {red&&<g aria-hidden="true"><circle cx={cardX+w-12} cy={n.y-8} r="8" className="lead-red"/><text x={cardX+w-12} y={n.y-5} textAnchor="middle" className="lead-letter">К</text></g>}
      {black&&<g aria-hidden="true"><circle cx={cardX+w-12} cy={n.y+9} r="8" className="lead-black"/><text x={cardX+w-12} y={n.y+12} textAnchor="middle" className="lead-letter">Ч</text></g>}
     </g>;
    })}
   </svg>
  </div>
  <div className="power-schematic-legend"><span><i className="legend-wire"/>Электрический провод</span>{kind==='relay'&&<span><i className="legend-link"/>Механическая связь</span>}<span><i className="legend-point"/>Точка щупа</span></div>
 </div>;
}
