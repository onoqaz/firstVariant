// Original M07 and M08 training fixtures: window harness vs mechanical guide resistance.
// Electrical values are simplified and do not define real vehicle thresholds.
export type BodyFault='doorHarness'|'windowJam';
export type DoorPosition='A'|'B';
export type BodyRecord={kind:'voltage'|'current'|'motion'|'guide';position:DoorPosition;value:number;afterRepair:boolean};
export function bodyFixture(fault:BodyFault,repaired:boolean,position:DoorPosition,command:boolean){
 const guide=!repaired&&fault==='windowJam'?40:100;
 if(!command)return {voltage:0,current:0,motion:0,guide};
 if(!repaired&&fault==='doorHarness'&&position==='B')return {voltage:0,current:0,motion:0,guide};
 if(!repaired&&fault==='windowJam')return {voltage:12.4,current:10,motion:0,guide};
 return {voltage:12.4,current:4,motion:1,guide};
}
export function bodyProof(records:BodyRecord[],fault:BodyFault):boolean{
 const before=records.filter(r=>!r.afterRepair);
 return (['A','B'] as const).every(position=>(['voltage','current','motion'] as const).every(kind=>before.some(r=>r.position===position&&r.kind===kind&&r.value===bodyFixture(fault,false,position,true)[kind])))&&before.some(r=>r.kind==='guide'&&r.value===bodyFixture(fault,false,'A',false).guide);
}
export function bodyRetest(records:BodyRecord[]):boolean{
 const after=records.filter(r=>r.afterRepair);
 return (['A','B'] as const).every(position=>(['voltage','current','motion'] as const).every(kind=>after.some(r=>r.position===position&&r.kind===kind&&r.value===bodyFixture('doorHarness',true,position,true)[kind])))&&after.some(r=>r.kind==='guide'&&r.value===100);
}

export type BodyCheck={id:string;label:string;record?:BodyRecord};
const kinds=['voltage','current','motion'] as const;
const labels={voltage:'Напряжение',current:'Ток',motion:'Движение',guide:'Контроль направляющей'} as const;
// Summary of actual observations, not hidden fault state. Guide position is immaterial in this fixture.
export function bodyRecordKey(r:BodyRecord){return [r.afterRepair,r.kind,r.kind==='guide'?'any':r.position].join(':');}
export function bodyLatest(records:BodyRecord[]):BodyRecord[]{
 const latest=new Map<string,BodyRecord>();
 for(const r of records)latest.set(bodyRecordKey(r),r);
 return [...latest.values()];
}
export function bodyChecks(records:BodyRecord[],afterRepair:boolean):BodyCheck[]{
 const latest=bodyLatest(records).filter(r=>r.afterRepair===afterRepair);
 return [...(['A','B'] as const).flatMap(position=>kinds.map(kind=>({id:position+'-'+kind,label:labels[kind]+' · '+position,record:latest.find(r=>r.position===position&&r.kind===kind)}))),
 {id:'guide',label:'Независимый контроль направляющей',record:latest.find(r=>r.kind==='guide')}];
}
export function bodyMissingText(records:BodyRecord[],afterRepair:boolean):string{
 const missing=bodyChecks(records,afterRepair).filter(c=>!c.record);
 if(!missing.length)return '';
 const electrical=missing.filter(c=>c.id!=='guide');
 const items=electrical.length?'Не записаны '+(afterRepair?'после':'до')+' ремонта: '+electrical.map(c=>c.label).join(', ')+'. Подключи питание цепи, выбери указанное положение двери и подай команду приводу. V⎓ — щупы на привод +/−; ток — клещи на отдельном проводе; движение — кнопка наблюдения.':'';
 const guide=missing.some(c=>c.id==='guide')?'Не хватает независимого контроля направляющей '+(afterRepair?'после':'до')+' ремонта: останови привод, отключи питание цепи, затем нажми «Независимый контроль направляющей».':'';
 return [items,guide].filter(Boolean).join(' ');
}
export function bodyDiagnosisFeedback(records:BodyRecord[],fault:BodyFault):string{
 const actual=bodyChecks(records,false);
 const at=(id:string)=>actual.find(c=>c.id===id)?.record?.value;
 const missing=bodyMissingText(records,false);
 let contradiction='';
 if(fault==='windowJam'&&at('B-voltage')===0&&at('B-current')===0){
  contradiction='В положении B записаны 0 В и 0 А: питание привода исчезает. В этой цепи при механическом препятствии напряжение сохраняется, ток возрастает, а движения нет.';
 }else if(fault==='doorHarness'&&at('B-voltage')===12.4&&at('B-current')===10&&at('B-motion')===0){
  contradiction='В положении B записаны 12,4 В, повышенный ток 10 А и отсутствие движения. Питание не исчезает: гипотеза потери питания не подтверждается. Сравни с независимым механическим наблюдением.';
 }else if(at('guide')===100&&fault==='windowJam'){
  contradiction='Независимый контроль направляющей 100/100 показывает свободный ход в этой модели; механическое препятствие не подтверждено.';
 }else if(at('guide')===40&&fault==='doorHarness'){
  contradiction='Независимый контроль направляющей 40/100 показывает ограниченный ход в этой модели; сравни это с наличием питания и током.';
 }
 return [contradiction,missing].filter(Boolean).join(' ')||'Эти записи не подтверждают выбранную причину. Сравни напряжение, ток и движение при команде в A/B с независимым контролем направляющей.';
}
