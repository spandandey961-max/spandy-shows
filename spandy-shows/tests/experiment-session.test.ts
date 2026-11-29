import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ExplorationSession,participantIdentity} from '../src/experimentSession.ts';

test('participant identity survives a reload without creating another identifier',()=>{
 const values=new Map<string,string>();
 const storage={getItem:(key:string)=>values.get(key)||null,setItem:(key:string,value:string)=>{values.set(key,value)}};
 assert.equal(participantIdentity(storage,()=> 'participant-1'),'participant-1');
 assert.equal(participantIdentity(storage,()=>{throw new Error('must reuse stored identity')}),'participant-1');
 assert.equal(participantIdentity(storage,()=> 'participant-2',true),'participant-2');
 assert.equal(participantIdentity(storage,()=>{throw new Error('must reuse new identity')}),'participant-2');
});
test('exploration requires enrollment and three distinct steps, once per execution',()=>{
 const session=new ExplorationSession();let events=0;const send=()=>{events++};
 for(const step of [0,1,2])session.explore('run-1',step,8,false,send);
 assert.equal(events,0);
 for(const step of [0,0,1])session.explore('run-1',step,8,true,send);
 assert.equal(events,0);
 session.explore('run-1',2,8,true,send);assert.equal(events,1);
 for(const step of [1,2,3,4])session.explore('run-1',step,8,true,send);
 assert.equal(events,1);
 for(const step of [0,1,2])session.explore('run-2',step,8,true,send);
 assert.equal(events,2);
});

test('short traces, invalid destinations and repeated visits never convert',()=>{
 const session=new ExplorationSession();let events=0;const send=()=>events++;
 for(const step of [0,1,2])session.explore('short',step,3,true,send);
 for(const step of [-1,9,1.5,NaN,1,1,1])session.explore('long',step,8,true,send);
 assert.equal(events,0);
 session.explore('long',2,8,true,send);assert.equal(events,0);
 session.explore('long',3,8,true,send);assert.equal(events,1);
});
