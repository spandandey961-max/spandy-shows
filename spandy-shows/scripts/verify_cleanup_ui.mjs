import fs from 'node:fs';import path from 'node:path';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
const require=createRequire('C:/Users/spand/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/package.json');const {_electron}=require('playwright/test');
const root=path.resolve('../../..'),out=path.join(root,'outputs/Studio-2-QA');fs.mkdirSync(out,{recursive:true});
const old=fs.readFileSync(path.join(root,'work/test-final-133-installed.mjs'),'utf8');const expression=old.slice(old.indexOf('const programs=')+15,old.indexOf(';\r\nconst report='));
const matrices=Function('return '+expression)();
const programs=[
['C','pointer-alias',`#include <stdio.h>
int main(void){
 int a[]={3,7};
 int *p=a,*q=a+1;
 p=q;
 *p+=*q;
 printf("%d %d\\n",a[0],a[1]);
 return 0;
}`,'3 14'],
['C','pointer-array',`#include <stdio.h>
int main(void){
 int a=10,b=20,c=30;
 int *arr[3];
 arr[0]=&a;
 arr[1]=&b;
 arr[2]=&c;
 printf("%d %d %d\\n",*arr[0],*arr[1],*arr[2]);
 return 0;
}`,'10 20 30'],
['C','heap-files-3d',`#include <stdio.h>
#include <stdlib.h>
typedef struct Node{int value;struct Node *next;} Node;
int main(void){
 int grid[2][2][2]={{{1,2},{3,4}},{{5,6},{7,8}}};
 Node *a=malloc(sizeof(Node)),*b=malloc(sizeof(Node));
 a->value=grid[0][1][1];
 a->next=b;
 b->value=grid[1][0][1];
 b->next=NULL;
 FILE *fp=fopen("c_report.txt","w");
 fprintf(fp,"%d %d\\n",a->value,b->value);
 fclose(fp);
 printf("%d %d\\n",a->value,b->value);
 free(b);
 free(a);
 return 0;
}`,'4 6'],
...Object.entries(matrices).map(([lang,code])=>[lang,'matrix',code,'Result: 61 83 83 113']),
['C++','stl',`#include <vector>
#include <queue>
#include <fstream>
#include <iostream>
struct Node{int value;Node *left,*right;};
int main(){
 std::vector<int> v={3,1,2};
 std::priority_queue<int> q;
 for(int x:v)q.push(x);
 Node *root=new Node{3,new Node{1,nullptr,nullptr},nullptr};
 std::ofstream f("cpp_report.txt");
 f<<q.top();
 f.close();
 std::cout<<q.top()<<"\\n";
 delete root->left;
 delete root;
}`,'3'],
['Java','collections',`import java.util.*;
import java.io.*;
class Main{
 public static void main(String[] args)throws Exception{
  int[][] dp={{1,2},{3,4}};
  ArrayList<Integer> a=new ArrayList<>();
  a.add(dp[1][1]);
  ArrayList<Integer> alias=a;
  HashMap<String,Integer> map=new HashMap<>();
  map.put("answer",alias.get(0));
  PrintWriter f=new PrintWriter("java_report.txt");
  f.println(map.get("answer"));
  f.close();
  System.out.println(map.get("answer"));
 }
}`,'4'],
['Python','aliases-files',`from collections import deque
grid=[[1,2],[3,4]]
q=deque([(0,0)])
seen={(0,0)}
while q:
    i,j=q.popleft()
    for ni,nj in ((i+1,j),(i,j+1)):
        if ni<2 and nj<2 and (ni,nj) not in seen:
            seen.add((ni,nj))
            q.append((ni,nj))
d={'grid':grid,'visited':len(seen)}
alias=d
with open('python_report.txt','w') as f:
    f.write(str(alias['visited']))
print(alias['visited'])`,'4']];
const report={programs:[],errors:[],geometryChecks:0};
const app=await _electron.launch({executablePath:process.env.SPANDY_QA_EXE||path.join(root,'outputs/Spandy-Shows-1.4.0-Studio-2-Final-Desktop/Spandy Shows/Spandy Shows.exe'),args:['--no-integration','--data-dir='+path.join(root,'work/studio-2-ui-qa-'+Date.now())],timeout:90000});
try{
 const page=await app.firstWindow();page.setDefaultTimeout(90000);page.on('pageerror',e=>report.errors.push(e.message));await page.waitForURL('spandy://app/**');await page.locator('.monaco-editor .view-lines').waitFor();
 await app.evaluate(({BrowserWindow})=>{let w=BrowserWindow.getAllWindows().find(w=>!w.isDestroyed()&&w.webContents.getURL().startsWith('spandy:'));w.setBounds({width:1600,height:1000});w.webContents.setBackgroundThrottling(false);});
 const button=name=>page.getByRole('button',{name,exact:true});
 assert.equal(await button('Classic').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('.editor-file-tabs').count(),0);
 for(const name of ['Indent','Step over','Step out','Next change','Save PNG'])assert.equal(await button(name).count(),0,name);
 for(const [language,id,source,output] of programs){
  await page.getByRole('tab',{name:language,exact:true}).click();await page.locator('.monaco-editor .view-lines').click();await page.keyboard.press('Control+A');await app.evaluate(({clipboard},s)=>clipboard.writeText(s),source);await page.keyboard.press('Control+V');await page.keyboard.press('ArrowRight');
  for(let repeat=1;repeat<=2;repeat++){
   await button('Visualize').click();await page.waitForFunction(()=>!document.querySelector('button.run-button')?.textContent?.includes('Visualize'));await button('Run code').waitFor();

   let steps=0,arrows=0;
   do{
    if(await button('Objects & memory').count()&&await button('Objects & memory').getAttribute('aria-expanded')==='false')await button('Objects & memory').click();
    for(const mode of ['Classic','Canvas']){
     const before=await page.locator('input[aria-label="Execution step"]').inputValue();await button(mode).click();assert.equal(await page.locator('input[aria-label="Execution step"]').inputValue(),before);
     await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
     const check=await page.evaluate(()=>{
      const root=document.querySelector('.diagram');if(!root)return {count:0,errors:[]};const errors=[];
      const keys=[...root.querySelectorAll('[data-memory-target]')].map(e=>e.dataset.memoryTarget);if(new Set(keys).size!==keys.length)errors.push('duplicate target');
      const scale=root.getBoundingClientRect().width/root.offsetWidth;
      const paths=[...root.querySelectorAll('path[data-reference-target]')];
      for(const p of paths){let key=p.dataset.referenceTarget,t=root.querySelector('[data-memory-target="'+CSS.escape(key)+'"]');if(!t){errors.push('missing target');continue;}if(t.matches('.array-cells>div'))t=t.querySelector(':scope>.primitive-value,:scope>.reference-value')||t;const b=t.getBoundingClientRect(),r=root.getBoundingClientRect(),end=p.getPointAtLength(p.getTotalLength()),x=r.left+end.x*scale,y=r.top+end.y*scale;const distance=Math.min(Math.abs(x-b.left),Math.abs(x-b.right),Math.abs(y-b.top),Math.abs(y-b.bottom));if(distance>4*scale)errors.push('endpoint '+key+' '+distance);}
      for(const sel of ['.visual-panel','.execution-meta','.output-header','.visual-top']){const e=document.querySelector(sel);if(e&&e.scrollWidth>e.clientWidth+2)errors.push('overflow '+sel);}
      const console=document.querySelector('.console');if(console&&getComputedStyle(console).overflowY!=='visible')errors.push('inner output scroll');
      return {count:paths.length,errors};
     });
     assert.deepEqual(check.errors,[],language+' '+id+' '+mode+' step '+steps);arrows+=check.count;report.geometryChecks+=check.count;
     if(id==='pointer-alias'&&steps===4){const labels=await page.locator('.frame-card .var-label code').allTextContents();assert.ok(labels.includes('a')&&labels.includes('p')&&labels.includes('q'),JSON.stringify(labels));}
    }
    if(!await button('Next step').isEnabled())break;await button('Next step').click();assert.ok(++steps<1200);
   }while(true);
   assert.ok((await page.locator('.console').textContent()).includes(output),id+' expected '+output);
   if(repeat===1){await button('Classic').click();await page.screenshot({path:path.join(out,id+'-classic.png')});await button('Canvas').click();await page.screenshot({path:path.join(out,id+'-canvas.png')});}
   report.programs.push({language,id,repeat,steps:steps+1,arrows});console.log('PASS',language,id,repeat,steps+1,arrows);
  }
 }
 assert.deepEqual(report.errors,[]);fs.writeFileSync(path.join(out,'ui-results.json'),JSON.stringify(report,null,2));
}finally{await app.close();}

