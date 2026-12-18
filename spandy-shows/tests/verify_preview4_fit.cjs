const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{_electron}=require('C:/Users/spand/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/test');
(async()=>{const out=path.resolve('.qa/preview4-manual-'+Date.now());fs.mkdirSync(out);const app=await _electron.launch({executablePath:path.resolve('../../../outputs/Spandy-Shows-1.4.5-Comparison-Preview-4/Spandy Shows/Spandy Shows.exe'),args:['--no-integration','--data-dir='+out]});try{
const page=await app.firstWindow();await page.waitForURL('spandy://app/**');await page.locator('.monaco-editor .view-lines').waitFor();page.setDefaultTimeout(20000);
await app.evaluate(({Menu,BrowserWindow})=>{const original=Menu.prototype.popup;Menu.prototype.popup=function(o){globalThis.testMenu=this;globalThis.testMenuInfo=this.items.map(x=>({label:x.label,role:x.role,enabled:x.enabled}));};const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:'));const send=w.webContents.send.bind(w.webContents);globalThis.sent=[];w.webContents.send=(...args)=>{globalThis.sent.push(args);return send(...args)};w.unmaximize();w.setBounds({width:1280,height:720})});
page.on('pageerror',e=>console.log('ERROR',e.message));await page.evaluate(()=>window.spandyDesktop.onEditorAction(e=>console.log('ACTION',e.action,e.text.length)));page.on('console',e=>console.log(e.text()));
const cases=JSON.parse(fs.readFileSync('.qa/demo-samples.json')),report=[];
for(const language of ['python','java','c','cpp']){
await page.getByRole('tab',{name:({python:'Python',java:'Java',c:'C',cpp:'C++'})[language],exact:true}).click();
const lines=page.locator('.monaco-editor .view-lines');await lines.click({position:{x:60,y:10}});await page.keyboard.press('Control+A');
await lines.click({button:'right',position:{x:100,y:12}});
await page.waitForTimeout(150);const menu=await app.evaluate(()=>globalThis.testMenuInfo);console.log(language,'MENU',menu);assert.ok(menu?.some(x=>x.label==='Paste'));
await app.evaluate(({BrowserWindow})=>globalThis.testMenu.items.find(x=>x.label==='Copy').click(undefined,BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:')),BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:')).webContents));const copied=await app.evaluate(({clipboard})=>clipboard.readText());assert.ok(copied.length);
await app.evaluate(({BrowserWindow})=>globalThis.testMenu.items.find(x=>x.label==='Cut').click(undefined,BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:')),BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:')).webContents));await page.waitForTimeout(150);
console.log('PASTE INFO',await app.evaluate(()=>globalThis.testMenu.items.map(x=>[x.label,x.role,x.enabled])));await app.evaluate(({BrowserWindow})=>globalThis.testMenu.items.find(x=>x.label==='Paste').click(undefined,BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:')),BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:')).webContents));await page.waitForTimeout(150);
await app.evaluate(({BrowserWindow})=>globalThis.testMenu.items.find(x=>x.label==='Select All').click(undefined,BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:')),BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:')).webContents));
await page.waitForTimeout(150);await lines.click({button:'right',position:{x:100,y:12}});await page.waitForTimeout(150);await app.evaluate(()=>globalThis.testMenu.items.find(x=>x.label==='Copy').click());assert.equal(await app.evaluate(({clipboard})=>clipboard.readText()),copied);
const c=cases.find(c=>c.language===language&&c.name==='matrix');
await app.evaluate(({clipboard},s)=>clipboard.writeText(s),c.source);await page.keyboard.press('Control+V');
for(let repeat=0;repeat<1;repeat++){
let net=[],t=Date.now(),parts=[],tasks=[];const listener=r=>{if(r.url().includes('/trace?')){net.push(Date.now()-t);tasks.push(r.json().then(x=>parts.push(x)))}};page.on('response',listener);
const posted=page.waitForResponse(r=>r.url().endsWith('/jobs')&&r.request().method()==='POST');await page.getByRole('button',{name:'Visualize',exact:true}).click();const p=await posted;assert.equal(p.request().postDataJSON().language,language);await page.getByRole('button',{name:'Stop execution',exact:true}).waitFor({state:'hidden'});await Promise.all(tasks);page.off('response',listener);assert.equal(parts.at(-1).status,'completed');
report.push({language,repeat,net,server:parts.at(-1).durationMs});console.log(report.at(-1));
await page.getByRole('button',{name:'Canvas',exact:true}).click();
for(const flag of [true]){
const state=c.states.find(s=>s.c.result===flag);await page.locator('[aria-label="Execution step"]').evaluate((e,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,''+n);e.dispatchEvent(new Event('input',{bubbles:true}))},state.i);await page.waitForTimeout(200);assert.equal(await page.locator('.compare-result').innerText(),flag?'✓ True':'✕ False');if(!repeat)await page.screenshot({path:out+'/'+language+'-'+flag+'.png'});
}
}
}
fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2));console.log('PASS',out);
}finally{await app.close()}})().catch(e=>{console.error(e);process.exitCode=1})

