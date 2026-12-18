const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {_electron}=require('C:/Users/spand/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/test');
const native=' int a[2][3]={{1,2,3},{4,5,6}};\n int b[3][2]={{7,8},{9,10},{11,12}};\n int result[2][2]={{0,0},{0,0}};\n int i,j,k;\n for(i=0;i<2;i++) {\n  for(j=0;j<2;j++) {\n   for(k=0;k<3;k++) {\n    result[i][j]+=a[i][k]*b[k][j];\n   }\n  }\n }\n';
const samples={
 python:'a=[[1,2,3],[4,5,6]]\nb=[[7,8],[9,10],[11,12]]\nresult=[[0,0],[0,0]]\nfor i in range(2):\n for j in range(2):\n  for k in range(3):\n   result[i][j]+=a[i][k]*b[k][j]\nprint(result)\n',
 c:'#include <stdio.h>\nint main(void) {\n'+native+' printf("%d %d %d %d\\n",result[0][0],result[0][1],result[1][0],result[1][1]);\n return 0;\n}',
 cpp:'#include <iostream>\nint main() {\n'+native+' std::cout << result[0][0] << " " << result[0][1] << " " << result[1][0] << " " << result[1][1] << "\\n";\n return 0;\n}',
 java:'public class Main {\n public static void main(String[] args) {\n'+native.replace('int a[2][3]','int[][] a').replace('int b[3][2]','int[][] b').replace('int result[2][2]','int[][] result')+' System.out.println(result[0][0]+" "+result[0][1]+" "+result[1][0]+" "+result[1][1]);\n }\n}'
};
(async()=>{
 const out=path.resolve('.qa/preview7-matrix-'+Date.now());fs.mkdirSync(out,{recursive:true});
 const app=await _electron.launch({executablePath:path.resolve(process.argv[2]||'../../../outputs/Spandy-Shows-1.4.5-Comparison-Preview-7/Spandy Shows/Spandy Shows.exe'),args:['--no-integration','--data-dir='+out]});const report=[],errors=[];
 try{
  const page=await app.firstWindow();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));await page.waitForURL('spandy://app/**');await page.locator('.monaco-editor .view-lines').waitFor();await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:'));w.unmaximize();w.setBounds({width:1600,height:1000})});
  await page.getByLabel('Appearance',{exact:true}).selectOption('dark');
  for(const [language,source] of Object.entries(samples)){if(process.env.SPANDY_QA_LANGUAGE&&language!==process.env.SPANDY_QA_LANGUAGE)continue;
   await page.getByRole('tab',{name:({python:'Python',java:'Java',c:'C',cpp:'C++'})[language],exact:true}).click();await page.locator('.monaco-editor').click({position:{x:100,y:45}});await page.keyboard.press('Control+A');await page.evaluate(s=>{const d=new DataTransfer();d.setData('text/plain',s);document.activeElement.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:d}))},source);
   const posted=page.waitForResponse(r=>r.url().endsWith('/jobs')&&r.request().method()==='POST');await page.getByRole('button',{name:'Visualize',exact:true}).click();const job=await (await posted).json();await page.getByRole('button',{name:'Stop execution',exact:true}).waitFor({state:'hidden'});
   const trace=await page.evaluate(async id=>(await fetch('/api/jobs/'+id+'/trace?offset=0')).json(),job.id);assert.equal(trace.status,'completed');assert.match(trace.steps.at(-1).stdout,/58.*64.*139.*154/s);
   await page.getByRole('button',{name:'Canvas',exact:true}).click();const line=source.split('\n').findIndex(l=>l.includes('result[i][j]+='))+1;
   const states=trace.steps.map((s,i)=>({s,i})).filter(({s})=>s.location?.line===line).slice(0,6).map(({s,i})=>({s,i:i+1}));
   let pathsChecked=0,accessPaths=0;
   for(const {i} of states){await page.getByLabel('Execution step',{exact:true}).evaluate((e,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,''+n);e.dispatchEvent(new Event('input',{bubbles:true}))},i);await page.locator('.whiteboard-viewport').scrollIntoViewIfNeeded();await page.waitForTimeout(160);
    const geometry=await page.evaluate(()=>{
     const board=document.querySelector('.diagram'),r=board.getBoundingClientRect(),scale=r.width/board.offsetWidth;const errors=[];let accessCount=0;
     const cells=[...board.querySelectorAll('.array-cells>div>.primitive-value, .object-card>header')].map(n=>({node:n,box:n.getBoundingClientRect()}));let count=0;
     for(const p of board.querySelectorAll('path[data-arrow-id]')){
      const d=p.getAttribute('d');if(/NaN|Infinity|[LHV]/.test(d))errors.push('invalid or rectangular route');
      if(p.dataset.accessKind){accessCount++;
       const target=[...board.querySelectorAll('[data-memory-target]')].find(n=>n.dataset.memoryTarget===p.dataset.referenceTarget);
       for(let j=1;j<60;j++){const point=p.getPointAtLength(p.getTotalLength()*j/60),x=r.left+point.x*scale,y=r.top+point.y*scale;
        if(cells.some(c=>!target?.contains(c.node)&&x>c.box.left+2&&x<c.box.right-2&&y>c.box.top+2&&y<c.box.bottom-2))errors.push('arrow crosses unrelated numeric cell or card header');
       }
      }count++;
     }return {errors,count,accessCount};
    });assert.deepEqual(geometry.errors,[]);pathsChecked+=geometry.count;accessPaths+=geometry.accessCount;if(geometry.accessCount)await page.screenshot({path:path.join(out,language+'-access.png')});
   }
   const coordinates=()=>page.locator('[data-card-id]').evaluateAll(nodes=>nodes.map(n=>[n.dataset.cardId,n.style.left,n.style.top]));
   const before=await coordinates();await page.getByRole('button',{name:'Zoom canvas in',exact:true}).click();await page.waitForTimeout(220);await page.getByRole('button',{name:'Zoom canvas out',exact:true}).click();await page.waitForTimeout(220);assert.deepEqual(await coordinates(),before,'zoom changed card positions');
   const header=page.locator('[data-card-id] > header').first(),box=await header.boundingBox();
   await page.mouse.move(box.x+30,box.y+12);await page.mouse.down();await page.mouse.move(box.x+1100,box.y+12,{steps:12});await page.mouse.up();await page.waitForTimeout(250);
   const rail=page.locator('.canvas-horizontal');assert.ok(await rail.isVisible(),'overflow scrollbar absent');
   const position=await rail.evaluate(e=>{e.scrollLeft=e.scrollWidth;e.dispatchEvent(new Event('scroll',{bubbles:true}));return e.scrollLeft});assert.ok(position>0);
   await page.waitForTimeout(120);const right=await page.locator('.whiteboard-viewport>.diagram').getAttribute('style');
   await rail.evaluate(e=>{e.scrollLeft=0;e.dispatchEvent(new Event('scroll',{bubbles:true}))});await page.waitForTimeout(120);assert.notEqual(await page.locator('.whiteboard-viewport>.diagram').getAttribute('style'),right);
   await page.getByRole('button',{name:'Reset layout',exact:true}).click();await page.waitForTimeout(150);

   assert.ok(accessPaths>0,'matrix access arrows were not tested');await page.screenshot({path:path.join(out,language+'-matrix.png')});report.push({language,states:states.length,pathsChecked,passed:true});console.log(language,'PASS',pathsChecked);
  }
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PASS',out);
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});



