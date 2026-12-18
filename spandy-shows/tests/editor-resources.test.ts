import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pruneEditorModels,completionSymbols,completionIndex} from '../src/editorResources.ts';
const model=(length=100)=>({disposed:false,getValueLength:()=>length,dispose(){this.disposed=true;}});
test('inactive model cache is bounded and never disposes the active document',()=>{
 const models=new Map(Array.from({length:40},(_,i)=>[String(i),model()]));const active=models.get('0')!,old=models.get('1')!;
 pruneEditorModels(models,'0');assert.equal(models.size,24);assert.equal(active.disposed,false);assert.equal(old.disposed,true);
});
test('text budget evicts inactive models while retaining an oversized active model',()=>{
 const old=model(1000),active=model(5000),models=new Map([['old',old],['active',active]]);
 pruneEditorModels(models,'active',24,2000);assert.equal(old.disposed,true);assert.equal(active.disposed,false);assert.equal(models.size,1);
});
test('completion scans are cached per model version and refresh after editing or undo',()=>{
 let version=1,text='alpha beta alpha',reads=0;
 const m={getAlternativeVersionId:()=>version,getPositionAt:(offset:number)=>{assert.equal(offset,100000);return {lineNumber:1,column:text.length+1};},getValueInRange:()=>{reads++;return text;}};
 assert.deepEqual(completionSymbols(m),['alpha','beta']);completionSymbols(m);assert.equal(reads,1);
 version=2;text='gamma';assert.deepEqual(completionSymbols(m),['gamma']);version=1;text='alpha beta alpha';assert.deepEqual(completionSymbols(m),['alpha','beta']);assert.equal(reads,3);
});

test('completion index reuses its cache and refreshes on edits and language switches',()=>{
 let version=1,text='value=1 # prose',reads=0;
 const m={getAlternativeVersionId:()=>version,getPositionAt:()=>({lineNumber:1,column:text.length+1}),getValueInRange:()=>{reads++;return text;}};
 const a=completionIndex(m,'python');assert.ok(!a.counts.has('prose'));assert.equal(completionIndex(m,'python'),a);assert.equal(reads,1);
 completionIndex(m,'c');assert.equal(reads,2);version++;text='other=2';assert.ok(completionIndex(m,'python').counts.has('other'));assert.equal(reads,3);
});
