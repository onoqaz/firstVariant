import {readFileSync} from 'node:fs';
// This is actual runnable test configuration, not a parallel hand-written
// dependency map. Both the runner and pipeline use these same project records.
export const projects=JSON.parse(readFileSync(new URL('./projects.json',import.meta.url),'utf8'));
if(!Array.isArray(projects)||new Set(projects.map(p=>p.name)).size!==projects.length||projects.some(p=>!/^\w+$/.test(p.name)||p.spec!==p.name+'.spec.mjs'||!Array.isArray(p.orders)||!p.orders.length))throw new Error('Invalid independent projects');
const all=projects.flatMap(p=>p.orders);
if(all.some(o=>!/^order\.\d+$/.test(o.uid)||!o.caseId)||new Set(all.map(o=>o.uid)).size!==all.length)throw new Error('Duplicate/invalid independent order UID');
export function scenarioRef(name,caseId){
 const project=projects.find(p=>p.name===name),order=project?.orders.find(o=>o.caseId===caseId);
 if(!order)throw new Error('Unknown configured scenario: '+name+'/'+caseId);
 return {...order};
}
