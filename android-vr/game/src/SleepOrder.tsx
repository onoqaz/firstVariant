import {MentorGuidance} from './OrderEvidence';
import {SLEEP_BRANCHES,SLEEP_LABELS,type SleepRecord} from './sleepModel';
import {SLEEP_PARTS,type SleepWorkAction} from './sleepWork';
import {isSleepCase,type GameState,type Action} from './model';
import type {ReactNode,KeyboardEvent} from 'react';
export const sleepRecordText=(r:SleepRecord)=>(r.kind==='clamp'?'Клещи · '+r.value+' мА':r.kind==='status'?'Статус сети · '+(r.value?'спит':'активна'):'mV · '+SLEEP_LABELS[r.branch!]+': '+r.value.toFixed(3)+' мВ')+(r.fusesOut?.length?' · сняты '+r.fusesOut.map(b=>SLEEP_LABELS[b]).join(', '):'');
function SleepParts({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const selected=s.sleepWork?.disconnected,fuses=s.sleepWork?.fusesOut||[],serviced=s.sleepWork?.serviced||[],act=(action:SleepWorkAction)=>run({type:'sleepWork',action});
 const node=(id:string,label:string,action:()=>void,children:ReactNode)=><g key={id} role="button" tabIndex={0} aria-label={label} data-testid={id} onClick={action} onKeyDown={(e:KeyboardEvent<SVGGElement>)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action();}}}>{children}</g>;
 return <div className="card harness-card" data-testid="sleep-parts"><h3>Предохранители и модули</h3>
 <svg className="harness-route connector-graphic" viewBox="0 0 320 240" aria-label="Блок предохранителей и обслуживаемые модули">
 <rect x="6" y="6" width="308" height="228" rx="8" fill="#304447" stroke="#8ca7a7"/>
 {SLEEP_BRANCHES.map((branch,i)=>{const x=60+i*100,out=fuses.includes(branch);return <g key={branch}><text x={x} y="24" textAnchor="middle">{SLEEP_LABELS[branch].split(' · ')[0]}</text>

 {node('sleep-fuse-'+branch,(out?'Установить ':'Снять ')+SLEEP_LABELS[branch],()=>act({type:'fuse',branch}),<><rect x={x-35} y="37" width="70" height="72" rx="5" fill="#1b2b2f" stroke="#98adab" strokeWidth="2"/><path d={out?'M'+x+' 45v9m0 13v8':'M'+x+' 45v30'} stroke="#deb975" strokeWidth={out?4:14}/><text x={x} y="99" textAnchor="middle">{out?'Вставить':'Снять'}</text></>)}
</g>;})}
 {(['audio','comfort'] as const).map((part,i)=>{const x=i?168:26,open=selected===part;return node('sleep-module-'+part,(open?'Соединить ':'Разъединить ')+SLEEP_PARTS[part].label,()=>act(open?{type:'reconnect'}:{type:'disconnect',part}),<><rect x={x} y="144" width="126" height="82" rx="6" fill={serviced.includes(part)?'#314b45':'#263a3d'} stroke="#91aba9" strokeWidth="2"/><text x={x+63} y="161" textAnchor="middle">{i?'Комфорт':'Аудио'}</text><rect x={x+18} y="172" width="42" height="18" rx="3" fill="#b29c66"/><rect x={x+(open?74:59)} y="172" width="38" height="18" rx="3" fill="#b29c66"/><text x={x+63} y="210" textAnchor="middle">{open?'Соединить':'Разъединить'}</text></>);})}
 </svg>

 {selected&&<button data-testid="sleep-install-part" onClick={()=>act({type:'replace'})}>Установить и соединить · {SLEEP_PARTS[selected].replacement.toLowerCase()}</button>}
 <p data-testid="sleep-fuse-state" className="tiny">{fuses.length?'Сняты: '+fuses.map(b=>SLEEP_LABELS[b]).join(', '):'Все три предохранителя установлены'}</p>
 </div>;
}
export function SleepService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isSleepCase(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>Ток покоя в норме.</span></div>;
 return <><div className="card controls sleep-order" data-testid="sleep-work"><h3>Блок предохранителей</h3>
 <p data-testid="sleep-service-state">{s.isolated?'Питание отключено · сервисный режим':'Питание подключено'}</p>
 <button data-testid="sleep-service-mode" aria-pressed={!!s.isolated} disabled={!!s.sleepWork?.disconnected} onClick={()=>run({type:'servicePower'})}>{s.isolated?'Подключить питание цепи':'Сервисный режим · снять щупы и отключить питание'}</button>
 <p className="tiny">Клещи на проводе АКБ или отдельной ветви; щупы mV на предохранителях в мире. Пробуждение и ожидание сна — в HUD.</p></div>
 <SleepParts state={s} run={run}/></>;
}
export default function SleepOrder({state:s}:{state:GameState;run?:(a:Action)=>void}){
 if(!isSleepCase(s.variant))return null;
 return <div className="card controls" data-testid="sleep-summary"><span className="kicker">М05 · М02 №10 · М25</span><h3>Поиск тока покоя</h3><p>Подойди к блоку предохранителей рядом с автомобилем. В крупном плане работа с предохранителями и модулями. Ожидание, пробуждение и приборы — в HUD. Записи по желанию.</p><p>Прошло после пробуждения: {s.sleepMinutes||0} минут.</p><MentorGuidance/></div>;
}
