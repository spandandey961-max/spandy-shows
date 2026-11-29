import {useEffect,useRef,useState} from 'react';
import {createFlagsmithInstance} from '@flagsmith/flagsmith';
import {ExplorationSession,participantIdentity} from './experimentSession';

const consentKey='spandy-exploration-consent-v2';
type Consent='yes'|'no'|null;
function readConsent():Consent{try{const value=localStorage.getItem(consentKey);return value==='yes'||value==='no'?value:null}catch{return null}}

export function useVisualisationExperiment(visible:boolean){
 const [consent,setConsent]=useState<Consent>(readConsent),[mode,setMode]=useState('control'),[error,setError]=useState('');
 const [ready,setReady]=useState(false);
 const client=useRef<ReturnType<typeof createFlagsmithInstance>|null>(null);
 const exposed=useRef(false),session=useRef(new ExplorationSession());
 useEffect(()=>{
  if(consent!=='yes')return;
  const key=import.meta.env.VITE_FLAGSMITH_ENVIRONMENT_KEY;
  if(!key){setError('Experiment unavailable: Development environment key is not configured.');return;}
  let active=true;
  const sdk=createFlagsmithInstance();client.current=sdk;
  const fail=(e:unknown)=>{if(active){setError(`Experiment unavailable: ${e instanceof Error?e.message:String(e)}`);setMode('control');exposed.current=false}};
  const flush=()=>{void sdk.flushEvents().catch(fail)};
  const hidden=()=>{if(document.visibilityState==='hidden')flush()};
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',flush);
  void (async()=>{
   const id=participantIdentity(localStorage,()=>crypto.randomUUID());
   await sdk.init({environmentID:key,identity:id,enableEvents:true,onError:fail});
   if(!active)return;
   if(!sdk.hasFeature('trace_exploration_prompt'))throw new Error('trace_exploration_prompt is missing or disabled.');
   const value=sdk.getValue('trace_exploration_prompt');
   if(value!=='control'&&value!=='guided_prompt')throw new Error(`Unsupported trace_exploration_prompt value: ${String(value)}`);
   setError('');setMode(value);setReady(true);
  })().catch(fail);
  return()=>{active=false;client.current=null;exposed.current=false;document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',flush);void sdk.close(1000);};
 },[consent]);
 useEffect(()=>{
  if(!visible||!ready||consent!=='yes'||error||!client.current)return;
  const flag=client.current.getExperimentFlag('trace_exploration_prompt');
  exposed.current=!!flag&&flag.enabled&&flag.value===mode&&flag.experiment?.inExperiment===true;
 },[visible,ready,consent,error,mode]);
 function choose(value:'yes'|'no'){
  try{localStorage.setItem(consentKey,value);exposed.current=false;session.current=new ExplorationSession();setReady(false);setError('');setMode('control');setConsent(value)}catch(e){setError(`Could not save consent: ${String(e)}`)}
 }
 function explore(run:string,step:number,totalSteps:number){
  const sdk=client.current;
  if(consent!=='yes'||!sdk||error)return;
  session.current.explore(run,step,totalSteps,exposed.current,()=>{
   sdk.trackEvent('trace_explored');
   void sdk.flushEvents().catch(e=>setError(`Event delivery failed: ${String(e)}`));
  });
 }
 return {mode,error,explore,controls:import.meta.env.VITE_FLAGSMITH_ENVIRONMENT_KEY?<section className="step-explanation" aria-label="Visualization experiment consent">
  <p>{consent==='yes'?'You joined the visualization experiment.':'Optional visualization experiment: share an anonymous participant ID, assigned mode and trace exploration events with Flagsmith Cloud. Code, input and output are not sent.'}</p>
  <button className="small-button" onClick={()=>choose(consent==='yes'?'no':'yes')}>{consent==='yes'?'Leave experiment':'Join experiment'}</button>
  {consent===null&&<button className="small-button" onClick={()=>choose('no')}>No thanks</button>}
  {error&&<p role="status">{error} The standard visualization remains available.</p>}
 </section>:null};
}
