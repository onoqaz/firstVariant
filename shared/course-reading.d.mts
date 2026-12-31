export interface CourseReadingReference {
 kind:'practice'|'details'|'required';
 key?:string;
 label?:string;
 body:string;
}
export function splitCourseReading(markdown:string):{core:string;references:CourseReadingReference[]};
export function renderCourseReading(markdown:string):string;
export function courseReadingWords(markdown:string):number;
export function unicodeChars(text:string):number;
