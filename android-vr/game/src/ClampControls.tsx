import {clampHead,clampSetupFor} from './instrument';
import type {Action,GameState} from './model';
export type ClampControlAction=Extract<Action,{type:'clampZero'|'clampReverse'}>;
export default function ClampControls({state:s,run,world=false}:{state:GameState;run:(a:ClampControlAction)=>void;world?:boolean}){
 if(!s.tool||s.mode!=='clamp'||s.phase==='repair')return null;
 const setup=clampSetupFor(s),prefix=world?'hud-clamp-':'clamp-';
 return <div className={world?'hud-clamp-controls':'clamp-controls'} data-testid={prefix+'controls'}>
  <span data-testid={prefix+'status'}>{clampHead(s.variant)} · {setup.zeroed?'ZERO ✓':'ZERO нужен'} · стрелка {setup.direction===1?'→':'←'}</span>
  <div className="clamp-buttons"><button type="button" data-testid={prefix+'zero'} onClick={()=>run({type:'clampZero'})} title="Сомкнутые пустые губки">ZERO</button><button type="button" data-testid={prefix+'reverse'} aria-label="Развернуть токовые клещи" onClick={()=>run({type:'clampReverse'})}>↔ Развернуть</button></div>
  {!setup.zeroed&&<small>Сними клещи с проводника, установи нуль.</small>}
 </div>;
}
