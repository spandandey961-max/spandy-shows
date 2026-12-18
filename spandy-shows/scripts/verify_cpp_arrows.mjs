import assert from 'node:assert/strict';
import fs from 'node:fs';
import {memoryAccesses} from '../src/memoryAccess.ts';
import {loopAccesses} from '../src/loopAccess.ts';

const fixture=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
let matrixOperations=0;
for(let i=1;i<fixture.matrix.trace.steps.length;i++){
 const accesses=memoryAccesses(fixture.matrix.trace.steps[i],fixture.matrix.trace.steps[i-1],fixture.matrix.source);
 const write=accesses.find(a=>a.kind==='written'&&a.label.startsWith('C[')&&a.operation);
 if(!write)continue;
 const reads=accesses.filter(a=>a.kind==='read');
 assert.equal(reads.filter(a=>a.label.startsWith('A[')).length,1);
 assert.equal(reads.filter(a=>a.label.startsWith('B[')).length,1);
 assert.ok(write.anchor);
 matrixOperations++;
}
assert.equal(matrixOperations,8,'Each matrix multiplication must identify both operands and its accumulator');
const passes=loopAccesses(fixture.range.trace,fixture.range.source);
const cells=new Set([...passes.values()].flat().map(a=>a.label));
assert.deepEqual([...cells].sort(),['values[0]','values[1]','values[2]']);
console.log(JSON.stringify({matrixOperations,rangeCells:[...cells]},null,2));
