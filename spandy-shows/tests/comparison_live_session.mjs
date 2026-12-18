import fs from 'node:fs';
import assert from 'node:assert/strict';
export async function attach(app,samples,qa){
 const page=await app.firstWindow(),checks=[],errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const button=n=>page.getByRole('button',{name:n,exact:true});
 async function jump(n){
  await page.locator('input[aria-label="Execution step"]').evaluate((el,n)=>{
   Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(n));
   el.dispatchEvent(new Event('input',{bubbles:true}));
  },n);
  await page.waitForTimeout(100);
 }
 async function show(c,repeat=1){
  await page.getByRole('tab',{name:({python:'Python',c:'C',cpp:'C++',java:'Java'})[c.language],exact:true}).click();
  await page.locator('.monaco-editor .view-lines').click();await page.keyboard.press('Control+A');
  await app.evaluate(({clipboard},source)=>clipboard.writeText(source),c.source);await page.keyboard.press('Control+V');await page.keyboard.press('ArrowRight');
  const pending=[],parts=[],net=[],start=Date.now();
  const listener=r=>{if(r.url().includes('/jobs/')){net.push({url:r.url(),ms:Date.now()-start});if(r.url().includes('/trace'))pending.push(r.json().then(p=>parts.push(p)).catch(()=>{}));}};
  page.on('response',listener);
  const created=page.waitForResponse(r=>r.url().endsWith('/jobs')&&r.request().method()==='POST');
  await button('Visualize').click();await created;await button('Stop execution').waitFor({state:'hidden'});await button('Run code').waitFor();await Promise.all(pending);page.off('response',listener);
  const steps=[];for(const part of parts)if(Array.isArray(part.steps))part.steps.forEach((s,i)=>steps[(part.stepOffset||0)+i]=s);
  const record={language:c.language,name:c.name,repeat,totalMs:Date.now()-start,firstTraceMs:net.find(n=>n.url.includes('/trace'))?.ms,serverMs:parts.at(-1)?.durationMs,steps:steps.length};
  assert.ok(steps.length);
  await button('Canvas').click();
  for(const flag of [false,true]){
   const state=c.states.find(s=>s.c.result===flag);if(!state)continue;
   await jump(state.i);assert.equal(await page.locator('.compare-result').innerText(),flag?'✓ True':'✕ False');
   await page.waitForTimeout(180);await page.screenshot({path:qa+'/preview2-'+c.language+'-'+c.name+'-'+flag+'.png'});
  }
  checks.push(record);return {record,states:c.states,steps};
 }
 return {app,page,checks,errors,jump,show};
}
