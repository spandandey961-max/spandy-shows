import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {liveComparison} from '../src/comparison.ts';
const require=createRequire('C:/Users/spand/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/package.json'),{_electron}=require('playwright/test');
const root=path.resolve('../../..'),qa=path.resolve('.qa');
const cases=JSON.parse(fs.readFileSync('.qa/extended-comparison-traces.json','utf8')).filter(c=>c.repeat===0);
const errors=[],report=[];let geometryChecks=0;
const app=await _electron.launch({executablePath:path.join(root,'outputs/Spandy-Shows-1.4.5-Comparison-Preview-6/Spandy Shows/Spandy Shows.exe'),args:['--no-integration','--data-dir='+path.join(qa,'preview6-extended-ui-'+Date.now())],timeout:90000});
try{
 const page=await app.firstWindow();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));await page.waitForURL('spandy://app/**');await page.locator('.monaco-editor .view-lines').waitFor();
 await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:'));w.setBounds({width:1600,height:1000});w.webContents.setBackgroundThrottling(false);});
 const button=n=>page.getByRole('button',{name:n,exact:true});
 async function jump(n){await page.locator('input[aria-label="Execution step"]').evaluate((el,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(n));el.dispatchEvent(new Event('input',{bubbles:true}));},n);await page.waitForTimeout(200);}
 async function geometry(){
  const result=await page.evaluate(()=>{
   const root=document.querySelector('.diagram'),b=root.getBoundingClientRect(),scale=b.width/root.offsetWidth,errors=[];
   const ports=[...root.querySelectorAll('.compare-port')].map(n=>n.getBoundingClientRect());
   if(new Set(ports.map(r=>r.left+':'+r.top)).size!==ports.length)errors.push('comparison ports overlap');
   const paths=[...root.querySelectorAll('path[data-arrow-id^="compare:"]')];
   for(const p of root.querySelectorAll('path[data-arrow-id]'))if(/[LHV]/.test(p.getAttribute('d')))errors.push('rectangular route');

   for(const p of paths){
    if(!/[CQ]/.test(p.getAttribute('d'))||p.getAttribute('d').includes('NaN'))errors.push('bad curve');
    const t=root.querySelector('[data-memory-target="'+CSS.escape(p.dataset.referenceTarget)+'"]');if(!t){errors.push('missing port');continue;}
    const r=t.getBoundingClientRect(),end=p.getPointAtLength(p.getTotalLength()),x=b.left+end.x*scale,y=b.top+end.y*scale;
    if(x<r.left-3||x>r.right+3||y<r.top-3||y>r.bottom+3)errors.push('detached curve');
    const card=t.closest('[data-card-id]').getBoundingClientRect();
    if(Math.abs(r.top-card.top)>5)errors.push('comparison port is not on top of card');
    const before=p.getPointAtLength(Math.max(0,p.getTotalLength()-2));
    if(end.y<before.y)errors.push('comparison arrow does not arrive from above');
    for(let i=1;i<40;i++){const point=p.getPointAtLength(p.getTotalLength()*i/40),px=b.left+point.x*scale,py=b.top+point.y*scale;if(px>card.left+2&&px<card.right-2&&py>card.top+2&&py<card.bottom-2){errors.push('curve crosses comparison content');break;}}
   }
   return {errors,count:paths.length};
  });
  assert.deepEqual(result.errors,[]);geometryChecks+=result.count;
 }
 for(const c of cases){
  await page.getByRole('tab',{name:({python:'Python',java:'Java',c:'C',cpp:'C++'})[c.language],exact:true}).click();
  await page.locator('.monaco-editor .view-lines').click();await page.keyboard.press('Control+A');await page.evaluate(source=>{const data=new DataTransfer();data.setData('text/plain',source);document.activeElement.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))},c.source);await page.keyboard.press('ArrowRight');
  const created=page.waitForResponse(r=>r.url().endsWith('/jobs')&&r.request().method()==='POST');await button('Visualize').click();const posted=await created;assert.equal(posted.request().postDataJSON().source.replaceAll('\r','').trim(),c.source.trim());await button('Stop execution').waitFor({state:'hidden'});await button('Run code').waitFor();
  const states=c.trace.steps.map((s,i)=>({i,value:liveComparison(s,c.source)})).filter(s=>s.value);
  assert.ok(states.length,c.name);
  for(const mode of ['Classic','Canvas']){
   await button(mode).click();
   for(const state of [...states,...states.toReversed()]){
    await jump(state.i);assert.equal(await page.locator('.compare-result').innerText(),state.value.result?'✓ True':'✕ False');
    const border=await page.locator('.comparison-card').evaluate(e=>getComputedStyle(e).borderTopColor);
    const [r,g]=border.match(/[\d.]+/g).map(Number);assert.equal(state.value.result?g>r:r>g,true,'wrong result color');
    await geometry();
   }
  }
  if(c.name==='compound-both'){
   await button('Canvas').click();await jump(states[0].i);
   for(const selector of ['.comparison-card > header','.frame-card > header']){
    const header=page.locator(selector).first(),b=await header.boundingBox();
    await page.mouse.move(b.x+20,b.y+10);await page.mouse.down();await page.mouse.move(b.x+74,b.y+46,{steps:6});await page.mouse.up();await page.waitForTimeout(80);await geometry();
   }
   await button('Reset layout').click();await page.getByRole('combobox',{name:'Appearance'}).selectOption('light');await page.waitForTimeout(200);await geometry();await page.getByRole('combobox',{name:'Appearance'}).selectOption('dark');
   await page.screenshot({path:path.join(qa,'extended-'+c.language+'-compound.png')});
  }
  await jump(c.trace.steps.length-1);assert.equal(await page.locator('.comparison-card').count(),0);assert.equal(await page.locator('path[data-arrow-id^="compare:"]').count(),0);
  report.push({language:c.language,name:c.name,states:states.length,passed:true});console.log(c.language,c.name,'UI PASS',states.length);
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(qa,'preview6-preview6-extended-ui-results.json'),JSON.stringify({report,geometryChecks,errors},null,2));
}finally{await app.close();}


