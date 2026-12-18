import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {liveComparison} from '../src/comparison.ts';
const require=createRequire('C:/Users/spand/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/package.json');
const {_electron}=require('playwright/test');
const root=path.resolve('../../..'),qa=path.resolve('.qa');
const cases=JSON.parse(fs.readFileSync('.qa/comparison-traces.json','utf8')).filter(c=>c.repeat===0&&(!process.env.SPANDY_UI_PROGRAM||c.name===process.env.SPANDY_UI_PROGRAM));
const errors=[],report=[];
const app=await _electron.launch({executablePath:process.env.SPANDY_QA_EXE||path.join(root,'outputs/Spandy-Shows-1.4.5-Live-Comparison/Spandy Shows/Spandy Shows.exe'),args:['--no-integration','--data-dir='+path.join(qa,'desktop-profile-'+Date.now())],timeout:90000});
try{
 const page=await app.firstWindow();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));await page.waitForURL('spandy://app/**');await page.locator('.monaco-editor .view-lines').waitFor();
 await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:'));w.setBounds({width:1600,height:1000});w.webContents.setBackgroundThrottling(false);});
 const button=n=>page.getByRole('button',{name:n,exact:true});
 const jump=async n=>{await page.locator('input[aria-label="Execution step"]').evaluate((el,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,String(n));el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));},n);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
 for(const c of cases){
  const lang={python:'Python',java:'Java',c:'C',cpp:'C++'}[c.language];
  await page.getByRole('tab',{name:lang,exact:true}).click();await page.locator('.monaco-editor .view-lines').click();await page.keyboard.press('Control+A');await app.evaluate(({clipboard},s)=>clipboard.writeText(s),c.source);await page.keyboard.press('Control+V');await page.keyboard.press('ArrowRight');
  if(process.env.SPANDY_UI_RUN_ONLY){
   const created=page.waitForResponse(r=>r.url().endsWith('/jobs')&&r.request().method()==='POST');
   await button('Run code').click();await created;await button('Stop execution').waitFor({state:'hidden'});await button('Run code').waitFor();
   assert.equal((await page.locator('.console pre').innerText()).trim(),c.expected);
   assert.equal(await page.locator('.comparison-card').count(),0);
   report.push({language:c.language,program:c.name,mode:'Run code',result:'passed'});console.log(lang,c.name,'RUN UI PASS');continue;
  }
  const created=page.waitForResponse(r=>r.url().endsWith('/jobs')&&r.request().method()==='POST');
  await button('Visualize').click();await created;await button('Stop execution').waitFor({state:'hidden'});await button('Run code').waitFor();
  assert.equal(await page.locator('.diagnostics .error').count(),0);
  const states=c.trace.steps.map((s,i)=>({i,value:liveComparison(s,c.source)})).filter(x=>x.value);
  for(const mode of ['Classic','Canvas']){
   await button(mode).click();
   for(const state of [states.find(x=>!x.value.result)||states[0],states.find(x=>x.value.result)||states[0]]){
    await jump(state.i);await page.locator('.comparison-card').waitFor();
    assert.equal(await page.locator('.comparison-card .compare-result').innerText(),state.value.result?'✓ True':'✕ False',lang+' '+c.name+' '+state.i);
    assert.equal(await page.locator('.compare-grid').count(),state.value.items.length);
    await page.waitForTimeout(90);
    const geometry=await page.evaluate(()=>{
     const root=document.querySelector('.diagram'),box=root.getBoundingClientRect(),scale=box.width/root.offsetWidth,errors=[];
     const card=root.querySelector('.comparison-card'),b=card.getBoundingClientRect();
     for(const other of root.querySelectorAll('[data-card-id]:not(.comparison-card)')){
      const r=other.getBoundingClientRect();if(b.left<r.right-1&&b.right>r.left+1&&b.top<r.bottom-1&&b.bottom>r.top+1)errors.push('card overlap');
     }
     for(const p of root.querySelectorAll('path[data-arrow-id^="compare:"]')){
      if(!/[CQ]/.test(p.getAttribute('d')))errors.push('not curved');
      const target=root.querySelector('[data-memory-target="'+CSS.escape(p.dataset.referenceTarget)+'"]'),r=target.getBoundingClientRect(),end=p.getPointAtLength(p.getTotalLength()),x=box.left+end.x*scale,y=box.top+end.y*scale;
      if(Math.min(Math.abs(x-r.left),Math.abs(x-r.right),Math.abs(y-r.top),Math.abs(y-r.bottom))>3)errors.push('detached endpoint');
     }
     return {errors,arrows:root.querySelectorAll('path[data-arrow-id^="compare:"]').length};
    });
    assert.deepEqual(geometry.errors,[],lang+' '+c.name+' '+mode);
    assert.ok(geometry.arrows>0,lang+' '+c.name+' missing comparison arrows');
   }
  }
  if(c.name==='binary'){
   await button('Canvas').click();const state=states.find(x=>x.value.items.some(i=>i.operator==='<'&&i.left.value.value===12))||states[0];await jump(state.i);
   const card=page.locator('.comparison-card'),b=await card.boundingBox();
   const header=await card.locator('header').boundingBox();
   await page.mouse.move(header.x+20,header.y+12);await page.mouse.down();await page.mouse.move(header.x+92,header.y+66,{steps:8});await page.mouse.up();
   const after=await card.boundingBox();assert.ok(Math.abs(after.x-b.x)>=50);
   await jump(states[0].i);assert.ok(Math.abs((await card.boundingBox()).x-after.x)<1,'drag persists');
   await button('Reset layout').click();await jump(state.i);
   for(const size of [1200,1600]){
    await app.evaluate(({BrowserWindow},width)=>{const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:'));w.setBounds({width,height:width===1200?800:1000});},size);
    await button('Zoom canvas out').click();await page.waitForTimeout(150);
    const attached=await page.evaluate(()=>{
     const root=document.querySelector('.diagram'),r=root.getBoundingClientRect(),scale=r.width/root.offsetWidth;
     return [...root.querySelectorAll('path[data-arrow-id^="compare:"]')].every(p=>{
      const t=root.querySelector('[data-memory-target="'+CSS.escape(p.dataset.referenceTarget)+'"]'),b=t.getBoundingClientRect(),end=p.getPointAtLength(p.getTotalLength()),x=r.left+end.x*scale,y=r.top+end.y*scale;
      return Math.min(Math.abs(x-b.left),Math.abs(x-b.right),Math.abs(y-b.top),Math.abs(y-b.bottom))<3;
     });
    });
    assert.equal(attached,true,'resize and zoom endpoints stay attached');
    await button('Zoom canvas in').click();await page.waitForTimeout(100);
   }
   await page.getByRole('combobox',{name:'Appearance'}).selectOption('dark');
   await page.waitForTimeout(350);
   await page.screenshot({path:path.join(qa,c.language+'-dark.png')});
   const negative=states.find(x=>!x.value.result&&x.value.items.some(i=>i.operator==='=='));
   if(negative){await jump(negative.i);await page.waitForTimeout(200);await page.screenshot({path:path.join(qa,c.language+'-false-dark.png')});await jump(state.i);}
   await page.locator('select').filter({has:page.locator('option[value="light"]')}).first().selectOption('light');
   await page.waitForTimeout(350);
   await page.screenshot({path:path.join(qa,c.language+'-light.png')});
  }
  await jump(Number(await page.locator('input[aria-label="Execution step"]').getAttribute('max')));
  assert.equal(await page.locator('.comparison-card').count(),0,'completion clears temporary card');
  report.push({language:c.language,program:c.name,modes:['Classic','Canvas'],result:'passed'});console.log(lang,c.name,'UI PASS');
 }
 assert.deepEqual(errors,[]);fs.writeFileSync(path.join(qa,process.env.SPANDY_UI_RUN_ONLY?'ui-run-results.json':process.env.SPANDY_UI_PROGRAM?'ui-'+process.env.SPANDY_UI_PROGRAM+'-results.json':'ui-results.json'),JSON.stringify({report,errors},null,2));
}finally{await app.close();}
