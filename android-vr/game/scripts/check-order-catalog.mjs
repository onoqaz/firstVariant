// Data integrity guard, not a test suite. Runs once before build; no HTTP and no TypeScript parser.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const c=JSON.parse(read('../src/data/orderCatalog.json'));
const {orders,faults,legacyV1,customers,vehicles,skills,families,campaignOrder}=c;
const keys=o=>Object.keys(o).sort();
const owns=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const unique=(items,label)=>assert.equal(new Set(items).size,items.length,label);
const nonempty=(s,label)=>assert.ok(typeof s==='string'&&s.trim(),label);
assert.equal(c.schemaVersion,1);
assert.ok(keys(orders).length>0);
assert.deepEqual(keys(orders),keys(legacyV1),'all v1 aliases belong to a known order');
unique(Object.values(faults).map(f=>f.uid),'fault UIDs');
for(const [key,f] of Object.entries(faults)){
 assert.match(f.uid,/^fault\.\d+$/);
 assert.ok(owns(families,f.family),'family for '+key);
 nonempty(f.title,'fault title '+key);
}
for(const [uid,row] of Object.entries(orders)){
 assert.match(uid,/^order\.\d+$/);
 const alias=legacyV1[uid],f=faults[alias.fault];
 assert.ok(f&&f.uid===row.faultUid,'legacy fault alias differs from canonical fault '+uid);
 assert.ok(Number.isSafeInteger(alias.seed)&&alias.seed>=0,'invalid legacy seed '+uid);
 nonempty(alias.caseId,'case alias '+uid);
 assert.ok(owns(customers,row.customerUid)&&owns(vehicles,row.vehicleUid)&&owns(skills,row.skillUid),'entity references '+uid);
 assert.match(row.customerUid,/^customer\.\d+$/);
 assert.match(row.vehicleUid,/^vehicle\.\d+$/);
 nonempty(customers[row.customerUid].name,'customer name '+uid);
 nonempty(vehicles[row.vehicleUid].name,'vehicle name '+uid);
 assert.match(vehicles[row.vehicleUid].color,/^#[0-9a-f]{6}$/i);
 nonempty(row.complaint,'complaint '+uid);
 nonempty(row.quote,'quote '+uid);
 assert.ok(Array.isArray(row.requiresCompleted),'prerequisites '+uid);
 unique(row.requiresCompleted,'duplicate prerequisites '+uid);
 assert.ok(row.requiresCompleted.every(id=>owns(orders,id)&&id!==uid),'unknown/self prerequisite '+uid);
}
unique(Object.values(legacyV1).map(a=>a.caseId),'case aliases');
unique(Object.values(legacyV1).map(a=>a.seed),'seed aliases');
assert.deepEqual(Object.values(legacyV1).map(a=>a.seed).sort((a,b)=>a-b),keys(orders).map((_,i)=>i),'current v1 facade expects dense stable seeds');
assert.deepEqual(Object.values(legacyV1).map(a=>a.fault).sort(),keys(faults),'current v1 CASES facade expects one order per legacy fault');
assert.deepEqual([...campaignOrder].sort(),keys(orders),'campaign is exact permutation of order UIDs');
const completed=new Set(),pending=new Set(keys(orders));
while(pending.size){
 const ready=[...pending].filter(id=>orders[id].requiresCompleted.every(p=>completed.has(p)));
 assert.ok(ready.length,'cyclic order prerequisites');
 for(const id of ready){pending.delete(id);completed.add(id);}
}
// Temporary reader for existing course table, removed once source metadata/mapping move to JSON.
const mapSource=read('../src/courseCoverage.ts');
const mapMatch=mapSource.match(/export const COURSE_MODULES:CourseModule\[\]=([\s\S]*?\n\]);/);
assert.ok(mapMatch,'course map source expected before TD-03 migration');
const modules=JSON.parse(mapMatch[1]);
const ids=new Set(Object.values(legacyV1).map(a=>a.caseId));
const linked=new Set(modules.flatMap(m=>m.cases));
assert.ok([...linked].every(id=>ids.has(id)),'course map contains orphan order');
assert.ok([...ids].every(id=>linked.has(id)),'unmapped order in course map');
console.log('Order catalog:',keys(orders).length,'orders,',keys(skills).length,'skills,',modules.length,'course modules; IDs and aliases consistent.');
