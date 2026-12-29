import type {Candidate,CompatJob,CompatSetup} from './compatCareer';

// Fictional fitment drawings keyed by the same interface and mount UIDs already
// present in the catalogue. These are game-only gauge values, not donor pinouts.
const CONNECTORS:Readonly<Record<string,{width:number;pins:number;key:'up'|'left'|'right'}>>={
 Q1:{width:18,pins:4,key:'up'},Q2:{width:22,pins:2,key:'left'},Q3:{width:28,pins:3,key:'right'},Q4:{width:16,pins:2,key:'up'},Q5:{width:20,pins:3,key:'left'},Q6:{width:24,pins:4,key:'left'},Q7:{width:32,pins:5,key:'right'}
};
const MOUNTS:Readonly<Record<string,number>>={K1:32,K2:42,K3:52,K4:26,K5:36,K6:48,K7:58};
export type FitSurface='reference'|'candidate'|'assembly';
export type FitFeature='connector'|'mount';
export type FitPoint='connector-left'|'connector-right'|'mount-left'|'mount-right';
export type FitCommand='rest'|'active';
export type FitShape={connector:string;mount:string;width:number;pins:number;key:'up'|'left'|'right';spacing:number;logic:string};
export type GaugeRecord={surface:FitSurface;feature:FitFeature;value:number;connector?:string;pins?:number;key?:FitShape['key'];mount?:string};
export type LogicRecord={command:FitCommand;output:boolean};
export type Fitment={
 surface:FitSurface;jaw1:FitPoint|null;jaw2:FitPoint|null;gauges:GaugeRecord[];
 assembled:boolean;command:FitCommand;probe:boolean;logic:LogicRecord[];
};
export const FIT_SURFACES:Readonly<Record<FitSurface,string>>={reference:'Исходный узел',candidate:'Донор',assembly:'Собранный вариант'};
export const FIT_FEATURES:Readonly<Record<FitFeature,string>>={connector:'Ширина колодки',mount:'Межосевое крепление'};
export const FIT_POINTS:Readonly<Record<FitPoint,string>>={'connector-left':'Левая грань колодки','connector-right':'Правая грань колодки','mount-left':'Центр левого отверстия','mount-right':'Центр правого отверстия'};
export const FIT_COMMANDS:Readonly<Record<FitCommand,string>>={rest:'A · Команда снята',active:'B · Команда подана'};
const SURFACES:FitSurface[]=['reference','candidate','assembly'];
const FEATURES:FitFeature[]=['connector','mount'];
const POINTS=Object.keys(FIT_POINTS) as FitPoint[];
const COMMANDS:FitCommand[]=['rest','active'];
export const newFitment=():Fitment=>({surface:'reference',jaw1:null,jaw2:null,gauges:[],assembled:false,command:'rest',probe:false,logic:[]});
const shape=(connector:string,mount:string,logic:string):FitShape|null=>{
 const q=CONNECTORS[connector],spacing=MOUNTS[mount];
 return q&&spacing?{connector,mount,width:q.width,pins:q.pins,key:q.key,spacing,logic}:null;
};
export function fitShape(job:CompatJob,c:Candidate,setup:CompatSetup,surface:FitSurface,assembled:boolean):FitShape|null{
 if(surface==='reference')return shape(job.connector,job.mount,job.logic);
 if(surface==='candidate')return shape(c.connector,c.mount,c.logic);
 if(!assembled)return null;
 if(setup==='none'&&c.setup==='none')return shape(c.connector,c.mount,c.logic);
 if((setup==='catalog'||setup==='kit')&&setup===c.setup&&c.docs&&c.protection)return shape(job.connector,job.mount,c.logic);
 return null;
}
export function fitGauge(s:Fitment,job:CompatJob,c:Candidate,setup:CompatSetup):GaugeRecord|null{
 const current=fitShape(job,c,setup,s.surface,s.assembled);
 if(!current||!s.jaw1||!s.jaw2||s.jaw1===s.jaw2)return null;
 const a=s.jaw1.split('-')[0],b=s.jaw2.split('-')[0];
 if(a!==b)return null;
 return a==='connector'?{surface:s.surface,feature:'connector',value:current.width,connector:current.connector,pins:current.pins,key:current.key}:{surface:s.surface,feature:'mount',value:current.spacing,mount:current.mount};
}
const output=(logic:string,command:FitCommand)=>logic==='NC'?command==='rest':command==='active';
export function fitOutput(s:Fitment,job:CompatJob,c:Candidate,setup:CompatSetup):LogicRecord|null{
 const f=fitShape(job,c,setup,'assembly',s.assembled);
 return f&&s.surface==='assembly'&&s.probe?{command:s.command,output:output(f.logic,s.command)}:null;
}
const keyLabel={up:'верх',left:'лево',right:'право'} as const;
export const gaugeText=(r:GaugeRecord)=>FIT_SURFACES[r.surface]+' · '+FIT_FEATURES[r.feature]+': '+r.value.toFixed(1)+' мм'+(r.feature==='connector'?' · '+r.connector+' · '+r.pins+' контактов · ключ '+keyLabel[r.key!]:' · '+r.mount);
export const fitLogicText=(r:LogicRecord)=>FIT_COMMANDS[r.command]+' · выход '+(r.output?'активен':'неактивен');
const hasRaw=(s:Fitment)=>['reference','candidate'].every(surface=>FEATURES.every(feature=>s.gauges.some(r=>r&&r.surface===surface&&r.feature===feature)));
const sameGauge=(record:GaugeRecord,shape:FitShape)=>record.feature==='connector'?record.value===shape.width&&record.connector===shape.connector&&record.pins===shape.pins&&record.key===shape.key&&record.mount===undefined:record.value===shape.spacing&&record.mount===shape.mount&&record.connector===undefined&&record.pins===undefined&&record.key===undefined;
export function fitmentReady(s:Fitment|undefined,job:CompatJob,c:Candidate,setup:CompatSetup):boolean{
 if(!s||!s.assembled||!hasRaw(s))return false;
 const target=fitShape(job,c,setup,'reference',true),installed=fitShape(job,c,setup,'assembly',true);
 if(!target||!installed||target.connector!==installed.connector||target.mount!==installed.mount||target.logic!==installed.logic)return false;
 return SURFACES.every(surface=>{
  const f=fitShape(job,c,setup,surface,s.assembled);return !!f&&FEATURES.every(feature=>s.gauges.some(r=>r.surface===surface&&r.feature===feature&&sameGauge(r,f)));
 })&&COMMANDS.every(command=>s.logic.some(r=>r.command===command&&r.output===output(target.logic,command)&&r.output===output(installed.logic,command)));
}
export type FitAction={type:'surface';value:FitSurface}|{type:'jaw';point:FitPoint}|{type:'clear'}|{type:'recordGauge'}|{type:'assemble'}|{type:'command';value:FitCommand}|{type:'outputProbe'}|{type:'recordOutput'};
export function resetFitAssembly(s:Fitment):Fitment{return {...s,surface:'candidate',jaw1:null,jaw2:null,gauges:s.gauges.filter(r=>r.surface!=='assembly'),assembled:false,command:'rest',probe:false,logic:[]};}
export function fitReduce(s:Fitment,a:FitAction,job:CompatJob,c:Candidate,setup:CompatSetup):{state:Fitment;message:string}{
 const tell=(message:string,state=s)=>({state,message});
 if(a.type==='surface'){
  if(a.value==='assembly'&&!s.assembled)return tell('Сначала измерь исходный узел и донор, затем примерь выбранное сопряжение.');
  return tell('Объект сравнения: '+FIT_SURFACES[a.value],{...s,surface:a.value,jaw1:null,jaw2:null,probe:false});
 }
 if(a.type==='jaw'){
  return tell('Измерительные губки установлены.',s.jaw1&&!s.jaw2?{...s,jaw2:a.point}:{...s,jaw1:a.point,jaw2:null});
 }
 if(a.type==='clear')return tell('Губки сняты.',{...s,jaw1:null,jaw2:null});
 if(a.type==='recordGauge'){
  const r=fitGauge(s,job,c,setup);if(!r)return tell('Поставь две разные губки на грани колодки или центры крепёжных отверстий одного объекта.');
  return tell('Записано: '+gaugeText(r),{...s,gauges:[...s.gauges.filter(x=>x.surface!==r.surface||x.feature!==r.feature),r],jaw1:null,jaw2:null});
 }
 if(a.type==='assemble'){
  if(!hasRaw(s))return tell('Сначала запиши колодку и крепление исходного узла и донора — четыре сравниваемых измерения.');
  if(!c.docs||!c.protection||!fitShape(job,c,setup,'assembly',true))return tell('Примерка запрещена: выбранное сопряжение не подтверждено паспортом или защитой.');
  return tell('Вариант собран обратимо на стенде. Повтори оба размера, затем проверь выход в A и B.',{...resetFitAssembly(s),assembled:true,surface:'assembly'});
 }
 if(s.surface!=='assembly'||!s.assembled)return tell('Для проверки функции сначала выбери собранный вариант.');
 if(a.type==='command')return tell(FIT_COMMANDS[a.value],{...s,command:a.value,probe:false});
 if(a.type==='outputProbe')return tell('Изолированный регистратор подключён к выходу стенда.',{...s,probe:true});
 if(a.type==='recordOutput'){
  const r=fitOutput(s,job,c,setup);if(!r)return tell('Выбери команду A/B и подключи регистратор к выходу.');
  return tell('Записано: '+fitLogicText(r),{...s,logic:[...s.logic.filter(x=>x.command!==r.command),r],probe:false});
 }
 return tell('Выбери допустимое действие.');
}
export function validFitment(x:unknown,job:CompatJob,c:Candidate|null,setup:CompatSetup):x is Fitment{
 if(!x||typeof x!=='object')return false;
 const s=x as Fitment;
 if(!SURFACES.includes(s.surface)||[s.jaw1,s.jaw2].some(p=>p!==null&&!POINTS.includes(p))||!Array.isArray(s.gauges)||s.gauges.length>6||!Array.isArray(s.logic)||s.logic.length>2||typeof s.assembled!=='boolean'||typeof s.probe!=='boolean'||!COMMANDS.includes(s.command))return false;
 if(!c)return s.gauges.length===0&&s.logic.length===0&&!s.assembled&&!s.jaw1&&!s.jaw2&&!s.probe&&s.surface==='reference';
 if(s.surface==='assembly'&&!s.assembled||(!s.assembled&&(s.logic.length>0||s.gauges.some(r=>r?.surface==='assembly')||s.probe)))return false;
 if(s.assembled&&(!hasRaw(s)||!fitShape(job,c,setup,'assembly',true)))return false;
 if(new Set(s.gauges.map(r=>r&&r.surface+':'+r.feature)).size!==s.gauges.length||s.gauges.some(r=>!r||!SURFACES.includes(r.surface)||!FEATURES.includes(r.feature)||!fitShape(job,c,setup,r.surface,s.assembled)||!sameGauge(r,fitShape(job,c,setup,r.surface,s.assembled)!)))return false;
 const assembly=fitShape(job,c,setup,'assembly',s.assembled);
 return new Set(s.logic.map(r=>r?.command)).size===s.logic.length&&s.logic.every(r=>!!r&&!!assembly&&COMMANDS.includes(r.command)&&typeof r.output==='boolean'&&r.output===output(assembly.logic,r.command));
}
