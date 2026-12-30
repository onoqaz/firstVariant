import {POINTS,controlLampAvailable,controlLampVisual,type Action,type ControlLampVisual,type GameState} from './model';
export type LampAction=Extract<Action,{type:'takeLamp'|'returnLamp'|'lampMode'|'testLamp'|'clearProbes'}>;
const statusText:Record<ControlLampVisual['status'],string>={unconnected:'Подключи оба щупа',off:'Не горит',positive:'+ · красный',negative:'− · зелёный',dim:'Тускло',bright:'Ярко'};
export function LampTakeButton({state:s,run}:{state:GameState;run:(a:LampAction)=>void}){
 if(!controlLampAvailable(s)||s.lampMode)return null;
 const connected=s.tool&&!!(s.red||s.black||s.clampWire);
 return <button type="button" data-testid="lamp-take" disabled={connected} onClick={()=>run({type:'takeLamp'})} title={connected?'Сними щупы мультиметра':'Достать из личного набора'}>Взять контрольную лампу</button>;
}
export default function ControlLampHud({state:s,run,interactive}:{state:GameState;run:(a:LampAction)=>void;interactive:boolean}){
 if(!s.lampMode)return interactive&&!s.tool&&controlLampAvailable(s)?<div className="hud-meter hud-lamp-ready"><LampTakeButton state={s} run={run}/></div>:null;
 const v=controlLampVisual(s),active=controlLampAvailable(s);
 return <div className="hud-meter hud-control-lamp" data-testid="hud-control-lamp" aria-label="Контрольная лампа в руках">
  <b>{s.lampMode==='indicator'?'Индикатор полярности':'Нагрузочная проба 6 Ом'}</b>
  <div className="control-lamp-output" role="status" aria-live="polite" data-testid="control-lamp-output" data-state={v.status} data-polarity={v.polarity}><i aria-hidden="true" className={'control-lamp-led '+v.status}/><span>{statusText[v.status]}</span></div>
  <span>Красный: {s.red?POINTS[s.red]:'—'}<br/>Чёрный: {s.black?POINTS[s.black]:'—'}</span>
  {s.lampMode==='indicator'?<small>Красный свет: первый щуп выше второго; зелёный — ниже. Не проверка рабочей нагрузки.</small>:<small>Только питание и масса правой фары. {v.status!=='unconnected'&&'Полярность: '+(v.polarity==='positive'?'+':v.polarity==='negative'?'−':'нет')+'. '}{v.status!=='unconnected'&&v.relative+'% модельной мощности.'}</small>}
  {interactive&&<><label className="hud-mode-control"><span>Режим</span><select className="hud-mode-select" data-testid="control-lamp-mode" aria-label="Режим контрольной лампы" disabled={!active} value={s.lampMode} onChange={e=>{const mode=e.currentTarget.value;if(mode==='indicator'||mode==='load')run({type:'lampMode',mode});}}><option value="indicator">Индикатор ±</option><option value="load">Нагрузка 6 Ом</option></select></label>
   {s.lampMode==='load'&&<button type="button" data-testid="control-lamp-record" disabled={!v.canRecord} onClick={()=>run({type:'testLamp'})}>Записать опыт (R)</button>}
   <button type="button" data-testid="control-lamp-clear" onClick={()=>run({type:'clearProbes'})}>Снять выводы (Q)</button><button type="button" data-testid="control-lamp-return" onClick={()=>run({type:'returnLamp'})}>Убрать контрольку</button>
   <small>{s.next==='red'?'Следующий красный':'Следующий чёрный'} · E / касание точки. Только модель 12 В.</small></>}
 </div>;
}
