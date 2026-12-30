import {MentorGuidance} from './OrderEvidence';
import MeterPanel from './MeterPanel';
import {SLEEP_BRANCHES,SLEEP_LABELS,FUSE_R,sleepFixture,type SleepRecord} from './sleepModel';
import {SLEEP_PARTS,type SleepPart,type SleepWorkAction} from './sleepWork';
import {hasRetest,isSleepCase,type GameState,type Action} from './model';
import type {ReactNode,KeyboardEvent} from 'react';
export const sleepRecordText=(r:SleepRecord)=>(r.kind==='clamp'?'Клещи · '+r.value+' мА':r.kind==='status'?'Статус сети · '+(r.value?'спит':'активна'):'mV · '+SLEEP_LABELS[r.branch!]+': '+r.value.toFixed(3)+' мВ')+(r.fusesOut?.length?' · сняты '+r.fusesOut.map(b=>SLEEP_LABELS[b]).join(', '):'');
function SleepParts({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const selected=s.sleepWork?.disconnected,fuses=s.sleepWork?.fusesOut||[],act=(action:SleepWorkAction)=>run({type:'sleepWork',action});
 const node=(id:string,label:string,action:SleepWorkAction,children:ReactNode)=><g key={id} role="button" tabIndex={0} aria-label={label} data-testid={'sleep-'+id} onClick={()=>act(action)} onKeyDown={(e:KeyboardEvent<SVGGElement>)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act(action);}}}>{children}</g>;
 return <div className="card harness-card" data-testid="sleep-parts"><h3>Предохранители и модули</h3><p className="tiny">Перед работой отключи питание и сними приборы. Снятие предохранителя годится для отдельной проверки ветви, но не заменяет ремонт.</p>
 <svg className="harness-route connector-graphic" viewBox="0 0 320 244" aria-label="Три защищённые ветви и два обслуживаемых узла">
 <rect x="12" y="10" width="296" height="222" rx="8" fill="#304447" stroke="#8ca7a7"/>
 {SLEEP_BRANCHES.map((branch,i)=>{const x=26+i*100,out=fuses.includes(branch);return node('fuse-'+branch,(out?'Установить ':'Снять ')+SLEEP_LABELS[branch],{type:'fuse',branch},<><text x={x+28} y="30" textAnchor="middle">{SLEEP_LABELS[branch].split(' · ')[0]}</text><rect x={x} y="40" width="56" height="63" rx="5" fill="#1b2b2f" stroke="#98adab" strokeWidth="2"/><path d={out?'M'+(x+28)+' 47v9m0 25v14':'M'+(x+28)+' 47v48'} stroke="#deb975" strokeWidth={out?4:14}/><text x={x+28} y="119" textAnchor="middle">{out?'снят':'на месте'}</text></>);})}
 {(['audio','comfort'] as const).map((part,i)=>{const x=i?168:26,open=selected===part;return node('module-'+part,(open?'Соединить ':'Разъединить ')+SLEEP_PARTS[part].label,open?{type:'reconnect'}:{type:'disconnect',part},<><rect x={x} y="145" width="126" height="64" rx="6" fill="#263a3d" stroke="#91aba9" strokeWidth="2"/><text x={x+63} y="160" textAnchor="middle">{i?'Комфорт':'Аудио'}</text><rect x={x+18} y="172" width="42" height="18" rx="3" fill="#b29c66"/><rect x={x+(open?74:59)} y="172" width="38" height="18" rx="3" fill="#b29c66"/><text x={x+63} y="203" textAnchor="middle">{open?'разъединён':'соединён'}</text></>);})}
 </svg>
 {selected&&<button data-testid="sleep-install-part" onClick={()=>act({type:'replace'})}>{SLEEP_PARTS[selected].replacement}</button>}
 <p data-testid="sleep-fuse-state" className="tiny">{fuses.length?'Сняты: '+fuses.map(b=>SLEEP_LABELS[b]).join(', '):'Все три предохранителя установлены'}</p>
 </div>;
}
export function SleepService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isSleepCase(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>Ток покоя в норме.</span></div>;
 const f=sleepFixture(s.variant,s.repaired,s.sleepMinutes||0,s.sleepWork?.fusesOut),working=s.phase!=='repair';
 return <><div className="card controls sleep-order" data-testid="sleep-work"><span className="kicker">М05 · М02 №10 · М25</span><h3>Поиск тока покоя</h3><p>Клещи — на один провод АКБ. Сравни ток до и после стоянки. Для падения напряжения выбери mV и обе стороны установленного предохранителя.</p>
 <div className="task"><strong>Прошло после пробуждения: {s.sleepMinutes||0} минут</strong><span data-testid="sleep-live">{s.isolated?'Источник отключён':f.asleep?'Сканер: сеть спит':'Сканер: сеть активна'}</span></div>
 <button className="secondary" onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
 {working&&<><div className="control-grid" style={{marginTop:8}}><button onClick={()=>run({type:'sleepWake'})}>Пробудить сеть</button><button onClick={()=>run({type:'sleepWait'})}>Подождать 20 минут</button></div>
 <MeterPanel state={s} run={run}/><button onClick={()=>run({type:'sleepRecord',kind:'status'})}>Сканер · записать статус сна</button>
 <details><summary>Справка по предохранителям этой модели</summary>{SLEEP_BRANCHES.map(branch=><div key={branch} className="tune-line"><b>{SLEEP_LABELS[branch]}</b><small>Сопротивление установленного предохранителя {FUSE_R[branch].toFixed(3)} Ом. Расчётный ток (мА) = mV / Ом.</small></div>)}</details></>}
 <details className="journal"><summary>Записи · {(s.sleep||[]).length}</summary><ol>{(s.sleep||[]).map((r,i)=><li key={i}><span>{sleepRecordText(r)}</span><small>{r.minutes} мин · {r.afterRepair?'после':'до'} ремонта{r.kind==='fuse'&&r.branch&&!r.fusesOut?.includes(r.branch)?' · '+Math.round(r.value/FUSE_R[r.branch])+' мА расчётно':''}</small></li>)}</ol></details></div>
 <SleepParts state={s} run={run}/>
 {(s.phase==='retest'||(s.sleepWork?.fusesOut.length??0)>0)&&<div className="card decision"><p data-testid="sleep-issue-readiness">{hasRetest(s)?'Сеть спит, все защищённые ветви подключены. Можно выдать автомобиль.':'Восстанови все соединения и предохранители, подключи питание, дождись сна и проверь ток.'}</p><button className="primary" onClick={()=>run({type:'finish'})}>Выдать автомобиль</button><button className="secondary" onClick={()=>run({type:'retryOrder'})}>Начать заявку заново</button></div>}
 <MentorGuidance/></>;
}
export default function SleepOrder({state:s}:{state:GameState;run?:(a:Action)=>void}){
 if(!isSleepCase(s.variant))return null;
 return <div className="card controls" data-testid="sleep-summary"><span className="kicker">М05 · М02 №10 · М25</span><h3>Поиск тока покоя</h3><p>Подойди к блоку предохранителей рядом с автомобилем. В крупном плане доступны ожидание сна, приборы, защищённые ветви и работа с модулями. Записи по желанию.</p><p>Прошло после пробуждения: {s.sleepMinutes||0} минут.</p><MentorGuidance/></div>;
}
