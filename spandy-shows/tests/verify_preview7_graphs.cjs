const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {_electron}=require('C:/Users/spand/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/test');
const samples={
python:'class Vertex:\n def __init__(self,n):\n  self.n=n\n  self.edges=[]\nnodes=[Vertex(i) for i in range(9)]\nfor i in range(9):\n nodes[i].edges=[nodes[(i+1)%9],nodes[(i+3)%9]]\nprint(nodes[8].n)\n',
java:'public class Main {\n static class Node { int n; Node next; Node(int n){this.n=n;} }\n public static void main(String[] args){\n Node[] nodes=new Node[9];\n for(int i=0;i<9;i++){nodes[i]=new Node(i);}\n for(int i=0;i<9;i++){nodes[i].next=nodes[(i+1)%9];}\n System.out.println(nodes[8].n);\n }}',
c:'#include <stdio.h>\nstruct Node { int n; struct Node *next; };\nint main(void){\n struct Node nodes[9];\n for(int i=0;i<9;i++){ nodes[i].n=i; nodes[i].next=&nodes[(i+1)%9]; }\n struct Node *first=&nodes[0];\n printf("%d\\n",first->next->n);\n return 0;\n}',
cpp:'#include <map>\n#include <string>\n#include <vector>\n#include <iostream>\nint main(){\n std::map<std::string,std::vector<int>> adj;\n adj["A"]={1,2,3};\n adj["B"]={4,5};\n std::vector<int>& alias=adj["A"];\n alias.push_back(99);\n std::string label="readable";\n std::cout<<label<<" "<<adj["A"].size()<<"\\n";\n}'
};
(async()=>{
const out=path.resolve('.qa/preview7-graphs-'+Date.now());fs.mkdirSync(out,{recursive:true});
const app=await _electron.launch({executablePath:path.resolve('../../../outputs/Spandy-Shows-1.4.5-Comparison-Preview-7/Spandy Shows/Spandy Shows.exe'),args:['--no-integration','--data-dir='+out]});
try{const page=await app.firstWindow();await page.waitForURL('spandy://app/**');await page.locator('.monaco-editor').waitFor();page.setDefaultTimeout(90000);
await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:'));w.unmaximize();w.setBounds({width:1600,height:1000});});
for(const [language,source] of Object.entries(samples)){
 await page.getByRole('tab',{name:({python:'Python',java:'Java',c:'C',cpp:'C++'})[language],exact:true}).click();await page.locator('.monaco-editor').click({position:{x:100,y:45}});await page.keyboard.press('Control+A');await page.evaluate(s=>{const d=new DataTransfer();d.setData('text/plain',s);document.activeElement.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:d}))},source);
 const posted=page.waitForResponse(r=>r.url().endsWith('/jobs')&&r.request().method()==='POST');await page.getByRole('button',{name:'Visualize',exact:true}).click();const job=await(await posted).json();await page.getByRole('button',{name:'Stop execution',exact:true}).waitFor({state:'hidden'});
 const trace=await page.evaluate(async id=>(await fetch('/api/jobs/'+id+'/trace?offset=0')).json(),job.id);assert.equal(trace.status,'completed',JSON.stringify(trace.diagnostics));fs.writeFileSync(path.join(out,language+'-trace.json'),JSON.stringify(trace));
 const i=trace.steps.map((s,i)=>({s,i})).filter(x=>x.s.frames.length||Object.keys(x.s.globals).length).at(-1).i;
 await page.getByRole('button',{name:'Canvas',exact:true}).click();await page.getByLabel('Execution step',{exact:true}).evaluate((e,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,''+n);e.dispatchEvent(new Event('input',{bubbles:true}))},i);await page.locator('.whiteboard-viewport').scrollIntoViewIfNeeded();await page.waitForTimeout(300);
 if(language==='cpp'){
  assert.ok(!trace.steps.some(s=>s.frames.some(f=>f.name.startsWith('std::'))),'STL frame leaked');
  const strings=trace.steps.flatMap(s=>Object.values(s.objects).flatMap(o=>o.entries?.flatMap(pair=>pair)||[]));assert.ok(strings.some(v=>v.value==='A'),'map string key must be readable');
 }
 const metrics=await page.evaluate(()=>{const nodes=[...document.querySelectorAll('.objects-column [data-card-id]')];return {count:nodes.length,columns:new Set(nodes.map(n=>n.style.left)).size}});if(metrics.count>=8)assert.ok(metrics.columns>=2,JSON.stringify(metrics));
 const board=page.locator('.whiteboard-viewport'),b=await board.boundingBox();await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.wheel(0,10000);await page.waitForTimeout(200);
 const reachable=await page.evaluate(()=>{const v=document.querySelector('.whiteboard-viewport').getBoundingClientRect(),cards=[...document.querySelectorAll('[data-card-id]')].map(n=>n.getBoundingClientRect());return Math.max(...cards.map(b=>b.bottom))<=v.bottom+25;});assert.ok(reachable,'last card cannot be reached');
 await page.screenshot({path:path.join(out,language+'.png')});console.log(language,'graph PASS',metrics);
}fs.writeFileSync(path.join(out,'completed.txt'),'All four language graph checks passed');
}finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
