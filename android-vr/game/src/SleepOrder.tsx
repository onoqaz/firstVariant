import {MentorGuidance} from './OrderEvidence';
import MeterPanel from './MeterPanel';
import {SLEEP_BRANCHES,SLEEP_LABELS,FUSE_R,sleepFixture,type SleepRecord} from './sleepModel';
import {SLEEP_PARTS,type SleepWorkAction} from './sleepWork';
import {POINTS,isSleepCase,type GameState,type Action} from './model';
import {SLEEP_POINTS,type ExtraPoint} from './instrument';
import type {ReactNode,KeyboardEvent} from 'react';
export const sleepRecordText=(r:SleepRecord)=>(r.kind==='clamp'?'Клещи · '+r.value+' мА':r.kind==='status'?'Статус сети · '+(r.value?'спит':'активна'):'mV · '+SLEEP_LABELS[r.branch!]+': '+r.value.toFixed(3)+' мВ')+(r.fusesOut?.length?' · сняты '+r.fusesOut.map(b=>SLEEP_LABELS[b]).join(', '):'');
function SleepParts({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 const selected=s.sleepWork?.disconnected,fuses=s.sleepWork?.fusesOut||[],serviced=s.sleepWork?.serviced||[],act=(action:SleepWorkAction)=>run({type:'sleepWork',action});
 const probeMode=s.tool&&(s.mode==='V'||s.mode==='mV')&&!selected;
 const node=(id:string,label:string,action:()=>void,children:ReactNode)=><g key={id} role="button" tabIndex={0} aria-label={label} data-testid={id} onClick={action} onKeyDown={(e:KeyboardEvent<SVGGElement>)=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action();}}}>{children}</g>;
 const pin=(point:ExtraPoint,x:number,y:number,label:string)=>node('point-'+point,POINTS[point],()=>run({type:'probe',point}),<><rect x={x-35} y={y-19} width="70" height="38" rx="5" fill="#192d32" stroke={s.red===point?'#ff796b':s.black===point?'#f3eee2':'#829b99'} strokeWidth={s.red===point||s.black===point?3:1.5}/><circle cx={x-20} cy={y} r="5" fill={s.red===point?'#ff796b':s.black===point?'#f3eee2':'#d6b878'}/><text x={x+7} y={y+4} textAnchor="middle">{label}</text></>);
 return <div className="card harness-card" data-testid="sleep-parts"><h3>Предохранители и модули</h3>
 <svg className="harness-route connector-graphic" viewBox="0 0 320 314" aria-label="Блок предохранителей и обслуживаемые модули">
 <rect x="6" y="6" width="308" height="302" rx="8" fill="#304447" stroke="#8ca7a7"/>
 {SLEEP_BRANCHES.map((branch,i)=>{const x=60+i*100,out=fuses.includes(branch),[input,output]=SLEEP_POINTS[branch];return <g key={branch}><text x={x} y="24" textAnchor="middle">{SLEEP_LABELS[branch].split(' · ')[0]}</text>
 {probeMode&&pin(input,x,49,'Вход')}
 {node('sleep-fuse-'+branch,(out?'Установить ':'Снять ')+SLEEP_LABELS[branch],()=>act({type:'fuse',branch}),<><rect x={x-35} y="73" width="70" height="72" rx="5" fill="#1b2b2f" stroke="#98adab" strokeWidth="2"/><path d={out?'M'+x+' 81v9m0 13v8':'M'+x+' 81v30'} stroke="#deb975" strokeWidth={out?4:14}/><text x={x} y="135" textAnchor="middle">{out?'Вставить':'Снять'}</text></>)}
 {probeMode&&pin(output,x,169,'Выход')}</g>;})}
 {(['audio','comfort'] as const).map((part,i)=>{const x=i?168:26,open=selected===part;return node('sleep-module-'+part,(open?'Соединить ':'Разъединить ')+SLEEP_PARTS[part].label,()=>act(open?{type:'reconnect'}:{type:'disconnect',part}),<><rect x={x} y="218" width="126" height="82" rx="6" fill={serviced.includes(part)?'#314b45':'#263a3d'} stroke="#91aba9" strokeWidth="2"/><text x={x+63} y="235" textAnchor="middle">{i?'Комфорт':'Аудио'}</text><rect x={x+18} y="246" width="42" height="18" rx="3" fill="#b29c66"/><rect x={x+(open?74:59)} y="246" width="38" height="18" rx="3" fill="#b29c66"/><text x={x+63} y="284" textAnchor="middle">{open?'Соединить':'Разъединить'}</text></>);})}
 </svg>
 {probeMode&&<div className="points">{(['batteryPlus','batteryMinus'] as const).map(point=><button key={point} data-testid={'point-'+point} className={s.red===point?'probe-red':s.black===point?'probe-black':''} onClick={()=>run({type:'probe',point})}>{POINTS[point]}</button>)}</div>}
 {selected&&<button data-testid="sleep-install-part" onClick={()=>act({type:'replace'})}>Установить и соединить · {SLEEP_PARTS[selected].replacement.toLowerCase()}</button>}
 <p data-testid="sleep-fuse-state" className="tiny">{fuses.length?'Сняты: '+fuses.map(b=>SLEEP_LABELS[b]).join(', '):'Все три предохранителя установлены'}</p>
 </div>;
}
export function SleepService({state:s,run}:{state:GameState;run:(a:Action)=>void}){
 if(!isSleepCase(s.variant))return null;
 if(s.phase==='done')return <div className="success"><b>✓ Заказ завершён</b><span>Ток покоя в норме.</span></div>;
 const f=sleepFixture(s.variant,s.repaired,s.sleepMinutes||0,s.sleepWork?.fusesOut),working=!s.sleepWork?.disconnected,board=<SleepParts state={s} run={run}/>;
 return <><div className="card controls sleep-order" data-testid="sleep-work"><span className="kicker">М05 · М02 №10 · М25</span><h3>Поиск тока покоя</h3><p>Клещи — на провод АКБ, mV — на вход и выход предохранителя. Прибор в сумке.</p>
 <div className="task"><strong>Прошло после пробуждения: {s.sleepMinutes||0} минут</strong><span data-testid="sleep-live">{s.isolated?'Источник отключён':f.asleep?'Сеть спит':'Сеть активна'}</span></div>
 <button className="secondary" onClick={()=>run({type:'isolate'})}>{s.isolated?'Подключить питание цепи':'Отключить питание цепи'}</button>
 {working&&<><div className="control-grid" style={{marginTop:8}}><button onClick={()=>run({type:'sleepWake'})}>Пробудить сеть</button><button onClick={()=>run({type:'sleepWait'})}>Подождать 20 минут</button></div>
 {s.tool&&<MeterPanel state={s} run={run} pointView={board}/>}<button onClick={()=>run({type:'sleepRecord',kind:'status'})}>Записать статус сети</button>
 <p className="tiny">Сопротивления предохранителей и схема ветвей — в схеме текущего заказа.</p></>}
 <details className="journal"><summary>Записи · {(s.sleep||[]).length}</summary><ol>{(s.sleep||[]).map((r,i)=><li key={i}><span>{sleepRecordText(r)}</span><small>{r.minutes} мин · {r.afterRepair?'после':'до'} ремонта{r.kind==='fuse'&&r.branch&&!r.fusesOut?.includes(r.branch)?' · '+Math.round(r.value/FUSE_R[r.branch])+' мА расчётно':''}</small></li>)}</ol></details></div>
 {(!working||!s.tool||s.mode==='clamp')&&board}
 <MentorGuidance/></>;
}
export default function SleepOrder({state:s}:{state:GameState;run?:(a:Action)=>void}){
 if(!isSleepCase(s.variant))return null;
 return <div className="card controls" data-testid="sleep-summary"><span className="kicker">М05 · М02 №10 · М25</span><h3>Поиск тока покоя</h3><p>Подойди к блоку предохранителей рядом с автомобилем. В крупном плане доступны ожидание сна, приборы, защищённые ветви и работа с модулями. Записи по желанию.</p><p>Прошло после пробуждения: {s.sleepMinutes||0} минут.</p><MentorGuidance/></div>;
}
