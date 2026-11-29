import {useEffect,useRef,useState} from 'react';
import {createFlagsmithInstance} from '@flagsmith/flagsmith';
import {ExplorationSession,participantIdentity} from './experimentSession';

const consentKey='spandy-exploration-consent-v2';
type Consent='yes'|'no'|null;
function readConsent():Consent{try{const value=localStorage.getItem(consentKey);return value==='yes'||value==='no'?value:null}catch{return null}}

export function useVisualisationExperiment(visible:boolean){
 const [consent,setConsent]=useState<Consent>(readConsent),[mode,setMode]=useState('control'),[error,setError]=useState('');
 const [visitor,setVisitor]=useState(()=>{try{return participantIdentity(localStorage,()=>crypto.randomUUID())}catch{return ''}});
 const [ready,setReady]=useState(false),[switching,setSwitching]=useState(false);
 const client=useRef<ReturnType<typeof createFlagsmithInstance>|null>(null);
 const exposed=useRef(false),session=useRef(new ExplorationSession());
 useEffect(()=>{
  if(consent!=='yes')return;
  const key=import.meta.env.VITE_FLAGSMITH_ENVIRONMENT_KEY;
  if(!key||!visitor){setError('Experiment unavailable: environment key or local anonymous identity is unavailable.');return;}
  let active=true;
  const sdk=createFlagsmithInstance();client.current=sdk;
  const fail=(e:unknown)=>{if(active){setError(`Experiment unavailable: ${e instanceof Error?e.message:String(e)}`);setMode('control');setReady(false);exposed.current=false}};
  const flush=()=>{void sdk.flushEvents().catch(fail)};
  const hidden=()=>{if(document.visibilityState==='hidden')flush()};
  document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',flush);
  void (async()=>{
   await sdk.init({environmentID:key,enableEvents:true,onError:fail,fetch:(url:RequestInfo|URL,options?:RequestInit)=>fetch(url,{...options,keepalive:String(url).includes('/events')})});
   if(!active){await sdk.close(2000);return;}
   await sdk.identify(visitor);
   if(!active){await sdk.close(2000);return;}
   if(!sdk.hasFeature('trace_exploration_prompt'))throw new Error('trace_exploration_prompt is missing or disabled.');
   setError('');setReady(true);
  })().catch(fail);
  return()=>{active=false;if(client.current===sdk)client.current=null;exposed.current=false;document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',flush);void sdk.close(2000);};
 },[consent,visitor]);
 useEffect(()=>{
  if(!visible||!ready||consent!=='yes'||error||!client.current)return;
  const sdk=client.current,flag=sdk.getExperimentFlag('trace_exploration_prompt');
  if(!flag?.enabled||flag.experiment?.inExperiment!==true){exposed.current=false;setMode('control');return;}
  if(flag.value!=='control'&&flag.value!=='guided_prompt'){setError('Unsupported trace_exploration_prompt variation.');setMode('control');exposed.current=false;return;}
  exposed.current=true;setMode(flag.value);
  void sdk.flushEvents();
 },[visible,ready,consent,error,visitor]);
 function reset(){exposed.current=false;session.current=new ExplorationSession();setReady(false);setError('');setMode('control');}
 function choose(value:'yes'|'no'){
  try{localStorage.setItem(consentKey,value);reset();setConsent(value)}catch(e){setError(`Could not save consent: ${String(e)}`)}
 }
 async function newVisitor(){
  setSwitching(true);reset();
  try{
   const sdk=client.current;client.current=null;
   if(sdk){await sdk.flushEvents();await sdk.close(2000);}
   setVisitor(participantIdentity(localStorage,()=>crypto.randomUUID(),true));
  }catch(e){setError(`Could not create a new visitor: ${String(e)}`)}finally{setSwitching(false)}
 }
 function explore(run:string,step:number,totalSteps:number){
  const sdk=client.current;
  if(consent!=='yes'||!sdk||error||switching)return;
  session.current.explore(run,step,totalSteps,exposed.current,()=>{
   sdk.trackEvent('trace_explored');
   void sdk.flushEvents().catch(e=>setError(`Event delivery failed: ${String(e)}`));
  });
 }
 return {mode,error,explore,controls:import.meta.env.VITE_FLAGSMITH_ENVIRONMENT_KEY?<section className="step-explanation" aria-label="Visualization experiment consent">
  <p>{consent==='yes'?'You joined the visualization experiment.':'Optional visualization experiment: share an anonymous participant ID, assigned mode and trace exploration events with Flagsmith Cloud. Code, input and output are not sent.'}</p>
  <button className="small-button" disabled={switching} onClick={()=>choose(consent==='yes'?'no':'yes')}>{consent==='yes'?'Leave experiment':'Join experiment'}</button>
  {consent==='yes'&&<button className="small-button" disabled={switching} title="Demo: create another anonymous participant and reload flags. Assignment may repeat." onClick={()=>void newVisitor()}>New Visitor</button>}
  {consent===null&&<button className="small-button" onClick={()=>choose('no')}>No thanks</button>}
  {error&&<p role="status">{error} The standard visualization remains available.</p>}
 </section>:null};
}
