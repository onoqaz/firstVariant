import type {Action,GameState} from './model';
import {READY,READY_PARTS,readyResult} from './readyWork';
import {DryAssemblyPanel} from './DryAssemblyPanel';
export function ReadyReference(){
 return <svg viewBox="0 0 320 210" role="img" aria-label="Два независимых сигнала педали и условия READY" className="harness-route">
 <rect x="9" y="9" width="302" height="192" rx="10" fill="#192d32" stroke="#91aaa3"/>
 <rect x="20" y="31" width="110" height="45" rx="6" fill="#39504f"/><text x="75" y="51" textAnchor="middle">Педаль</text><text x="75" y="65" textAnchor="middle" fontSize="11">в архиве</text>
 <rect x="188" y="25" width="111" height="43" rx="5" fill="#39504f"/><text x="243" y="51" fontSize="11" textAnchor="middle">Лампы стоп</text>
 <rect x="188" y="89" width="111" height="43" rx="5" fill="#39504f"/><text x="243" y="115" fontSize="11" textAnchor="middle">Вход блока</text>
 <path d="M130 45H188M130 61H150V110H188M244 132V157" fill="none" stroke="#d8c79f" strokeWidth="2.5"/>
 <circle cx="150" cy="110" r="4" fill="#d8c79f"/>
 <rect x="184" y="158" width="119" height="31" rx="5" fill="#31534f"/><text x="244" y="178" fontSize="12" textAnchor="middle">READY</text>
 <text x="35" y="167" fontSize="11">P · POWER</text><path d="M104 163H184" stroke="#a7c8be" strokeDasharray="4 3"/>
 </svg>;
}
export default function ReadyService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const w=s.readyWork;if(!w)return null;const r=readyResult(w,!!s.isolated);
 return <><DryAssemblyPanel id="ready" connector="Адаптер" w={w} isolated={!!s.isolated} parts={READY_PARTS} send={action=>run({type:'readyWork',action})} onPower={()=>run({type:'servicePower'})} observation={r.supply?<>{r.lamp?'Стоп-сигналы горят':'Стоп-сигналы выключены'} · {r.input?'Вход активен':'Вход не активен'} · {r.ready?'READY':'Нет READY'}</>:'Архив обесточен'}/><p className="tiny">Сухой учебный адаптер с вымышленными уровнями 0/5 В. Ни заводской распиновки, ни работ с тормозами или высоковольтной системой. P задан в архиве; READY не означает, что ДВС обязан работать.</p><a href={READY.source} target="_blank" rel="noopener noreferrer">Toyota · условия READY</a></>;
}
