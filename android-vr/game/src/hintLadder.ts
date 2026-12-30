// Design 38: affordance → optional broad hint → technique/condition → details.
// A profile is chosen by the system/family only, never the hidden fault variant.
import {familyFor,type FamilyId,type Fault} from './data/orderCatalog';
import {isElectronicIgnition} from './ignitionWork';
import {text,type TextUid} from './data/texts';

type HintProfile='headlamp'|'ignition-electronic'|Exclude<FamilyId,'voltage-drop'|'open'>;
export type MentorHintPhase='diagnose'|'retest';
export type MentorHintCursor=Readonly<{phase:MentorHintPhase;level:1|2|3}>;
export const hintProfileFor=(fault:Fault):HintProfile=>{if(isElectronicIgnition(fault))return 'ignition-electronic';const family=familyFor(fault);return family==='voltage-drop'||family==='open'?'headlamp':family;};
export const usesHintLadder=(fault:Fault)=>hintProfileFor(fault)!==undefined;
type HintField='goal'|'retestGoal'|'broad'|'method'|'retestBroad'|'retestMethod';
const key=(profile:HintProfile,field:HintField):TextUid=>`text.hint.${profile}.${field}`;
export function hintGoal(fault:Fault,after:boolean):string{
 return text(key(hintProfileFor(fault),after?'retestGoal':'goal'));
}
export function hintLevel(cursor:MentorHintCursor|undefined,phase:string):0|1|2|3{
 return cursor&&cursor.phase===phase?cursor.level:0;
}
export function nextHintCursor(cursor:MentorHintCursor|undefined,phase:MentorHintPhase):MentorHintCursor{
 return {phase,level:Math.min(3,hintLevel(cursor,phase)+1) as 1|2|3};
}
export function hintMethod(fault:Fault,cursor:MentorHintCursor):string|undefined{
 const profile=hintProfileFor(fault);if(!profile||cursor.level===3)return;
 const after=cursor.phase==='retest';
 return text(key(profile,cursor.level===1?(after?'retestBroad':'broad'):(after?'retestMethod':'method')));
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
