// Build-generated source registry joined with separately authored gameplay links.
import generated from './data/generatedCourse.json';
import firstReadingIds from '../../../shared/course-first-reading.json';
export interface CourseModule{id:string;name:string;level:number|null;concepts:string;cases:string[];labs:string[];courseLabs:string[];specializations:string[];editorialReviewed:boolean;reviewStatus:string;next:string;file:string;sourceSha:string;question:string;questionSha:string;questionCount:number;figures:{path:string;width:number;height:number}[]}
export const COURSE_MODULES:readonly CourseModule[]=generated;
if(new Set(firstReadingIds).size!==firstReadingIds.length)throw Error('Duplicate first-reading module');
export const FIRST_READING_MODULES:readonly CourseModule[]=firstReadingIds.map(id=>{
 const module=COURSE_MODULES.find(m=>m.id===id);if(!module)throw Error('Unknown first-reading module '+id);return module;
});
export type CourseLabId='divider'|'pullup'|'pwm'|'reverse'|'schemeDe'|'schemeAsia'|'schemeUs';
export const COURSE_LAB_IDS:CourseLabId[]=['divider','pullup','pwm','reverse','schemeDe','schemeAsia','schemeUs'];
export function dividerVoltage(source:number,topOhms:number,bottomOhms:number):number{
 if(!Number.isFinite(source)||!Number.isFinite(topOhms)||!Number.isFinite(bottomOhms)||topOhms<=0||bottomOhms<0)return 0;
 return source*bottomOhms/(topOhms+bottomOhms);
}
export type PullupMode='normal'|'open'|'short';
export function pullupVoltage(mode:PullupMode):number{
 return mode==='open'?5:mode==='short'?0:dividerVoltage(5,10000,2500);
}
