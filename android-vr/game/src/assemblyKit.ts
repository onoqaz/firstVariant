import {compatCost} from './compatCareer';
import type {GameState} from './model';

// Shared read-only catalog + small state operations. No world, save or reducer dependency.
type AssemblyPart={id:string;price:number;compatible:boolean};
type PartTable=Record<string,readonly AssemblyPart[]>;
type Group<C extends PartTable>=keyof C&string;
type Parts<C extends PartTable>=Partial<Record<Group<C>,string>>;
type Selected<C extends PartTable>={parts:Parts<C>};

export function assemblyKit<C extends PartTable>(data:{parts:C;labor:number;testing:number;budget:number}){
 const groups=Object.keys(data.parts) as Group<C>[];
 const find=(group:Group<C>,id:string|undefined):C[Group<C>][number]|undefined=>data.parts[group]?.find(p=>p.id===id) as C[Group<C>][number]|undefined;
 const part=(w:Selected<C>,group:Group<C>)=>find(group,w.parts[group]);
 const select=(w:Selected<C>,group:Group<C>,id:string)=>{
  const candidate=find(group,id);
  return candidate?{candidate,parts:{...w.parts,[group]:id}}:undefined;
 };
 const valid=(parts:unknown)=>!!parts&&typeof parts==='object'&&Object.entries(parts).every(([group,id])=>!!find(group as Group<C>,id as string));
 const cost=(w:Selected<C>)=>compatCost({part:groups.reduce((sum,g)=>sum+(part(w,g)?.price||0),0),adapter:0,labor:data.labor,testing:data.testing,delivery:0});
 return {groups,part,select,valid,cost,complete:(w:Selected<C>)=>groups.every(g=>!!part(w,g)),compatible:(w:Selected<C>)=>groups.every(g=>part(w,g)?.compatible),withinBudget:(w:Selected<C>)=>cost(w)<=data.budget};
}
export const withMember=<T>(list:readonly T[],value:T):T[]=>[...new Set([...list,value])];
export const uniqueSubset=<T>(list:unknown,allowed:readonly T[]):boolean=>Array.isArray(list)&&new Set(list).size===list.length&&list.every(x=>allowed.includes(x));

// The domain reducer owns readiness; the shared transition doesn't know what is being assembled.
export function assemblyPhase(s:Pick<GameState,'phase'|'repaired'>,before:{open:boolean},after:{open:boolean},ready:()=>boolean):Pick<GameState,'phase'|'repaired'>{
 const closed=before.open&&!after.open;
 return {phase:closed?'retest':after.open?'repair':s.phase,repaired:closed?ready():after.open?false:s.repaired};
}
