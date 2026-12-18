import {test} from 'node:test';
import assert from 'node:assert/strict';
import {programOptions,readSavedPrograms,withSavedProgram} from '../src/savedPrograms.ts';
import {clampSplit,readPreference,writePreference} from '../src/preferences.ts';
import {readWorkspace} from '../src/workspaceDrafts.ts';
import type {Example,Language} from '../src/types.ts';
test('program options survive JSON export and invalid attachments are rejected',()=>{
 const options={arguments:['two words','7'],files:{'input.txt':btoa('data')}};
 assert.deepEqual(programOptions(JSON.parse(JSON.stringify(options))),options);
 for(const invalid of [{arguments:['a\nb']},{files:{'../x':'YQ=='}},{files:{'a':'%%%'}},{files:{a:btoa('x'.repeat(262145))}}])assert.throws(()=>programOptions(invalid));
});
test('damaged library records cannot crash opening and valid records survive',()=>{
 const item={id:'x',title:'Keep',language:'cpp' as const,source:'int main(){}',selectedStep:0,created:1,arguments:['7'],files:{'x.txt':'YQ=='}};
 const read=(data:unknown)=>readSavedPrograms({getItem:()=>JSON.stringify(data)});
 assert.deepEqual(read({bad:true}),[]);assert.equal(read([null,{},item]).length,1);
 assert.deepEqual(read([item])[0].files,item.files);
 const full=Array.from({length:30},(_,i)=>({...item,id:String(i)}));
 assert.throws(()=>withSavedProgram(full,item),/full/);
 assert.equal(withSavedProgram(full,{...item,id:'1'}).length,30);assert.equal(full[29].id,'29');
});
test('divider clamps invalid values and respects both minimum pane widths',()=>{
 assert.equal(clampSplit(NaN),.44);assert.equal(clampSplit(-1),.28);assert.equal(clampSplit(2),.72);
 assert.equal(clampSplit(0,1000),.32);assert.equal(clampSplit(1,1000),.628);
});
test('blocked preferences fall back without throwing',()=>{
 const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
 Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw new Error('blocked');}});
 try{assert.equal(readPreference('theme','dark'),'dark');assert.doesNotThrow(()=>writePreference('theme','light'));assert.deepEqual(readSavedPrograms(),[]);
 const examples=Object.fromEntries(['python','java','c','cpp'].map(language=>[language,[{source:'code',title:'Default'}]])) as Record<Language,Example[]>;
 assert.equal(readWorkspace(examples).activeLanguage,'python');}
 finally{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else Reflect.deleteProperty(globalThis,'localStorage');}
});
