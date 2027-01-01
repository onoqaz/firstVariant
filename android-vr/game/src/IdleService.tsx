import type {Action,GameState} from './model';
import {IDLE,IDLE_PARTS,idleResult,type IdlePart,type IdleAction} from './idleWork';
import type {ReactNode} from 'react';
export function IdleReference(){
 return <svg viewBox="0 0 320 220" className="harness-route" role="img" aria-label="РХХ: обходной канал воздуха и две обмотки">
  <rect x="12" y="12" width="296" height="196" rx="9" fill="#192d32" stroke="#91aaa3"/>
  <path d="M30 106H290M56 106V46H264V106" stroke="#8dbeb3" strokeWidth="15" fill="none"/><path d="M147 88L173 124" stroke="#d8c497" strokeWidth="8"/>
  <text x="160" y="144" textAnchor="middle">Дроссель</text><text x="160" y="27" textAnchor="middle" fontSize="11">Обход воздуха</text>
  <rect x="136" y="35" width="48" height="23" rx="5" fill="#957a49" stroke="#e1c78a"/><text x="160" y="65" textAnchor="middle" fontSize="10">РХХ</text>
  <path d="M45 174H75q5-18 10 0t10 0t10 0H135M185 174H215q5-18 10 0t10 0t10 0H275" stroke="#d8c497" strokeWidth="3" fill="none"/>
  <text x="90" y="194" fontSize="11" textAnchor="middle">Обмотка A</text><text x="230" y="194" fontSize="11" textAnchor="middle">Обмотка B</text>
 </svg>;
}
export default function IdleService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const w=s.idleWork;if(!w)return null;const send=(action:IdleAction)=>run({type:'idleWork',action});
 const r=idleResult(w,!!s.isolated);
 const node=(part:IdlePart,children:ReactNode)=><g role="button" tabIndex={0} aria-label={'Снять '+IDLE_PARTS[part].label.toLowerCase()} data-testid={'idle-part-'+part} onClick={()=>send({type:'remove',part})} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();send({type:'remove',part});}}}>{children}</g>;
 return <section className="card controls" data-testid="idle-service">
  <h3>Дроссель и обход воздуха</h3>
  <p data-testid="idle-service-state">{s.isolated?'Питание отключено':'Питание подключено'} · {w.unplugged?'Разъём отделён':'Разъём соединён'}</p>
  <button data-testid="idle-service-mode" aria-pressed={!!s.isolated} disabled={!!w.removed} onClick={()=>run({type:'servicePower'})}>{s.isolated?'Соединить разъём и подать питание':'Сервисный режим · остановить, снять щупы, отделить разъём'}</button>
  <svg viewBox="0 0 320 156" className="harness-route connector-graphic" aria-label="Сухой дроссельный узел">
    <rect x="8" y="8" width="304" height="140" rx="9" fill="#2b4043" stroke="#9aafaa"/>
    <circle cx="160" cy="77" r="43" fill="#617573" stroke="#b7c8c0" strokeWidth="4"/><path d="M128 96L192 58" stroke="#d8c497" strokeWidth={w.mode==='throttle'?5:15}/>
    {w.removed==='actuator'?<rect x="20" y="36" width="91" height="72" rx="8" fill="#17282a" stroke="#887e5f" strokeDasharray="4 4"/>:node('actuator',<><rect x="25" y="43" width="72" height="48" rx="11" fill="#677973" stroke="#ced8c4"/><path d={'M97 65H'+(r.requested&&r.running?105:122)} stroke="#dfc98c" strokeWidth="9"/><rect x="37" y="32" width="40" height="13" rx="3" fill="#a58b58"/><text x="65" y="126" textAnchor="middle" fontSize="13">РХХ</text><rect x="20" y="28" width="99" height="105" fill="transparent"/></>)}
    {w.removed==='tps'?<rect x="219" y="39" width="80" height="72" rx="8" fill="#17282a" stroke="#887e5f" strokeDasharray="4 4"/>:node('tps',<><rect x="225" y="42" width="63" height="57" rx="14" fill="#677973" stroke="#ced8c4"/><circle cx="257" cy="70" r="17" fill="#3e5555"/><path d="M246 70H268" stroke="#d8c497" strokeWidth="5"/><text x="255" y="126" textAnchor="middle" fontSize="13">ДПДЗ</text><rect x="219" y="30" width="80" height="103" fill="transparent"/></>)}
  </svg>
  {w.removed&&<div className="control-grid"><button data-testid="idle-install-new" onClick={()=>send({type:'replace'})}>Установить {IDLE_PARTS[w.removed].replacement}</button><button data-testid="idle-install-old" onClick={()=>send({type:'reinstall'})}>Вернуть прежнюю деталь</button></div>}
  <p className="tiny">Две обмотки проверяются щупами в мире. Режим двигателя — в HUD. Сухая модель, не распиновка автомобиля.</p>
  <a href={IDLE.serviceSource} target="_blank" rel="noopener noreferrer">Руководство Geely · РХХ</a>
 </section>;
}
