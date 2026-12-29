export type MotorPort='marker'|'contribution'|'aux';
export type MotorLead='S'|'C';
export type MotorMode='relative'|'pressure';
export type MotorFixture={lead:MotorLead;S:MotorPort|null;C:MotorPort|null;mode:MotorMode;captured:boolean;note:string};
export type MotorAction={type:'lead';lead:MotorLead}|{type:'port';port:MotorPort}|{type:'mode';mode:MotorMode}|{type:'capture'};
export const motorInitial=():MotorFixture=>({lead:'S',S:null,C:null,mode:'relative',captured:false,note:'Выбери канал и источник модели.'});
export const motorReady=(s:MotorFixture,active:boolean)=>active&&s.mode==='relative'&&s.S==='marker'&&s.C==='contribution';
export const motorCanRecord=(s:MotorFixture,active:boolean)=>motorReady(s,active)&&s.captured;
export function motorMove(s:MotorFixture,a:MotorAction,active:boolean):MotorFixture{
 if(a.type==='lead')return {...s,lead:a.lead};
 if(a.type==='port')return {...s,[s.lead]:a.port,lead:s.lead==='S'?'C':'S',captured:false,note:'Канал подключён; проверь назначение источника.'};
 if(a.type==='mode')return {...s,mode:a.mode,captured:false,note:a.mode==='relative'?'Сравниваем относительные индексы в одном режиме.':'Этот пост не измеряет давление. Выбери поддерживаемый режим.'};
 if(!active)return {...s,captured:false,note:'Для сравнения нужен работающий двигатель.'};
 if(!motorReady(s,active))return {...s,captured:false,note:s.mode!=='relative'?'Режим давления не поддерживается.':'Сопоставь канал синхронизации с фазовой меткой, канал вклада — с отчётом вклада.'};
 return {...s,captured:true,note:'Четыре сравнительных наблюдения получены в одном режиме.'};
}
