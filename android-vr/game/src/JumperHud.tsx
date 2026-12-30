import {POINTS,headlampPowered,type GameState} from './model';
import {jumperAvailable,jumperAttached,type JumperAction} from './diagnosticJumper';
export default function JumperHud({state:s,run,interactive}:{state:GameState;run:(a:JumperAction)=>void;interactive:boolean}){
 if(!s.jumper)return interactive&&!s.tool&&!s.lampMode&&jumperAvailable(s)?<div className="hud-meter hud-jumper-ready"><button data-testid="jumper-take" onClick={()=>run({type:'takeJumper'})}>Взять перемычку</button></div>:null;
 const j=s.jumper,connected=!!j.second;
 return <div className="hud-meter hud-jumper" data-testid="hud-jumper" data-state={connected?'connected':j.first?'first':'empty'} aria-label="Защищённая перемычка">
 <b>Перемычка · 12 В</b><span>1: {j.first?POINTS[j.first]:'—'}<br/>2: {j.second?POINTS[j.second]:'—'}</span>
 <span data-testid="jumper-output" role="status">{s.isolated?'Без питания':headlampPowered(s)?'Обе фары горят':'Обе фары не горят'}</span>
 <small data-testid="jumper-message">{s.message}</small>
 {interactive&&<><button data-testid="jumper-power" disabled={s.lights||!!(s.isolated&&j.first&&!connected)} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подать питание модели':'Отключить питание модели'}</button>
 <button data-testid="jumper-clear" disabled={jumperAttached(s)&&!s.isolated} onClick={()=>run({type:'clearProbes'})}>Снять зажимы (Q)</button>
 <button data-testid="jumper-return" disabled={jumperAttached(s)&&!s.isolated} onClick={()=>run({type:'returnJumper'})}>Убрать перемычку</button>
 <small>Имитация защищённой цепи 12 В. Не ремонт.</small></>}
 </div>;
}
