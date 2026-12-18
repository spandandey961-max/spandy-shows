const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {_electron}=require('C:/Users/spand/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/test');
(async()=>{
 const out=path.resolve('.qa/autocomplete-ui-'+Date.now());fs.mkdirSync(out);const exe=path.resolve(process.argv[2]);
 const app=await _electron.launch({executablePath:exe,args:['--no-integration','--data-dir='+out]});
 try{
 const page=await app.firstWindow();page.setDefaultTimeout(20000);await page.waitForURL('spandy://app/**');await page.locator('.monaco-editor .view-lines').waitFor();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows()[0];w.unmaximize();w.setBounds({width:1400,height:900})});
 const editor=page.locator('.monaco-editor');
 async function paste(s){await page.keyboard.press('Escape');await editor.click({position:{x:140,y:60}});await page.keyboard.press('Control+A');await app.evaluate(({clipboard},s)=>clipboard.writeText(s),s);await page.keyboard.press('Control+V');await page.keyboard.press('Control+End');await page.waitForTimeout(150);}
 async function copy(){await page.keyboard.press('Escape');await page.keyboard.press('Control+A');await page.keyboard.press('Control+C');return await app.evaluate(({clipboard})=>clipboard.readText());}
 async function popup(){await page.keyboard.press('Control+Space');await page.locator('.suggest-widget.visible').waitFor();await page.waitForTimeout(180);return page.locator('.suggest-widget.visible .monaco-list-row');}
 async function accept(label){const rows=await popup();const row=rows.filter({has:page.locator('.monaco-highlighted-label',{hasText:new RegExp('^'+label.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$')})}).first();await row.click();await page.keyboard.press('Tab');}
 await page.getByRole('tab',{name:'C++',exact:true}).click();await paste('#include <io> // keep');await page.keyboard.press('Control+Home');for(let i=0;i<'#include <io'.length;i++)await page.keyboard.press('ArrowRight');await accept('#include <iostream>');assert.equal((await copy()).trim().replace(/ +/g,' '),'#include <iostream> // keep');console.log('header suffix and trailing comment PASS');
 await paste('#include "io" // keep');await page.keyboard.press('Control+Home');for(let i=0;i<'#include "io'.length;i++)await page.keyboard.press('ArrowRight');await accept('#include <iostream>');assert.equal((await copy()).trim().replace(/ +/g,' '),'#include <iostream> // keep');console.log('quoted header replacement PASS');
 const cursorCases=[['python','value = 123','value = ','123','456'],['java','public class Main {}','public class ','Main','Demo'],['c','int value = 123;','int value = ','123','456'],['cpp','int value = 123;','int value = ','123','456']];
 for(const [lang,source,prefix,old,value] of cursorCases){
  await page.getByRole('tab',{name:{python:'Python',java:'Java',c:'C',cpp:'C++'}[lang],exact:true}).click();await paste(source);
  const identity=await page.locator('.monaco-host').getAttribute('data-model-id');await page.keyboard.press('Control+Home');for(let i=0;i<prefix.length+old.length;i++)await page.keyboard.press('ArrowRight');
  for(let i=0;i<old.length;i++)await page.keyboard.press('Backspace');await page.keyboard.type(value);await page.keyboard.press('Escape');await page.keyboard.press('Shift+Home');await page.keyboard.press('Control+C');
  assert.equal(await app.evaluate(({clipboard})=>clipboard.readText()),prefix+value);assert.equal(await page.locator('.monaco-host').getAttribute('data-model-id'),identity);
  let restored=false;for(let i=0;i<4;i++){await page.keyboard.press('Control+Z');if((await copy()).trim()===source){restored=true;break;}}assert.ok(restored,lang+' undo lost');assert.equal(await page.locator('.monaco-host').getAttribute('data-model-id'),identity);console.log(lang,'cursor column, model identity, undo PASS');
 }
 const tests=[
 ['python','items = []\nitems.','append','keys'],['python','mapping = dict()\nmapping.','keys','append'],['python','items={1,2}\nitems.','add','keys'],
 ['java','class Main { void f() { java.util.ArrayList<Integer> items = new java.util.ArrayList<>();\nitems.','add','put'],['java','System.out.','println','while'],
 ['c','struct Node { int value; struct Node *next; };\nstruct Node *p;\np->','next','while'],['c','pri','printf','prose'],
 ['cpp','std::vector<int> items;\nitems.','push_back','substr'],['cpp','std::vec','vector','while']];
 for(const [lang,source,yes,no] of tests){await page.getByRole('tab',{name:{python:'Python',java:'Java',c:'C',cpp:'C++'}[lang],exact:true}).click();await paste(source);const rows=await popup();const labels=await rows.locator('.monaco-highlighted-label').allTextContents();assert.ok(labels.includes(yes),JSON.stringify({source,labels}));assert.ok(!labels.includes(no));assert.equal(new Set(labels).size,labels.length);await page.keyboard.press('Escape');console.log(lang,yes,'PASS');}
 for(const [lang,source,label,expected] of [['cpp','std::vec','vector','std::vector<T>'],['java','System.out.pri','println','System.out.println(value);'],['c','pri','printf','printf("%d\\n", value);'],['python','pri','print','print(value)'],['c','#inc','#include <stdio.h>','#include <stdio.h>'],['cpp','#include <io','#include <iostream>','#include <iostream>']]){await page.getByRole('tab',{name:{python:'Python',java:'Java',c:'C',cpp:'C++'}[lang],exact:true}).click();await paste(source);await accept(label);const actual=await copy();assert.equal(actual.trim(),expected);await page.keyboard.press('Control+Z');console.log(lang,'insertion PASS');}
 for(const [lang,prefix,label] of [['python','pri','print'],['java','System.out.pri','println'],['c','pri','printf'],['cpp','std::co','cout']]){
  await page.getByRole('tab',{name:{python:'Python',java:'Java',c:'C',cpp:'C++'}[lang],exact:true}).click();await paste(prefix);await accept(label);const inserted=(await copy()).trim();
  const source=lang==='python'?'value=7\n'+inserted:lang==='java'?'public class Main { public static void main(String[] args) { int value=7; '+inserted+' } }':lang==='c'?'#include <stdio.h>\nint main(void){int value=7; '+inserted+' return 0;}':'#include <iostream>\nint main(){int value=7; '+inserted+' return 0;}';
  await paste(source);let parts=[];const pending=[];const listen=r=>{if(r.url().includes('/trace?'))pending.push(r.json().then(x=>parts.push(x)))};page.on('response',listen);
  await page.getByRole('button',{name:'Run code',exact:true}).click();await page.getByRole('button',{name:'Stop execution',exact:true}).waitFor({state:'hidden'});await Promise.all(pending);page.off('response',listen);assert.equal(parts.at(-1).status,'completed');assert.equal(parts.at(-1).steps.at(-1).stdout.trim(),'7');console.log(lang,'inserted snippet execution PASS');
 }
 await page.getByRole('tab',{name:'Python',exact:true}).click();await paste('pri');await popup();await page.keyboard.press('Enter');const entered=await copy();assert.ok(!entered.includes('print('));assert.ok(entered.includes('\n'));
 await paste('# hidden prose');await page.keyboard.type('.');await page.waitForTimeout(500);assert.equal(await page.locator('.suggest-widget.visible').count(),0);
 await paste('print("hidden');await page.keyboard.type('.');await page.waitForTimeout(500);assert.equal(await page.locator('.suggest-widget.visible').count(),0);
 assert.deepEqual(errors,[]);await page.screenshot({path:out+'/editor.png'});console.log('PASS',out);
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


