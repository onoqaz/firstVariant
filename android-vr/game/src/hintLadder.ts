// Design 38: affordance → optional broad hint → technique/condition → details.
// A profile is chosen by the system/family only, never the hidden fault variant.
import {inFamily,type Fault} from './data/orderCatalog';
import {text,type TextUid} from './data/texts';

type HintProfile='headlamp'|'ntc';
export type MentorHintPhase='diagnose'|'retest';
export type MentorHintCursor=Readonly<{phase:MentorHintPhase;level:1|2|3}>;
const profileFor=(fault:Fault):HintProfile|undefined=>inFamily(fault,'voltage-drop')||inFamily(fault,'open')?'headlamp':inFamily(fault,'ntc')?'ntc':undefined;
export const usesHintLadder=(fault:Fault)=>profileFor(fault)!==undefined;
const keys={
 headlamp:{goal:'text.hint.headlamp.goal',retestGoal:'text.hint.headlamp.retestGoal',broad:'text.hint.headlamp.broad',method:'text.hint.headlamp.method',retestBroad:'text.hint.headlamp.retestBroad',retestMethod:'text.hint.headlamp.retestMethod'},
 ntc:{goal:'text.hint.ntc.goal',retestGoal:'text.hint.ntc.retestGoal',broad:'text.hint.ntc.broad',method:'text.hint.ntc.method',retestBroad:'text.hint.ntc.retestBroad',retestMethod:'text.hint.ntc.retestMethod'}
} as const satisfies Record<HintProfile,Record<string,TextUid>>;
export function hintGoal(fault:Fault,after:boolean):string|undefined{
 const profile=profileFor(fault);return profile?text(keys[profile][after?'retestGoal':'goal']):undefined;
}
export function hintLevel(cursor:MentorHintCursor|undefined,phase:string):0|1|2|3{
 return cursor&&cursor.phase===phase?cursor.level:0;
}
export function nextHintCursor(cursor:MentorHintCursor|undefined,phase:MentorHintPhase):MentorHintCursor{
 return {phase,level:Math.min(3,hintLevel(cursor,phase)+1) as 1|2|3};
}
export function hintMethod(fault:Fault,cursor:MentorHintCursor):string|undefined{
 const profile=profileFor(fault);if(!profile||cursor.level===3)return;
 const after=cursor.phase==='retest';
 return text(keys[profile][cursor.level===1?(after?'retestBroad':'broad'):(after?'retestMethod':'method')]);
}
export function hintProgressText(cursor:MentorHintCursor|undefined,phase:string):string{
 const level=hintLevel(cursor,phase);
 return text(level===0?'text.hint.progress.initial':level===1?'text.hint.progress.broad':level===2?'text.hint.progress.method':'text.hint.progress.detail');
}
export function validMentorHint(value:unknown):value is MentorHintCursor{
 if(!value||typeof value!=='object')return false;
 const row=value as Partial<MentorHintCursor>;
 return (row.phase==='diagnose'||row.phase==='retest')&&(row.level===1||row.level===2||row.level===3);
}
