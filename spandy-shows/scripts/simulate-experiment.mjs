import {createFlagsmithInstance} from '@flagsmith/flagsmith';
import {ExplorationSession} from '../src/experimentSession.ts';
import {checkExperiment} from './check-experiment.mjs';
import {writeFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';

// This key belongs only to Hackathon Simulation, never Development/Production.
const environment='mKXmNpmmP3RRNTw5jZtsr9';
const experiment=2845;
checkExperiment(environment,experiment);
const output='hackathon/simulation-traffic.json';
if(existsSync(output))throw new Error('This batch has already run. Inspect the saved report instead of inflating the traffic.');
const batch='sim-20261129-prompt-v1';
const report={kind:'SIMULATED ONLY',batch,environment,experiment,startedAt:new Date().toISOString(),method:'400 synthetic identities. The same scripted exploration scenarios are applied to both variants, independent of assignment. No human behavior or uplift is inferred.',variants:{control:{exposures:0,conversions:0},guided_prompt:{exposures:0,conversions:0}},acceptedEvents:0,deliveries:0,participants:[]};
let next=0;
async function participant(i){
 const id=`${batch}-${String(i).padStart(4,'0')}`;
 let failure;
 const sdk=createFlagsmithInstance();
 const checkedFetch=async(url,options)=>{
  const response=await fetch(url,options);
  if(!response.ok)throw new Error(`Flagsmith HTTP ${response.status}: ${await response.text()}`);
  if(String(url).includes('/events')){
   const payload=JSON.parse(options.body);
   const events=Array.isArray(payload)?payload:payload.events;
   assert.ok(Array.isArray(events),'Expected an event batch');
   report.acceptedEvents+=events.length;report.deliveries++;
  }
  return response;
 };
 try{
  await sdk.init({environmentID:environment,identity:id,enableEvents:true,fetch:checkedFetch,eventProcessorConfig:{maxBuffer:1000,flushInterval:60000},onError:e=>{failure=e}});
  if(failure)throw failure;
  const flag=sdk.getExperimentFlag('trace_exploration_prompt');
  assert.equal(flag?.experiment?.inExperiment,true);
  assert.equal(flag.experiment.id,experiment);
  const variant=flag.value;
  assert.ok(variant==='control'||variant==='guided_prompt');
  report.variants[variant].exposures++;
  const session=new ExplorationSession();let converted=false;
  const send=()=>{converted=true;sdk.trackEvent('trace_explored',{metadata:{traffic:'simulated',batch}})};
  // Success, duplicate clicks, short trace and no manual exploration.
  if(i%4===0)for(const step of [1,2,3,3])session.explore(id,step,8,true,send);
  if(i%4===1)for(const step of [1,1,1])session.explore(id,step,8,true,send);
  if(i%4===2)for(const step of [0,1,2])session.explore(id,step,3,true,send);
  if(converted)report.variants[variant].conversions++;
  await sdk.flushEvents();
  report.participants.push({id,variant,converted,scenario:i%4});
 }finally{await sdk.close(2000)}
}
await Promise.all(Array.from({length:8},async()=>{while(next<400){const i=next++;await participant(i)}}));
assert.equal(report.acceptedEvents,500,'400 exposures plus 100 successful scripted conversions');
report.finishedAt=new Date().toISOString();
report.participants.sort((a,b)=>a.id.localeCompare(b.id));
writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({...report,participants:`${report.participants.length} saved in ${output}`},null,2));
