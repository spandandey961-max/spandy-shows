import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {liveComparison} from '../src/comparison.ts';
const require=createRequire('C:/Users/spand/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/package.json');
const {_electron}=require('playwright/test');
const out=path.resolve('.qa/preview7-accuracy-'+Date.now());fs.mkdirSync(out,{recursive:true});
const app=await _electron.launch({executablePath:path.resolve('../../../outputs/Spandy-Shows-1.4.5-Comparison-Preview-7/Spandy Shows/Spandy Shows.exe'),args:['--no-integration','--data-dir='+out]});
const report=[];
try{
 const page=await app.firstWindow();await page.waitForURL('spandy://app/**');await page.locator('.monaco-editor').waitFor();page.setDefaultTimeout(120000);
 for(const language of ['python','c','cpp','java']){
  const py=language==='python',expressions=[];
  for(let i=0;i<125;i++){
   const a=i-62,b=(i*7)%23-11,op=['<','>','==','!=','<=','>='][i%6];
   expressions.push(i%9===0?(py?'(3 < 2) == False':'-3 / 2 == -1'):i%9===1?'5 / 2.0 == 2':i%9===2&&!py?'010 == 8':`${a} + ${i%5} ${op} ${b}`);
  }
  const body=expressions.map(e=>py?`if ${e}:\n print('T',end='')\nelse:\n print('F',end='')`: `if (${e}) {\n ${language==='cpp'?"std::cout << 'T';":language==='java'?"System.out.print('T');":"printf(\"T\");"}\n} else {\n ${language==='cpp'?"std::cout << 'F';":language==='java'?"System.out.print('F');":"printf(\"F\");"}\n}`).join('\n');
  const source=py?body:language==='java'?`public class Main { public static void main(String[] args) {\n${body}\n}}`: `${language==='cpp'?'#include <iostream>':'#include <stdio.h>'}\nint main() {\n${body}\nreturn 0;\n}`;
  await page.getByRole('tab',{name:({python:'Python',java:'Java',c:'C',cpp:'C++'})[language],exact:true}).click();
  await page.locator('.monaco-editor').click({position:{x:100,y:45}});await page.keyboard.press('Control+A');await page.evaluate(s=>{const d=new DataTransfer();d.setData('text/plain',s);document.activeElement.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:d}))},source);
  // The oracle is the real language runtime, independent of the visualization evaluator.
  const id=await page.evaluate(async({language,source})=>{const r=await fetch('/api/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({language,source,execution:'run',interactive:false})});if(!r.ok)throw Error(await r.text());return (await r.json()).id},{language,source});
  let job;
  for(let i=0;i<1200;i++){job=await page.evaluate(async id=>(await fetch('/api/jobs/'+id)).json(),id);if(!['running','queued','waiting'].includes(job.status))break;await page.waitForTimeout(100);}
  const trace=await page.evaluate(async id=>(await fetch('/api/jobs/'+id+'/trace?offset=0')).json(),id);assert.equal(trace.status,'completed',JSON.stringify(trace.diagnostics));
  const expected=trace.steps.at(-1).stdout.trim();assert.equal(expected.length,125);
  const file=py?'main.py':language==='java'?'Main.java':language==='cpp'?'main.cpp':'main.c';
  for(let i=0;i<expressions.length;i++){
   const step={event:'line',location:{file,line:1,phase:'before'},frames:[],globals:{},objects:{}};
   assert.equal(liveComparison(step,py?'if '+expressions[i]+':':'if ('+expressions[i]+') {')?.result,expected[i]==='T',language+' '+expressions[i]);
  }
  report.push({language,independentRuntimeCases:125});console.log(language,'125 independent runtime comparisons PASS');
 }
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
}finally{await app.close()}
