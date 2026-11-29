// Local browser QA only. Vite aliases the SDK here in serve-experiment-qa.mjs.
// This file is never imported by the application or production build.
export function createFlagsmithInstance(){
 const mode=new URLSearchParams(location.search).get('qaVariant')||'control';
 function record(message:string){
  let output=document.getElementById('qa-events');
  if(!output){output=document.createElement('aside');output.id='qa-events';output.setAttribute('aria-label','Local QA events');document.body.append(output);}
  const row=document.createElement('p');row.textContent=message;output.append(row);
 }
 const flag={enabled:true,value:mode,experiment:{inExperiment:true,id:1}};
 return {
  async identify(id:string){record('identity: '+id);},
  async init(){if(mode==='unavailable')throw new Error('QA: Flagsmith offline');},
  hasFeature(){return true;},getValue(){return mode;},
  getExperimentFlag(){record('exposure: '+mode);return flag;},
  trackEvent(event:string){record('conversion: '+event);},
  async flushEvents(){},async close(){record('closed');}
 };
}
