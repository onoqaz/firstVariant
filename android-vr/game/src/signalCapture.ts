import {SCOPE_SCREEN,SCOPE_SAMPLE_COUNT,validScopeSettings,type ScopeFrame,type ScopeSettings} from './scopeDisplay';
import type {ScopeWiring} from './model';
type SignalPort='scopeSource'|'scopeReceived';
export type SignalCaptureRecord={settings:ScopeSettings;startMs:number;A:SignalPort;B:SignalPort;aSamples:string;bSamples:string;sourcePulses:number;missingPulses:number};
export type SignalCaptureResult={capture:SignalCaptureRecord;value:number;problem:null}|{capture:null;value:null;problem:string};
const refused=(problem:string):SignalCaptureResult=>({capture:null,value:null,problem});
const validPair=(a:unknown,b:unknown)=>a==='scopeSource'&&b==='scopeReceived'||a==='scopeReceived'&&b==='scopeSource';
const bits=(samples:number[])=>samples.map(v=>v===5?'1':'0').join('');
export const sampleBits=(value:string):number[]=>Array.from(value,b=>b==='1'?5:0);
const validBits=(value:unknown):value is string=>typeof value==='string'&&value.length===SCOPE_SAMPLE_COUNT&&/^[01]+$/.test(value);
function compare(source:string,received:string){
 let sourcePulses=0,missingPulses=0;
 for(let i=0;i<source.length;){
  if(source[i]!=='1'){i++;continue;}
  const start=i;while(i<source.length&&source[i]==='1')i++;
  // An incomplete high segment at the right frame boundary is not a pulse.
  if(i===source.length)break;
  sourcePulses++;
  if(!received.slice(start,i).includes('1'))missingPulses++;
 }
 return {sourcePulses,missingPulses};
}
function visibilityProblem(frame:ScopeFrame,source:number[]){
 // Only this fictional front-end produces a 0/5 V pulse. The visible graph
 // is 102 px high; require at least 12 px separation for this comparison.
 const max=frame.settings.voltDiv*SCOPE_SCREEN.voltageDivisions;
 if([...(frame.A||[]),...(frame.B||[])].some(v=>v<0||v>max))return 'Сигнал обрезан по вертикали. Увеличь В/дел для этой записи.';
 const span=Math.max(...source)-Math.min(...source);
 if(span/max*SCOPE_SCREEN.height<12)return 'Размах источника слишком мал на экране. Уменьши В/дел, чтобы различить уровни.';
 return null;
}
export function compareSignalFrame(frame:ScopeFrame,wiring:ScopeWiring,active:boolean):SignalCaptureResult{
 const settings=frame.settings;
 if(!active)return refused('Запусти двигатель для получения сравнительных записей.');
 if(!validScopeSettings(settings))return refused('Выбери допустимые настройки прибора.');
 if(!settings.channels||settings.timeDiv<2||settings.timeDiv>5)return refused('Нужны два канала и подходящее время развёртки 2–5 мс/дел для данного сравнения.');
 if(wiring.ref!=='scopeGround'||!validPair(wiring.A,wiring.B)||!frame.A||!frame.B)return refused('Подключи два канала к разным сторонам соединения и опору к массе.');
 if(settings.trigger&&!frame.triggered)return refused('Триггер ждёт фронт A. Проверь подключение или свободную развёртку.');
 const source=wiring.A==='scopeSource'?frame.A:frame.B;
 const problem=visibilityProblem(frame,source);if(problem)return refused(problem);
 if([...frame.A,...frame.B].some(v=>v!==0&&v!==5))return refused('Этот протокол сравнивает только импульсы паспортного адаптера.');
 const aSamples=bits(frame.A),bSamples=bits(frame.B);
 const counts=compare(wiring.A==='scopeSource'?aSamples:bSamples,wiring.A==='scopeSource'?bSamples:aSamples);
 if(counts.sourcePulses<2)return refused('Недостаточно полных импульсов источника. Выбери окно 2–5 мс/дел.');
 const capture:SignalCaptureRecord={settings,startMs:frame.startMs,A:wiring.A as SignalPort,B:wiring.B as SignalPort,aSamples,bSamples,...counts};
 return {capture,value:counts.missingPulses>0?1:0,problem:null};
}
export function validSignalCapture(value:unknown,observed:number):value is SignalCaptureRecord{
 if(!value||typeof value!=='object')return false;
 const c=value as Partial<SignalCaptureRecord>;
 if(!validScopeSettings(c.settings)||!c.settings.channels||c.settings.timeDiv<2||c.settings.timeDiv>5||!Number.isFinite(c.startMs)||c.startMs!<0||c.startMs!>30||(!c.settings.trigger&&c.startMs!==0)||!validPair(c.A,c.B)||!validBits(c.aSamples)||!validBits(c.bSamples))return false;
 const A=sampleBits(c.aSamples),B=sampleBits(c.bSamples);
 // Validate the source-derived counts and captured visibility, not hidden fault identity.
 const source=c.A==='scopeSource'?A:B;
 if(visibilityProblem({settings:c.settings,startMs:c.startMs!,triggered:c.settings.trigger,A,B},source))return false;
 const counts=compare(c.A==='scopeSource'?c.aSamples:c.bSamples,c.A==='scopeSource'?c.bSamples:c.aSamples);
 return counts.sourcePulses>=2&&counts.sourcePulses===c.sourcePulses&&counts.missingPulses===c.missingPulses&&observed===(counts.missingPulses>0?1:0);
}
