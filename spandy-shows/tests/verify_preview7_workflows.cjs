const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {_electron}=require('C:/Users/spand/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/test');
(async()=>{
 const out=path.resolve('.qa/preview7-workflows-'+Date.now());fs.mkdirSync(out,{recursive:true});
 const exe=path.resolve(process.argv[2]||'../../../outputs/Spandy-Shows-1.4.5-Comparison-Preview-7/Spandy Shows/Spandy Shows.exe');
 const launch=()=>_electron.launch({executablePath:exe,args:['--no-integration','--data-dir='+out],timeout:90000});
 let app=await launch();const report=[];
 try{
  let page=await app.firstWindow();page.setDefaultTimeout(45000);const errors=[];page.on('request',r=>{if(r.method()==='POST'&&r.url().includes('/library/'))console.log('LIBRARY WRITE',r.postData())});page.on('pageerror',e=>errors.push(e.message));await page.waitForURL('spandy://app/**');await page.locator('.monaco-editor .view-lines').waitFor();
  await app.evaluate(({dialog,BrowserWindow})=>{
   globalThis.saveChoice=null;globalThis.openChoice=null;
   dialog.showSaveDialog=async(_w,options)=>{globalThis.saveOptions=options;return globalThis.saveChoice?{canceled:false,filePath:globalThis.saveChoice}:{canceled:true}};
   dialog.showOpenDialog=async(_w,options)=>{globalThis.openOptions=options;return globalThis.openChoice?{canceled:false,filePaths:[globalThis.openChoice]}:{canceled:true}};
   const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:'));w.unmaximize();w.setBounds({width:1440,height:900});
  });
  const button=name=>page.getByRole('button',{name,exact:true}),close=()=>button('Close dialog').click();
  const cases=JSON.parse(fs.readFileSync('.qa/demo-samples.json')).filter(c=>c.name==='binary');
  const savedFiles=[];
  for(const c of cases){
   const label={python:'Python',java:'Java',c:'C',cpp:'C++'}[c.language];
   await page.getByRole('tab',{name:label,exact:true}).click();
   await page.locator('.monaco-editor').click({position:{x:100,y:45}});await page.keyboard.press('Control+A');
   await page.evaluate(source=>{const data=new DataTransfer();data.setData('text/plain',source);document.activeElement.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))},c.source);
   await button('Save').click();await page.getByLabel('Program name',{exact:true}).fill('Saved '+label);
   await button('Choose location…').click();await page.waitForTimeout(200);assert.equal(await page.locator('dialog[open]').count(),1,'canceled Save keeps dialog open');
   const file=path.join(out,'chosen folder',({python:'program.py',java:'Main.java',c:'program.c',cpp:'program.cpp'})[c.language]);fs.mkdirSync(path.dirname(file),{recursive:true});
   await app.evaluate((_e,file)=>{globalThis.saveChoice=file},file);await button('Choose location…').click();await page.locator('dialog[open]').waitFor({state:'hidden'});
   assert.equal(fs.readFileSync(file,'utf8').replaceAll('\r','').trim(),c.source.trim());savedFiles.push(file);
   const options=await app.evaluate(()=>globalThis.saveOptions);assert.ok(options.title.includes('choose a location'));assert.ok(options.properties.includes('showOverwriteConfirmation'));assert.equal(options.filters[0].extensions[0],({python:'py',java:'java',c:'c',cpp:'cpp'})[c.language]);if(c.language==='java')assert.ok(options.defaultPath.endsWith('Main.java'));
   // Import adds a library entry without replacing the editor.
   await button('My programs').click();const before=await page.locator('.saved-item').count();
   await app.evaluate((_e,file)=>{globalThis.openChoice=file},file);await button('Device folder · Add program').click();await page.waitForFunction(n=>document.querySelectorAll('.saved-item').length===n,before+1);
   assert.equal((await app.evaluate(()=>globalThis.openOptions)).title,'Add a device program to My programs');await close();
   const posted=page.waitForResponse(r=>r.url().endsWith('/jobs')&&r.request().method()==='POST');await button('Visualize').click();const response=await posted;const jobId=(await response.json()).id;const request=response.request().postDataJSON();assert.equal(request.source.replaceAll('\r','').trim(),c.source.trim());assert.equal(request.language,c.language);
   await button('Stop execution').waitFor({state:'hidden'});
   await button('Classic').click();assert.equal(await page.locator('.step-explanation').count(),1);
   const state=c.states.find(s=>s.c.result===false);await page.locator('[aria-label="Execution step"]').evaluate((e,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,''+n);e.dispatchEvent(new Event('input',{bubbles:true}))},state.i);
   await page.locator('.step-instruction').waitFor();assert.match(await page.locator('.step-instruction').innerText(),/Next,.*checks/);
   await page.screenshot({path:path.join(out,c.language+'-classic.png')});
   await button('Canvas').click();assert.equal(await page.locator('.step-explanation,.explanation-drawer,.program-options').count(),0);
   for(const result of [false,true]){
    const s=c.states.find(s=>s.c.result===result);await page.locator('[aria-label="Execution step"]').evaluate((e,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,''+n);e.dispatchEvent(new Event('input',{bubbles:true}))},s.i);await page.waitForTimeout(180);
    assert.equal(await page.locator('.compare-result').innerText(),result?'✓ True':'✕ False');
   }
   const actualTrace=await page.evaluate(async id=>(await fetch('/api/jobs/'+id+'/trace?offset=0')).json(),jobId);
   const lowValue=s=>s.globals.low||s.frames.at(-1)?.locals.low;
   const first=actualTrace.steps.findIndex(s=>lowValue(s)?.kind==='primitive');
   const next=actualTrace.steps.findIndex((s,i)=>i>first&&JSON.stringify(lowValue(s))!==JSON.stringify(lowValue(actualTrace.steps[i-1])));
   if(first>=0&&next>first){
    await page.getByLabel('Execution step',{exact:true}).evaluate((e,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,''+n);e.dispatchEvent(new Event('input',{bubbles:true}))},first);await page.waitForTimeout(100);
    const low=page.locator('.variable-row').filter({has:page.locator('code',{hasText:/^low$/})}).first();
    await low.click({button:'right'});await page.getByRole('menuitem',{name:'Next change',exact:true}).click();await page.waitForTimeout(100);assert.equal(Number(await page.getByLabel('Execution step',{exact:true}).inputValue()),next);
   }
   await page.getByLabel('Appearance',{exact:true}).selectOption('light');await page.screenshot({path:path.join(out,c.language+'-canvas-light.png')});await page.getByLabel('Appearance',{exact:true}).selectOption('dark');
   await app.evaluate(()=>{globalThis.saveChoice=null;globalThis.openChoice=null});
   report.push({language:c.language,save:true,cancel:true,import:true,execution:true,classicExplanation:true,canvasExplanationHidden:true,comparison:true});console.log(label,'PASS');
  }
  await button('My programs').click();assert.equal(await page.locator('.saved-item').count(),8);await button('Device folder · Add program').click();assert.equal(await page.locator('.saved-item').count(),8);await close();
  const invalid=path.join(out,'invalid.spandy.json');fs.writeFileSync(invalid,'{}');await app.evaluate((_e,file)=>{globalThis.openChoice=file},invalid);await button('My programs').click();await button('Device folder · Add program').click();await page.waitForTimeout(300);assert.equal(await page.locator('.saved-item').count(),8);await close();
  // Verify the library survives a complete app shutdown and relaunch.
  await app.close();app=await launch();page=await app.firstWindow();await page.waitForURL('spandy://app/**');await page.getByRole('button',{name:'My programs',exact:true}).click();await page.waitForFunction(()=>document.querySelectorAll('.saved-item').length===8);
  const backup=await page.evaluate(async()=>(await fetch('/api/library/backup')).json());assert.equal(backup.programs.length,8);
  const restore=path.join(out,'restore.json');fs.writeFileSync(restore,JSON.stringify(backup));
  await page.locator('input[type=file][accept=".json"]').setInputFiles(restore);await page.waitForFunction(()=>document.querySelectorAll('.saved-item').length===16);
  await page.getByRole('button',{name:'Close dialog',exact:true}).click();
  // Standard find UI must be available while Monaco owns keyboard focus.
  await page.locator('.monaco-editor').click({position:{x:100,y:45}});await page.keyboard.press('Control+f');await page.locator('.find-widget.visible').waitFor();await page.keyboard.press('Escape');
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PASS',out);
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


