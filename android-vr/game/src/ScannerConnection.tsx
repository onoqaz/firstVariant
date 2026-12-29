import {scannerStatus,SCANNER_STATUS} from './scannerModel';
import type {GameState,Action} from './model';
import {type KeyboardEvent} from 'react';
import './scanner-connection.css';
export default function ScannerConnection({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const q=s.scanner;if(!q)return null;
 const status=scannerStatus(s),key=(e:KeyboardEvent)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();run({type:'scannerPlug'});}};
 return <section className="scanner-connection" data-testid="scanner-cabin" tabIndex={-1}>
  <header><b>Сканер · салон автомобиля</b><span>Разъём DLC</span></header>
  <svg className="scanner-cabin-view" viewBox="0 0 320 164" role="group" aria-label="Крупный план нижней части панели у водителя и диагностического разъёма">
   <rect x="1" y="1" width="318" height="162" rx="7" fill="#1c2729" stroke="#667675"/>
   <path d="M1 38L43 10H282L319 33V75H1Z" fill="#465454" stroke="#778380"/>
   <path d="M1 75H319V111L267 113L245 144H61L35 118H1Z" fill="#303e3e" stroke="#556967"/>
   <circle cx="80" cy="49" r="35" fill="none" stroke="#202c2c" strokeWidth="12"/><circle cx="80" cy="49" r="13" fill="#465350" stroke="#8d9384" strokeWidth="2"/>
   <path d="M47 49H67M93 49H113M80 62V82" stroke="#34403e" strokeWidth="8"/>
   <path d="M101 7v20H57V7" fill="#293638" stroke="#687976"/>
   <path d="M58 128l12 -23h20l-8 23zm48 3l6 -30h15l-2 30z" fill="#6e7771" stroke="#a1a89a"/>
   <path d="M3 138h145v24H3Z" fill="#233231" stroke="#3a4c48"/>
   <path d="M167 75h129v34h-129z" fill="#253b3a" stroke="#647773"/><path d="M192 79h80l-8 23h-64z" fill="#151f20" stroke="#a9ad91" strokeWidth="2"/>
   {[0,1,2,3,4,5,6,7].map(i=><g key={i} fill="#b8b48e"><circle cx={204+i*8} cy="85" r="1.8"/><circle cx={204+i*8} cy="95" r="1.8"/></g>)}
   {q.plugged?<><path d="M198 83h68l-7 26h-54z" fill="#baa06a" stroke="#e1cf9b"/><rect x="216" y="105" width="34" height="14" rx="3" fill="#50645b"/><path d="M232 119C232 150 169 148 165 158" fill="none" stroke="#9ea78e" strokeWidth="6" strokeLinecap="round"/></>:<path d="M197 128h68l-9 24h-50z" fill="#8f805d" stroke="#d5c497"/>}
   <g role="button" tabIndex={0} data-testid="scanner-dlc" aria-label={q.plugged?'Отсоединить адаптер DLC':'Подключить адаптер к DLC'} aria-pressed={q.plugged} onClick={()=>run({type:'scannerPlug'})} onKeyDown={key}>
    <rect x="166" y="66" width="132" height="55" rx="6" fill="transparent" stroke={q.plugged?'#96d2ac':'#e0c78d'} strokeDasharray="5 3" strokeWidth="2"/>
   </g>
   <text x="232" y="63" textAnchor="middle" fontSize="11" fill="#d5e3d9">DLC · нижняя панель</text>
   <text x="314" y="156" textAnchor="end" fontSize="9" fill="#d7cba3">{q.plugged?'адаптер подключён':'адаптер в руке'}</text>
  </svg>
  <p className="tiny">Коснись разъёма, чтобы состыковать или снять адаптер. Положение относится к вымышленному автомобилю, не является распиновкой реального авто.</p>
  <div className="control-grid"><button data-testid="scanner-ignition" aria-pressed={q.ignition} onClick={()=>run({type:'scannerIgnition'})}>{q.ignition?'Выключить зажигание':'Включить зажигание'}</button><button data-testid="scanner-plug" aria-pressed={q.plugged} onClick={()=>run({type:'scannerPlug'})}>{q.plugged?'Снять адаптер':'Подключить адаптер'}</button></div>
  <div className="scanner-link-context"><span>Зажигание {q.ignition?'ON':'OFF'} · двигатель {s.lights?'работает':'остановлен'}</span><strong data-testid="scanner-link-status" aria-live="polite">{SCANNER_STATUS[status]}</strong></div>
  <div className="control-grid" aria-label="Выбор блока"><button data-testid="scanner-block-engine" aria-pressed={q.block==='engine'} onClick={()=>run({type:'scannerSelect',block:'engine'})}>ЭБУ двигателя</button><button data-testid="scanner-block-body" aria-pressed={q.block==='body'} onClick={()=>run({type:'scannerSelect',block:'body'})}>Блок кузова</button></div>
 </section>;
}
