// Original fictional wiring paths inspired by the course modules 10–13.
// Labels teach notation, not a manufacturer-specific pinout or actual vehicle diagram.
export type School='de'|'asia'|'us';
export const SCHOOLS:School[]=['de','asia','us'];
export const SCHOOL_NAMES:Record<School,string>={de:'Немецкая',asia:'Японская/корейская',us:'Американская'};
export type NodeId='source'|'fuse'|'relay'|'connector'|'load'|'ground'|'other';
export interface DiagramNode{id:NodeId;label:string;detail:string;x:number;y:number}
export interface Diagram{school:School;nodes:DiagramNode[];edges:[NodeId,NodeId][];path:NodeId[]}
// Common measured drawing envelope. All wire paths use port edges, never
// label-centres, and no electrical line should pass behind an unrelated node.
export const SCHEMATIC_LAYOUT={width:340,height:350,nodeWidth:144,nodeHeight:44} as const;
const path:NodeId[]=['source','fuse','relay','connector','load','ground'];
const edges:[NodeId,NodeId][]=[['source','fuse'],['fuse','relay'],['relay','connector'],['connector','load'],['load','ground'],['fuse','other']];
export const diagrams:Record<School,Diagram>={
 de:{school:'de',path,edges,nodes:[
  {id:'source',label:'30 · питание',detail:'Постоянная шина',x:14,y:10},{id:'fuse',label:'F1',detail:'Защита цепи',x:14,y:66},{id:'relay',label:'K1',detail:'Контакт реле',x:14,y:122},{id:'connector',label:'X1',detail:'Разъём жгута',x:14,y:178},{id:'load',label:'L1 · лампа',detail:'Нагрузка',x:14,y:234},{id:'ground',label:'31 · масса',detail:'Возврат',x:14,y:290},{id:'other',label:'F2 · соседняя',detail:'Другая ветвь',x:182,y:66}]},
 asia:{school:'asia',path,edges,nodes:[
  {id:'source',label:'B+ · питание',detail:'Постоянное',x:14,y:10},{id:'fuse',label:'J/B · F1',detail:'Блок шины',x:14,y:66},{id:'relay',label:'R1',detail:'Реле',x:182,y:66},{id:'connector',label:'J/C · C1',detail:'Соединитель',x:182,y:122},{id:'load',label:'L1 · лампа',detail:'Нагрузка',x:182,y:178},{id:'ground',label:'E1 · масса',detail:'Возврат',x:182,y:234},{id:'other',label:'F2 · соседняя',detail:'Другая цепь',x:14,y:122}]},
 us:{school:'us',path,edges,nodes:[
  {id:'source',label:'HOT ALL TIMES',detail:'Шина питания',x:14,y:10},{id:'fuse',label:'Fuse F1',detail:'Защита',x:182,y:10},{id:'relay',label:'Relay R1',detail:'Условный контакт',x:182,y:83},{id:'connector',label:'C101',detail:'Условный разъём',x:182,y:139},{id:'load',label:'Lamp L1',detail:'Circuit 100',x:14,y:139},{id:'ground',label:'G101',detail:'Ground',x:14,y:195},{id:'other',label:'Circuit 200',detail:'Другая ветвь',x:14,y:83}]}
};

type WirePoint=readonly [number,number];
export function schematicWirePoints(diagram:Diagram,a:NodeId,b:NodeId):WirePoint[]{
 const from=diagram.nodes.find(n=>n.id===a)!,to=diagram.nodes.find(n=>n.id===b)!;
 const {nodeWidth:w,nodeHeight:h}=SCHEMATIC_LAYOUT;
 const fx=from.x+w/2,fy=from.y+h/2,tx=to.x+w/2,ty=to.y+h/2;
 if(from.x===to.x)return [[fx,from.y+h],[tx,to.y]];
 if(from.y===to.y)return fx<tx?[[from.x+w,fy],[to.x,ty]]:[[from.x,fy],[to.x+w,ty]];
 // The US branch shares its fuse output with the relay (neutral junction at
 // y=69). Use a horizontal segment in the gap, not a diagonal through labels.
 if(diagram.school==='us'&&a==='fuse'&&b==='other')return [[fx,from.y+h],[fx,69],[tx,69],[tx,to.y]];
 throw new Error('Неподдерживаемая геометрия провода: '+diagram.school+' '+a+' '+b);
}
export function schematicWirePath(diagram:Diagram,a:NodeId,b:NodeId):string{
 return schematicWirePoints(diagram,a,b).map(([x,y],i)=>(i?'L':'M')+x+' '+y).join(' ');
}
export interface TraceState{selected:NodeId[];done:boolean;message:string}
export const traceInitial=():TraceState=>({selected:[],done:false,message:'Проследи цепь от питания до массы, не уходя в соседнюю ветвь.'});
export function traceStep(state:TraceState,diagram:Diagram,node:NodeId):TraceState{
 if(state.done)return state;
 if(node!==diagram.path[state.selected.length])return {...state,message:'Это не очередной узел выбранной цепи. Посмотри, куда идёт соединительная линия.'};
 const selected=[...state.selected,node],done=selected.length===diagram.path.length;
 return {selected,done,message:done?'✓ Полный путь цепи доказан. Теперь можно выбирать осмысленные точки измерения.':'Узел записан. Продолжай по схеме.'};
}
