import {test} from 'node:test';
import assert from 'node:assert/strict';
import {structures} from '../src/dsaViews.ts';
import {depthStep,timelineEvents} from '../src/playback.ts';
import {decodeText,encodeText} from '../src/editorFiles.ts';
import {errorHint} from '../src/errorHints.ts';
import type {Step,MemoryObject} from '../src/types.ts';
const base:Step={index:0,event:'line',location:null,frames:[],globals:{},objects:{},stdout:'',stderr:'',exception:null,returnValue:null,note:null};
test('structure views preserve cycles and require explicit graph interpretation',()=>{
 const node=(id:string,next:string):MemoryObject=>({id,kind:'memory',type:'Node',items:[],entries:[],fields:{value:{kind:'primitive',type:'int',value:7},next:{kind:'reference',type:'Node*',ref:next}},truncated:false});
 const list=structures({...base,objects:{a:node('a','b'),b:node('b','a')}})[0];
 assert.equal(list.nodes.length,2);assert.equal(list.edges.length,2);
 const row=(id:string,value:number):MemoryObject=>({id,kind:'sequence',type:'list',items:[{kind:'primitive',type:'int',value}],entries:[],fields:{},truncated:false});
 const graph={...row('g',0),items:[{kind:'reference' as const,type:'list',ref:'r0'},{kind:'reference' as const,type:'list',ref:'r1'}]};
 const step={...base,objects:{g:graph,r0:row('r0',1),r1:row('r1',0)}};
 assert.equal(structures(step).length,0);assert.equal(structures(step,true)[0].edges.length,2);
});
test('step over and out follow recorded call depth and timeline marks actual output',()=>{
 const frame={id:'f',name:'main',line:1,locals:{}};
 const steps=[{...base,frames:[frame]},{...base,frames:[frame,{...frame,id:'g'}]},{...base,frames:[frame],stdout:'ok\n'},{...base,event:'completed',frames:[]}];
 assert.equal(depthStep(steps,0,false),2);assert.equal(depthStep(steps,0,true),3);assert.equal(timelineEvents(steps)[0].kind,'output');
});
test('editable attachments retain Unicode and reject binary data; hints retain raw-error independence',()=>{
 assert.equal(decodeText(encodeText('hello नमस्ते\n')), 'hello नमस्ते\n');assert.equal(decodeText('AAE='),null);assert.equal(decodeText('invalid!'),null);
 assert.match(errorHint('IndexError: list index out of range')||'',/index/i);assert.equal(errorHint('unrecognized custom diagnostic'),null);
});
