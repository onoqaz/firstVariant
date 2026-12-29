import {readFileSync} from 'node:fs';
// Actual runnable test configuration contains only stable order UID references.
// Legacy visible case codes are derived from the canonical alias table, not copied.
const raw=JSON.parse(readFileSync(new URL('./projects.json',import.meta.url),'utf8'));
const aliases=JSON.parse(readFileSync(new URL('../../game/src/data/entities/legacy/orderAliasesV1.json',import.meta.url),'utf8'));
if(!Array.isArray(raw)||new Set(raw.map(p=>p.name)).size!==raw.length||raw.some(p=>!/^\w+$/.test(p.name)||p.spec!==p.name+'.spec.mjs'||!Array.isArray(p.orders)||!p.orders.length))throw new Error('Invalid independent projects');
const all=raw.flatMap(p=>p.orders);
if(all.some(o=>!/^order\.\d+$/.test(o.uid)||Object.keys(o).length!==1||!aliases[o.uid]?.caseId)||new Set(all.map(o=>o.uid)).size!==all.length)throw new Error('Duplicate/invalid independent order UID');
export const projects=raw.map(p=>({...p,orders:p.orders.map(o=>({uid:o.uid,caseId:aliases[o.uid].caseId}))}));
export function scenarioRef(name,caseId){
 const project=projects.find(p=>p.name===name),order=project?.orders.find(o=>o.caseId===caseId);
 if(!order)throw new Error('Unknown configured scenario: '+name+'/'+caseId);
 return {...order};
}
