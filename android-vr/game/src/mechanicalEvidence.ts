import type {SignalFault} from './advancedModel';
export type MechanicalProfile='matched'|'mixed';
export type MechanicalRequest={profile:MechanicalProfile;cursors:(number|null)[]};
export type MechanicalTrace={cylinder:number;condition:'P'|'Q';samples:number[]};
export type MechanicalRecord={profile:'matched';rows:{cylinder:number;cursor:number;value:number;samples:number[]}[]};
export const MECHANICAL_SAMPLES=9;
export const MECHANICAL_PEAKS=[3,4,5,3] as const;
/** Archived measurements from the separately operated mechanical station of
 * this fictional vehicle. Values are normalized, not real pressure units. */
export function mechanicalArchive(fault:SignalFault,repaired:boolean,profile:MechanicalProfile):MechanicalTrace[]{
 const peaks=[100,100,!repaired&&fault==='cylinderWeak'?64:100,100];
 return peaks.map((peak,i)=>{
  const condition=profile==='mixed'&&i===1?'Q' as const:'P' as const;
  const height=condition==='Q'?76:peak,at=MECHANICAL_PEAKS[i];
  const samples=Array.from({length:MECHANICAL_SAMPLES},(_,n)=>Math.round(height*Math.max(.12,1-Math.abs(n-at)*.23)));
  return {cylinder:i+1,condition,samples};
 });
}
export const mechanicalReady=(s:{lights:boolean;isolated?:boolean;red:unknown;black:unknown;clampWire?:unknown;scopeWiring?:{A:unknown;B:unknown;ref:unknown}})=>!s.lights&&!!s.isolated&&!s.red&&!s.black&&!s.clampWire&&!s.scopeWiring?.A&&!s.scopeWiring?.B&&!s.scopeWiring?.ref;
export function observeMechanical(fault:SignalFault,repaired:boolean,request:MechanicalRequest|undefined):{record:MechanicalRecord;value:number;problem:null}|{record:null;value:null;problem:string}{
 const refused=(problem:string)=>({record:null,value:null,problem} as const);
 if(!request||!['matched','mixed'].includes(request.profile)||!Array.isArray(request.cursors)||request.cursors.length!==4)return refused('Выбери архив и четыре точки наблюдения.');
 const traces=mechanicalArchive(fault,repaired,request.profile);
 if(traces.some(t=>t.condition!==traces[0].condition))return refused('Условия измерений различаются. Нельзя сопоставлять этот набор.');
 const rows:MechanicalRecord['rows']=[];
 for(let i=0;i<4;i++){
  const trace=traces[i],cursor=request.cursors[i];
  if(cursor===null||!Number.isInteger(cursor)||cursor<0||cursor>=MECHANICAL_SAMPLES)return refused('Установи курсор на каждой из четырёх записей.');
  const value=trace.samples[cursor];
  if(value!==Math.max(...trace.samples))return refused('Найди наблюдаемый пик каждой записи; выбранная точка не максимум.');
  rows.push({cylinder:trace.cylinder,cursor,value,samples:trace.samples});
 }
 return {record:{profile:'matched',rows},value:Math.min(...rows.map(row=>row.value)),problem:null};
}
export function validMechanicalRecord(value:unknown,observed:number):value is MechanicalRecord{
 if(!value||typeof value!=='object')return false;
 const record=value as Partial<MechanicalRecord>;
 if(record.profile!=='matched'||!Array.isArray(record.rows)||record.rows.length!==4)return false;
 return record.rows.every((r,i)=>r&&r.cylinder===i+1&&Number.isInteger(r.cursor)&&r.cursor>=0&&r.cursor<MECHANICAL_SAMPLES&&Array.isArray(r.samples)&&r.samples.length===MECHANICAL_SAMPLES&&r.samples.every(v=>Number.isFinite(v)&&v>=0&&v<=120)&&r.value===r.samples[r.cursor]&&r.value===Math.max(...r.samples))&&observed===Math.min(...record.rows.map(r=>r.value));
}
