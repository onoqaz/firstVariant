// Original fictional wiring paths inspired by the course modules 10–13.
// Labels teach notation, not a manufacturer-specific pinout or actual vehicle diagram.
export type School='de'|'asia'|'us';
export const SCHOOLS:School[]=['de','asia','us'];
export const SCHOOL_NAMES:Record<School,string>={de:'Немецкая',asia:'Японская/корейская',us:'Американская'};
export type NodeId='source'|'fuse'|'relay'|'connector'|'load'|'ground'|'other';
export interface DiagramNode{id:NodeId;label:string;detail:string;x:number;y:number}
export interface Diagram{school:School;nodes:DiagramNode[];edges:[NodeId,NodeId][];path:NodeId[]}
export const diagrams:Record<School,Diagram>={
 de:{school:'de',path:['source','fuse','relay','connector','load','ground'],edges:[['source','fuse'],['fuse','relay'],['relay','connector'],['connector','load'],['load','ground'],['fuse','other']],nodes:[
  {id:'source',label:'30 · питание',detail:'Постоянная шина',x:45,y:13},{id:'fuse',label:'F1',detail:'Учебная защита',x:45,y:61},{id:'relay',label:'K1',detail:'Контакт реле',x:45,y:109},{id:'connector',label:'X1',detail:'Разъём жгута',x:45,y:157},{id:'load',label:'L1 · лампа',detail:'Нагрузка',x:45,y:205},{id:'ground',label:'31 · масса',detail:'Возврат',x:45,y:253},{id:'other',label:'F2 · соседняя',detail:'Не та ветвь',x:215,y:109}]},
 asia:{school:'asia',path:['source','fuse','relay','connector','load','ground'],edges:[['source','fuse'],['fuse','relay'],['relay','connector'],['connector','load'],['load','ground'],['fuse','other']],nodes:[
  {id:'source',label:'B+ · питание',detail:'Постоянное',x:25,y:15},{id:'fuse',label:'J/B · F1',detail:'Блок шины',x:25,y:64},{id:'relay',label:'R1',detail:'Реле',x:182,y:64},{id:'connector',label:'J/C · C1',detail:'Соединитель',x:182,y:116},{id:'load',label:'L1 · лампа',detail:'Нагрузка',x:25,y:167},{id:'ground',label:'E1 · масса',detail:'Возврат',x:25,y:224},{id:'other',label:'F2 · соседняя',detail:'Другая цепь',x:182,y:224}]},
 us:{school:'us',path:['source','fuse','relay','connector','load','ground'],edges:[['source','fuse'],['fuse','relay'],['relay','connector'],['connector','load'],['load','ground'],['fuse','other']],nodes:[
  {id:'source',label:'HOT ALL TIMES',detail:'Шина питания',x:25,y:14},{id:'fuse',label:'Fuse F1',detail:'Защита',x:175,y:14},{id:'relay',label:'Relay R1',detail:'Условный контакт',x:175,y:76},{id:'connector',label:'C101',detail:'Учебный узел',x:25,y:138},{id:'load',label:'Lamp L1',detail:'Circuit 100',x:175,y:138},{id:'ground',label:'G101',detail:'Ground',x:175,y:205},{id:'other',label:'Circuit 200',detail:'Другая ветвь',x:25,y:260}]}
};
export interface TraceState{selected:NodeId[];done:boolean;message:string}
export const traceInitial=():TraceState=>({selected:[],done:false,message:'Проследи цепь от питания до массы, не уходя в соседнюю ветвь.'});
export function traceStep(state:TraceState,diagram:Diagram,node:NodeId):TraceState{
 if(state.done)return state;
 if(node!==diagram.path[state.selected.length])return {...state,message:'Это не очередной узел выбранной цепи. Посмотри, куда идёт соединительная линия.'};
 const selected=[...state.selected,node],done=selected.length===diagram.path.length;
 return {selected,done,message:done?'✓ Полный путь цепи доказан. Теперь можно выбирать осмысленные точки измерения.':'Узел записан. Продолжай по схеме.'};
}
