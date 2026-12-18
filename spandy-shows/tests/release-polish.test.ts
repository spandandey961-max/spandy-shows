import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filePreview,filePanels} from '../src/generatedFilePreview.ts';
import {isDefaultDraft,readWorkspace} from '../src/workspaceDrafts.ts';
import type {Example,Language} from '../src/types.ts';

test('malformed base64 is safe, binary image previews require actual magic bytes',()=>{
 assert.equal(filePreview('%%%'),null);
 assert.deepEqual(filePreview(''),{bytes:0,text:'',image:null});
 assert.equal(filePreview(btoa('not a PNG'))?.image,null);
 assert.equal(filePreview('iVBORw0KGgo=')?.image,'png');
 assert.equal(filePreview('/9j/')?.image,'jpeg');
 assert.equal(filePreview('AAE=')?.text,null);
 assert.equal(filePreview(btoa('line 1\nline 2'))?.text,'line 1\nline 2');
});
test('final file cards are not duplicated, editing hides both kinds of old file cards',()=>{
 assert.deepEqual(filePanels(false,true,true,true,true),{snapshots:false,generated:true});
 assert.deepEqual(filePanels(false,true,true,true,false),{snapshots:true,generated:false});
 assert.deepEqual(filePanels(false,true,false,true,true),{snapshots:true,generated:false});
 assert.deepEqual(filePanels(false,true,false,false,true),{snapshots:false,generated:false});
 assert.deepEqual(filePanels(true,true,false,true,true),{snapshots:false,generated:false});
 assert.deepEqual(filePanels(true,false,true,false,true),{snapshots:false,generated:false});
});
test('only a completely untouched destination draft can receive automatic pasted code',()=>{
 const examples=Object.fromEntries(['python','java','c','cpp'].map(language=>[language,[{id:'default',source:language,title:language,category:'',description:''}]])) as Record<Language,Example[]>;
 const draft=readWorkspace(examples,{getItem:()=>null}).drafts.cpp;
 assert.equal(isDefaultDraft(draft,examples.cpp[0]),true);
 for(const edit of [{source:'saved code'},{title:'Custom'},{stdin:'42'},{id:'saved-id'},{programArgs:'--check'},{files:{'a.txt':'YQ=='}},{cppStandard:'c++17' as const}])
  assert.equal(isDefaultDraft({...draft,...edit},examples.cpp[0]),false);
});

import {editorSize,themePreference} from '../src/preferences.ts';
test('appearance preferences tolerate damaged storage and editor size stays usable',()=>{
 assert.equal(editorSize('bad'),15);assert.equal(editorSize(100),22);assert.equal(editorSize(1),12);assert.equal(themePreference('unknown'),'system');assert.equal(themePreference('dark'),'dark');
});
