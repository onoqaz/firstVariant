/** Fictional diagnostic adapters and stable before/after modes; not OEM calibration or procedures. */
export type TimingFault='timingThermal'|'timingReference';
export const isTiming=(f:unknown):f is TimingFault=>f==='timingThermal'||f==='timingReference';
export const TIMING_MODES=['idle','load'] as const;
export type TimingMode=(typeof TIMING_MODES)[number];
export type TimingCursor={spark:number|null;tdc:number|null};
export const blankCursor:TimingCursor={spark:null,tdc:null};
export const timingAngle=(rpm:number,sparkMs:number,tdcMs:number)=>Math.round(.006*rpm*(tdcMs-sparkMs)*10)/10;
export function timingFixture(fault:TimingFault,repaired:boolean,mode:TimingMode){
 const idle=mode==='idle',rpm=idle?1000:1500,tdc=10;
 const limited=!repaired&&fault==='timingThermal'&&!idle;
 const command=idle?12:limited?9:14,actual=!repaired&&fault==='timingReference'?(idle?6:4.5):command;
 const spark=tdc-actual/(.006*rpm),therm=idle?85:92,ecuTemp=limited?120:therm;
 // Comparative service report keeps phase and electrical input distinct from timing display.
 const phaseOffset=!repaired&&fault==='timingReference'?(idle?6:9.5):0;
 const tempInputReport=limited?'характеристика входного датчика отклонена; опора и возврат подтверждены':'датчик, опора и возврат в границах паспорта модели';
 return {rpm,tdc,spark,command,actual,therm,ecuTemp,limited,phaseOffset,tempInputReport,
  uncertainty:idle?1.5:1.8};
}
export type TimingNode='scopeSource'|'scopeReceived'|'scopeGround';
/** A simulated independent phase marker (not CKP missing tooth) and isolated spark-event pickup. */
export function timingTrace(fault:TimingFault,repaired:boolean,mode:TimingMode,node:TimingNode,t:number){
 const f=timingFixture(fault,repaired,mode),cycle=120000/f.rpm;
 if(node==='scopeGround')return 0;
 const event=node==='scopeSource'?f.tdc:f.spark;
 const phase=((t-event)%cycle+cycle)%cycle;
 return phase<(node==='scopeSource'?.55:.35)?5:0;
}
export function timingCursorsValid(fault:TimingFault,repaired:boolean,mode:TimingMode,cursors:TimingCursor){
 if(cursors.spark===null||cursors.tdc===null||!Number.isFinite(cursors.spark)||!Number.isFinite(cursors.tdc))return false;
 const f=timingFixture(fault,repaired,mode);
 // Both actual rising events must be selected; merely placing an arbitrary pair at the right interval is not evidence.
 return Math.abs(cursors.spark-f.spark)<=.10+1e-6&&Math.abs(cursors.tdc-f.tdc)<=.10+1e-6;
}
export type TimingRecord=
 |{kind:'command';mode:TimingMode;value:number;afterRepair:boolean}
 |{kind:'event';mode:TimingMode;angle:number;spark:number;tdc:number;afterRepair:boolean}
 |{kind:'thermometer';mode:TimingMode;value:number;afterRepair:boolean}
 |{kind:'ecuTemperature';mode:TimingMode;value:number;limited:boolean;afterRepair:boolean}
 |{kind:'phase';mode:TimingMode;offset:number;afterRepair:boolean}
 |{kind:'input';mode:TimingMode;result:string;afterRepair:boolean};
export type TimingKind=TimingRecord['kind'];
export const timingKinds:TimingKind[]=['command','event','thermometer','ecuTemperature','phase','input'];
export function validTimingRecord(r:TimingRecord,fault:TimingFault):boolean{
 if(!r||!TIMING_MODES.includes(r.mode)||typeof r.afterRepair!=='boolean')return false;
 const f=timingFixture(fault,r.afterRepair,r.mode);
 switch(r.kind){case 'command':return r.value===f.command;
 case 'event':return timingCursorsValid(fault,r.afterRepair,r.mode,{spark:r.spark,tdc:r.tdc})&&r.angle===timingAngle(f.rpm,r.spark,r.tdc);
 case 'thermometer':return r.value===f.therm;
 case 'ecuTemperature':return r.value===f.ecuTemp&&r.limited===f.limited;
 case 'phase':return r.offset===f.phaseOffset;
 case 'input':return r.result===f.tempInputReport;default:return false;}
}
export function timingProof(rows:TimingRecord[],fault:TimingFault,after=false){
 return TIMING_MODES.every(mode=>timingKinds.every(kind=>rows.some(r=>r.mode===mode&&r.kind===kind&&r.afterRepair===after&&validTimingRecord(r,fault))));
}
export function timingLatest(rows:TimingRecord[],r:TimingRecord){return [...rows.filter(x=>x.mode!==r.mode||x.kind!==r.kind||x.afterRepair!==r.afterRepair),r].slice(-24);}
export function timingRecordText(r:TimingRecord){
 const prefix=r.mode==='idle'?'A · 1000 об/мин':'B · 1500 об/мин';
 switch(r.kind){case 'command':return prefix+' · цель ЭБУ '+r.value+'° BTDC';
 case 'event':return prefix+' · искра '+r.spark.toFixed(2)+' мс, ВМТ '+r.tdc.toFixed(2)+' мс · '+Math.abs(r.angle).toFixed(1)+'° '+(r.angle>=0?'до':'после')+' ВМТ';
 case 'thermometer':return prefix+' · независимый термометр '+r.value+'°C';
 case 'ecuTemperature':return prefix+' · ЭБУ '+r.value+'°C · ограничение '+(r.limited?'активно':'не активно');
 case 'phase':return prefix+' · CKP/CMP относительно проверенного эталона: '+r.offset+'°';
 case 'input':return prefix+' · независимый отчёт: '+r.result;}
}
export type TrimFault='intakeLeak'|'fuelSupply';
export type TrimMode='warmup'|'idle'|'load';
export type TrimBank='B1'|'B2';
export const TRIM_MODES=['idle','load'] as const;
export const TRIM_PIDS=['stft','ltft','upstream','request'] as const;
export type TrimPid=(typeof TRIM_PIDS)[number];
export const trimNames:Record<TrimPid,string>={stft:'STFT · краткосрочная',ltft:'LTFT · обученная',upstream:'λ B1S1 · обратная связь',request:'Запрос подачи · индекс'};
export function trimMultiplier(stft:number,ltft:number){return Math.round((1+stft/100)*(1+ltft/100)*1e6)/1e6;}
export function trimFixture(fault:TrimFault,repaired:boolean,mode:TrimMode,adapted=false){
 const idle=mode==='idle',closed=mode!=='warmup',rpm=mode==='warmup'?1100:idle?800:2400,temp=mode==='warmup'?35:90,load=mode==='warmup'?28:idle?21:54;
 const beforeStft=fault==='intakeLeak'?(idle?18:3):(idle?4:17),beforeLtft=fault==='intakeLeak'?(idle?8:4):(idle?3:9);
 // After repair, the previously learned cell can persist before a documented model cycle.
 const ltft=repaired?(adapted?(idle?1:2):beforeLtft):beforeLtft;
 const stft=repaired?(adapted?(idle?1:0):Math.round((1.02/(1+ltft/100)-1)*1000)/10):beforeStft;
 const upstream=repaired?1:fault==='intakeLeak'?(idle?.99:1):(idle?1:1.02);
 const request=idle?40:100,actual=!repaired&&fault==='fuelSupply'&&!idle?64:request;
 const supply=12.4,feed=!repaired&&fault==='fuelSupply'&&!idle?9.8:supply,ground=0;
 return {closed,rpm,temp,load,ltft,stft,upstream,request,actual,supply,feed,ground};
}
export type TrimScan={kind:'pid';pid:TrimPid;bank:'B1';mode:'idle'|'load';value:number;rpm:number;load:number;temp:number;afterRepair:boolean;adapted:boolean};
export type TrimIndependent={kind:'flow';mode:'idle'|'load';request:number;actual:number;afterRepair:boolean}
 |{kind:'feed';mode:'idle'|'load';red:TrimNode;black:TrimNode;value:number;afterRepair:boolean};
export type TrimRecord=TrimScan|TrimIndependent;
export type TrimNode='source'|'feed'|'ground';
export const TRIM_NODES:TrimNode[]=['source','feed','ground'];
export const trimNodeLabel:Record<TrimNode,string>={source:'Источник +',feed:'Вход модельной нагрузки подачи',ground:'Масса нагрузки'};
export function trimVoltage(fault:TrimFault,repaired:boolean,mode:TrimMode,red:TrimNode,black:TrimNode){
 const f=trimFixture(fault,repaired,mode);
 const v={source:f.supply,feed:f.feed,ground:f.ground};
 return Math.round((v[red]-v[black])*100)/100;
}
export function validTrimRecord(r:TrimRecord,fault:TrimFault):boolean{
 if(!r||!TRIM_MODES.includes(r.mode)||typeof r.afterRepair!=='boolean')return false;
 if(r.kind==='pid'){if(r.bank!=='B1'||!TRIM_PIDS.includes(r.pid)||typeof r.adapted!=='boolean'||(!r.afterRepair&&r.adapted))return false;
 const f=trimFixture(fault,r.afterRepair,r.mode,r.adapted);
 return r.value===f[r.pid]&&r.rpm===f.rpm&&r.load===f.load&&r.temp===f.temp;}
 const f=trimFixture(fault,r.afterRepair,r.mode);
 if(r.kind==='flow')return r.request===f.request&&r.actual===f.actual;
 return r.kind==='feed'&&TRIM_NODES.includes(r.red)&&TRIM_NODES.includes(r.black)&&r.red!==r.black&&r.value===trimVoltage(fault,r.afterRepair,r.mode,r.red,r.black);
}
const includesPair=(r:{red:TrimNode;black:TrimNode},a:TrimNode,b:TrimNode)=>(r.red===a&&r.black===b)||(r.red===b&&r.black===a);
export function trimProof(rows:TrimRecord[],fault:TrimFault,after=false){
 return TRIM_MODES.every(mode=>{
 const r=rows.filter(x=>x.mode===mode&&x.afterRepair===after&&validTrimRecord(x,fault));
 return TRIM_PIDS.every(pid=>r.some(x=>x.kind==='pid'&&x.pid===pid&&x.adapted===after))&&r.some(x=>x.kind==='flow')&&r.some(x=>x.kind==='feed'&&includesPair(x,'source','ground'))&&r.some(x=>x.kind==='feed'&&includesPair(x,'feed','ground'))&&r.some(x=>x.kind==='feed'&&includesPair(x,'source','feed'));
 });
}
export function trimLatest(rows:TrimRecord[],r:TrimRecord){
 const same=(x:TrimRecord)=>x.kind===r.kind&&x.mode===r.mode&&x.afterRepair===r.afterRepair&&(x.kind==='pid'&&r.kind==='pid'?x.pid===r.pid&&x.adapted===r.adapted:x.kind==='feed'&&r.kind==='feed'?includesPair(x,r.red,r.black):true);
 return [...rows.filter(x=>!same(x)),r].slice(-48);
}
export function trimRecordText(r:TrimRecord){
 const prefix=r.mode==='idle'?'A · ХХ':'B · нагрузка';
 if(r.kind==='flow')return prefix+' · независимый стенд модели: запрос '+r.request+' / факт '+r.actual;
 if(r.kind==='feed')return prefix+' · '+trimNodeLabel[r.red]+' → '+trimNodeLabel[r.black]+' · '+r.value.toFixed(2)+' В';
 return prefix+' · B1 · '+trimNames[r.pid]+' '+(r.pid==='stft'||r.pid==='ltft'?(r.value>0?'+':'')+r.value+'%':r.value)+(r.afterRepair?' · '+(r.adapted?'обученная ячейка':'сохранённая адаптация'):'')+' · '+r.rpm+' об/мин, '+r.temp+'°C, нагрузка '+r.load+'%';
}
export type TrimState={mode:TrimMode;bank:TrimBank;adaptedModes:('idle'|'load')[];records:TrimRecord[]};
export function initialTrim():TrimState{return {mode:'idle',bank:'B1',adaptedModes:[],records:[]};}
export function validTrimState(t:TrimState,fault:TrimFault):boolean{
 return !!t&&['warmup','idle','load'].includes(t.mode)&&['B1','B2'].includes(t.bank)&&Array.isArray(t.adaptedModes)&&t.adaptedModes.length<=2&&new Set(t.adaptedModes).size===t.adaptedModes.length&&t.adaptedModes.every(m=>TRIM_MODES.includes(m))&&Array.isArray(t.records)&&t.records.length<=48&&t.records.every(r=>validTrimRecord(r,fault));
}
export function validTimingRows(rows:unknown,fault:TimingFault):rows is TimingRecord[]{return Array.isArray(rows)&&rows.length<=24&&rows.every(r=>validTimingRecord(r,fault));}
export const timingCursorFormat=(angle:number)=>Math.abs(angle).toFixed(1)+'° '+(angle>=0?'BTDC':'ATDC');
export const TRIM_POINT_MAP={trimSource:'source',trimFeed:'feed',trimGround:'ground'} as const;
export function isTrimPoint(p:string|null):p is keyof typeof TRIM_POINT_MAP{return typeof p==='string'&&Object.hasOwn(TRIM_POINT_MAP,p);}
