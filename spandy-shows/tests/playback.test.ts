import {test} from 'node:test';
import assert from 'node:assert/strict';
import {retainedStep,playbackOutput} from '../src/playback.ts';

test('background recording and completion preserve the manually selected step',()=>{
 assert.equal(retainedStep(0,205),0);
 assert.equal(retainedStep(12,205),12);
 assert.equal(retainedStep(12,13),12);
 assert.equal(retainedStep(12,205,40),40);
 assert.equal(retainedStep(12,5),4);
});
test('visual replay never exposes future output during preparation',()=>{
 assert.equal(playbackOutput('visualize',true,false,'first\n','first\nsecond\n'),'first\n');
 assert.equal(playbackOutput('visualize',false,false,'','complete\n'),'');
 assert.equal(playbackOutput('visualize',true,true,'','Name: '),'Name: ');
 assert.equal(playbackOutput('run',true,false,'','actual output\n'),'actual output\n');
 assert.equal(playbackOutput('run',false,false,'complete\n','old\n'),'complete\n');
});

import {changeSteps,nextChangeStep,lineStep} from '../src/playback.ts';
import type {Step} from '../src/types.ts';
test('navigation skips line-only steps and finds same-value writes only when recorded state changes',()=>{
 const step=(line:number,n:number,event='line')=>({index:line,event,location:{file:'main.c',line,phase:'before'},globals:{},frames:[{id:'f',name:'main',line,locals:{x:{kind:'primitive',type:'int',value:n}}}],objects:{},stdout:'',stderr:'',files:[],exception:null,returnValue:null,note:null}) as Step;
 const steps=[step(1,0),step(2,0),step(3,1),step(2,1),step(4,1,'completed')];
 assert.deepEqual(changeSteps(steps),[2,4]);assert.equal(nextChangeStep([2,4],2),4);assert.equal(nextChangeStep([2,4],4),null);
 assert.equal(lineStep(steps,2,1),3);assert.equal(lineStep(steps,2,4),1);assert.equal(lineStep(steps,99,0),null);assert.equal(lineStep(steps,0,0),null);
});
