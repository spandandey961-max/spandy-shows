const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {_electron}=require('C:/Users/spand/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/test');
(async()=>{
 const out=path.resolve('.qa/preview3-editing-'+Date.now());fs.mkdirSync(out);
 const exe=process.argv[2]||'../../../outputs/Spandy-Shows-1.4.5-Comparison-Preview-3/Spandy Shows/Spandy Shows.exe';
 const app=await _electron.launch({executablePath:path.resolve(exe),args:['--no-integration','--data-dir='+out]});
 try{
  const page=await app.firstWindow();page.setDefaultTimeout(20000);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.waitForURL('spandy://app/**');const lines=page.locator('.monaco-editor .view-lines');await lines.waitFor();
  await app.evaluate(({Menu,BrowserWindow})=>{
   Menu.prototype.popup=function(){globalThis.testMenu=this};
   const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:'));w.unmaximize();w.setBounds({width:1920,height:1080});
  });
  const wait=()=>page.waitForTimeout(180);
  const menu=async()=>{await page.locator('.monaco-editor').click({button:'right',position:{x:100,y:45}});await wait();return app.evaluate(()=>globalThis.testMenu.items.map(x=>({label:x.label,enabled:x.enabled})))};
  const action=async label=>{await app.evaluate((_electron,label)=>globalThis.testMenu.items.find(x=>x.label===label).click(),label);await wait()};
  const read=()=>app.evaluate(({clipboard})=>clipboard.readText());
  await page.getByRole('combobox',{name:'Appearance'}).selectOption('dark');
  const cases=JSON.parse(fs.readFileSync('.qa/demo-samples.json')),report=[];
  for(const language of ['python','java','c','cpp']){
   await page.getByRole('tab',{name:({python:'Python',java:'Java',c:'C',cpp:'C++'})[language],exact:true}).click();
   await page.locator('.monaco-editor').click({position:{x:100,y:45}});await page.keyboard.press('Control+A');
   assert.deepEqual((await menu()).filter(x=>x.label).map(x=>x.label),['Cut','Copy','Paste','Select All']);
   await action('Copy');const copied=await read();assert.ok(copied);
   await action('Cut');await action('Paste');await action('Select All');await menu();await action('Copy');assert.equal(await read(),copied);
   await page.keyboard.press('Control+Z');assert.equal((await menu()).find(x=>x.label==='Cut').enabled,false);
   await page.keyboard.press('Control+Z');await page.keyboard.press('Control+A');await menu();await action('Copy');assert.equal(await read(),copied);
   const c=cases.find(c=>c.language===language&&c.name==='binary');
   await app.evaluate(({clipboard},s)=>clipboard.writeText(s),c.source);await action('Paste');
   for(let repeat=0;repeat<1;repeat++){
    let parts=[],pending=[],net=[],t=Date.now();const listen=r=>{if(r.url().includes('/trace?')){net.push(Date.now()-t);pending.push(r.json().then(x=>parts.push(x)))}};
    page.on('response',listen);const submitted=page.waitForResponse(r=>r.url().endsWith('/jobs')&&r.request().method()==='POST');
    await page.getByRole('button',{name:'Visualize',exact:true}).click();const request=(await submitted).request().postDataJSON();assert.equal(request.language,language);assert.equal(request.source.replaceAll('\r','').trim(),c.source.trim());
    await page.getByRole('button',{name:'Stop execution',exact:true}).waitFor({state:'hidden'});await Promise.all(pending);page.off('response',listen);assert.equal(parts.at(-1).status,'completed');assert.equal(parts.at(-1).steps.at(-1).stdout.trim(),'6');
    await page.getByRole('button',{name:'Canvas',exact:true}).click();
    for(const flag of [false,true]){
     const state=c.states.find(s=>s.c.result===flag);
     await page.locator('[aria-label="Execution step"]').evaluate((e,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,''+n);e.dispatchEvent(new Event('input',{bubbles:true}))},state.i);
     await wait();if(!await page.locator('.compare-result').count()){console.log('MISSING',language,state.i,errors,await page.locator('body').innerText());console.log('TRACE',parts.flatMap(p=>p.steps).map(s=>[s.event,s.location,s.frames?.map(f=>f.locals)]));}assert.equal(await page.locator('.compare-result').innerText(),flag?'✓ True':'✕ False');
     if(!repeat)await page.screenshot({path:out+'/'+language+'-'+flag+'.png'});
    }
    report.push({language,repeat,initialTraceMs:net[0],serverMs:parts.at(-1).durationMs});
   }
   console.log(language,'editing, undo and comparison PASS');
  }
  assert.deepEqual(errors,[]);fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2));console.log('PASS',out);
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});



