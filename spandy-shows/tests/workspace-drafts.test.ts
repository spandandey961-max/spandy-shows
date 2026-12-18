import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readWorkspace,saveWorkspace} from '../src/workspaceDrafts.ts';
import type {Example,Language} from '../src/types.ts';
const examples=Object.fromEntries(['python','java','c','cpp'].map(language=>[language,[{source:language,title:language,id:'default',category:'',description:''}]])) as Record<Language,Example[]>;
test('all four independent drafts survive save/reopen with input, arguments, files and saved ID',()=>{
 const values=new Map<string,string>();const storage={getItem:(key:string)=>values.get(key)||null,setItem:(key:string,value:string)=>{values.set(key,value)}};
 const workspace=readWorkspace(examples,storage);
 for(const language of ['python','java','c','cpp'] as Language[]){workspace.drafts[language]={source:'edited '+language,title:language,stdin:'input '+language,id:language,programArgs:'arg '+language,files:{'a.txt':'YQ=='},cppStandard:'c++23',nativeMode:'c'};}
 workspace.activeLanguage='java';saveWorkspace(workspace,storage);
 assert.deepEqual(readWorkspace(examples,storage),workspace);
});
test('legacy C++ draft migrates without losing code and corrupt storage cannot stop startup',()=>{
 const old={language:'c',nativeMode:'cpp',source:'old cpp',title:'Old',id:'42'};
 const migrated=readWorkspace(examples,{getItem:key=>key==='spandy-shows-draft'?JSON.stringify(old):null});
 assert.equal(migrated.activeLanguage,'cpp');assert.equal(migrated.drafts.cpp.source,'old cpp');
 assert.equal(readWorkspace(examples,{getItem:()=>'{bad json'}).activeLanguage,'python');
});
