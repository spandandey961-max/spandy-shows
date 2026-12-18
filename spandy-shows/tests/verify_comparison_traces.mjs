import fs from 'node:fs';
import assert from 'node:assert/strict';
import {liveComparison} from '../src/comparison.ts';
const cases=JSON.parse(fs.readFileSync('.qa/comparison-traces.json','utf8'));
const result=[];
for(const c of cases){
 const snapshots=c.trace.steps.map(s=>({s,c:liveComparison(s,c.source)})).filter(x=>x.c);
 assert.ok(snapshots.length,c.language+' '+c.name+' has no comparisons');
 if(c.name==='binary'){
  assert.ok(snapshots.some(x=>x.c.items.some(i=>i.left.value.value===12&&i.right.value.value===38&&i.operator==='=='&&!i.result)),c.language+' first equality');
  assert.ok(snapshots.some(x=>x.c.items.some(i=>i.left.value.value===38&&i.right.value.value===38&&i.operator==='=='&&i.result)),c.language+' final equality');
 }
 if(c.name==='short')assert.ok(snapshots.every(x=>x.c.skipped),c.language+' unsafe subscript skipped');
 if(c.name==='matrix')assert.equal(snapshots[0].c.items[0].left.value.value,9);
 if(c.name==='sorting')assert.ok(snapshots.some(x=>x.c.items.some(i=>i.left.key&&i.right.key&&i.left.key!==i.right.key)));
 for(const {s,c:comparison} of snapshots)assert.deepEqual(liveComparison(s,c.source),comparison,'stable backward replay');
 result.push({language:c.language,name:c.name,repeat:c.repeat,comparisons:snapshots.length});
}
console.log(JSON.stringify(result,null,2));
fs.writeFileSync('.qa/comparison-resolver-results.json',JSON.stringify(result,null,2));
