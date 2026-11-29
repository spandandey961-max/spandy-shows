import {createFlagsmithInstance} from '@flagsmith/flagsmith';
import {ExplorationSession} from '../src/experimentSession.ts';
import {checkExperiment} from './check-experiment.mjs';
import {writeFileSync,existsSync} from 'node:fs';
import {randomUUID,createHash} from 'node:crypto';
import assert from 'node:assert/strict';

// This key belongs only to Hackathon Simulation, never Development/Production.
const environment='LTGfm9SZwbqKowYKif6PPm';
const experiment=2958;
checkExperiment(environment,experiment);
const output='hackathon/synthetic-350-traffic.json';
if(existsSync(output))throw new Error('This batch has already run. Inspect the saved report instead of inflating the traffic.');
const batch='synthetic-350-'+randomUUID();
const report={kind:'SIMULATED ONLY',batch,environment,experiment,startedAt:new Date().toISOString(),method:'350 UUID synthetic identities. Assumed conversion probabilities: control 0.35 and guided_prompt 0.55. Artificial uplift is prescribed, not measured human behavior. A deterministic hash of each random UUID supplies its probability draw.',variants:{control:{exposures:0,conversions:0},guided_prompt:{exposures:0,conversions:0}},acceptedEvents:0,deliveries:0,participants:[]};
let next=0;
async function participant(i){
 const id=randomUUID();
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
  await sdk.init({environmentID:environment,enableEvents:true,fetch:checkedFetch,eventProcessorConfig:{maxBuffer:1000,flushInterval:60000},onError:e=>{failure=e}});
  if(failure)throw failure;
  await sdk.identify(id);
  if(failure)throw failure;
  const flag=sdk.getExperimentFlag('trace_exploration_prompt');
  assert.equal(flag?.experiment?.inExperiment,true);
  assert.equal(flag.experiment.id,experiment);
  const variant=flag.value;
  assert.ok(variant==='control'||variant==='guided_prompt');
  report.variants[variant].exposures++;
  const session=new ExplorationSession();let converted=false;
  const send=()=>{converted=true;sdk.trackEvent('trace_explored',{metadata:{traffic:'simulated',batch}})};
  const probability=variant==='control'?0.35:0.55;
  const draw=createHash('sha256').update(id).digest().readUInt32BE(0)/2**32;
  if(draw<probability)for(const step of [1,2,3])session.explore(id,step,8,true,send);
  if(converted)report.variants[variant].conversions++;
  await sdk.flushEvents();
  if(failure)throw failure;
  report.participants.push({id,variant,converted});
 }finally{await sdk.close(2000)}
}
writeFileSync(output,JSON.stringify({...report,status:'started — do not rerun'},null,2)+'\n');
const workers=await Promise.allSettled(Array.from({length:8},async()=>{while(next<350){const i=next++;await participant(i)}}));
const failures=workers.filter(result=>result.status==='rejected').map(result=>String(result.reason));
report.failures=failures;
report.status=failures.length?'failed — do not rerun':'complete';
writeFileSync(output,JSON.stringify(report,null,2)+'\n');
if(failures.length)throw new Error(failures.join('\n'));
assert.equal(report.acceptedEvents,350+report.variants.control.conversions+report.variants.guided_prompt.conversions,'Every exposure and conversion must be accepted');
report.finishedAt=new Date().toISOString();
report.participants.sort((a,b)=>a.id.localeCompare(b.id));
writeFileSync(output,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({...report,participants:`${report.participants.length} saved in ${output}`},null,2));
