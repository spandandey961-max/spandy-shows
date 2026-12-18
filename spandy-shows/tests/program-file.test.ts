import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readProgramFile} from '../src/programFile.ts';
import {describeStep} from '../src/stepDetails.ts';
import type {Step} from '../src/types.ts';

test('device imports recognize all four source extensions without the active tab affecting them',()=>{
 for(const [name,language] of [['hello.py','python'],['Main.java','java'],['hello.c','c'],['hello.CPP','cpp']]){
  const p=readProgramFile({name,source:'// sample source'},'python');assert.equal(p.language,language);assert.equal(p.source,'// sample source');
 }
});
test('saved exports retain input, arguments, files and C++ standard on device import',()=>{
 const p={format:'spandy-shows-program',title:'Unicode नमस्ते',language:'cpp',source:'int main(){}',stdin:'12',arguments:['5'],files:{'data.txt':btoa('56')},cppStandard:'c++23',selectedStep:9};
 const loaded=readProgramFile({name:'test.spandy.json',source:JSON.stringify(p)});
 for(const key of ['title','language','source','stdin','arguments','files','cppStandard','selectedStep'] as const)assert.deepEqual(loaded[key],p[key]);
 assert.throws(()=>readProgramFile({name:'bad.spandy.json',source:'{}'}));
 assert.throws(()=>readProgramFile({name:'bad.py',source:'  '}));
 assert.throws(()=>readProgramFile({name:'bad.spandy.json',source:JSON.stringify({...p,files:{'../oops':'AA=='}})}));
});
test('next instruction describes captured comparisons without changing execution state',()=>{
 for(const file of ['main.py','Main.java','main.c','main.cpp']){
  const step:Step={index:0,event:'line',location:{file,line:1,phase:'before'},frames:[],globals:{x:{kind:'primitive',type:'int',value:3}},objects:{},stdout:'',stderr:'',exception:null,returnValue:null,note:null};
  const before=JSON.stringify(step),source=file.endsWith('.py')?'if x < 5:':'if (x < 5) {';
  assert.match(describeStep(step,undefined,source).instruction,/3.*5.*true/);assert.equal(JSON.stringify(step),before);
  assert.equal(describeStep({...step,event:'completed'},step,source).instruction,'');
 }
});
