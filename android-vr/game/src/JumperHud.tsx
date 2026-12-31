import {HudSettings} from './HudDisclosure';
import {POINTS,headlampPowered,type GameState} from './model';
import {jumperAttached,type JumperAction} from './diagnosticJumper';
export default function JumperHud({state:s,run,interactive}:{state:GameState;run:(a:JumperAction)=>void;interactive:boolean}){
 if(!s.jumper)return null;
 const j=s.jumper,connected=!!j.second;
 return <div className="hud-meter hud-jumper" data-testid="hud-jumper" data-state={connected?'connected':j.first?'first':'empty'} aria-label="Защищённая перемычка">
 <b>Перемычка · {connected?'соединена':j.first?'1 зажим':'снята'}</b>
 <span data-testid="jumper-output" role="status">{s.isolated?'Без питания':headlampPowered(s)?'Обе фары горят':'Обе фары не горят'}</span>
 {interactive&&<small data-testid="jumper-message">{s.message}</small>}
 {interactive&&<HudSettings name="jumper" icon="⌁"><span>1: {j.first?POINTS[j.first]:'—'}<br/>2: {j.second?POINTS[j.second]:'—'}</span><button data-testid="jumper-power" disabled={s.lights||!!(s.red||s.black||s.clampWire)||!!(s.isolated&&j.first&&!connected)} onClick={()=>run({type:'isolate'})}>{s.isolated?'Подать питание модели':'Отключить питание модели'}</button>
 <button data-testid="jumper-clear" disabled={jumperAttached(s)&&!s.isolated} onClick={()=>run({type:'clearJumper'})}>Снять зажимы</button>
 <small>Имитация защищённой цепи 12 В. Не ремонт.</small></HudSettings>}
 </div>;
}
