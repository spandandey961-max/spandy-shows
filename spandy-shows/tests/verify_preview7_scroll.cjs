const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {_electron}=require('C:/Users/spand/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/test');
const samples={
 python:'n = int(input("value: "))\na = [3, 1, 4]\nfor i in range(80):\n    print("row", i)\nif n > 0:\n    print("done", a[0])\n',
 java:'import java.util.Scanner;\npublic class Main {\n public static void main(String[] args) {\n  Scanner in = new Scanner(System.in);\n  System.out.print("value: ");\n  int n = in.nextInt();\n  int[] a = {3,1,4};\n  for (int i=0;i<80;i++) {\n   System.out.println("row " + i);\n  }\n  if (n>0) {\n   System.out.println("done " + a[0]);\n  }\n }\n}',
 c:'#include <stdio.h>\nint main(void) {\n int n;\n printf("value: ");\n scanf("%d", &n);\n int a[] = {3,1,4};\n for (int i=0;i<80;i++) {\n  printf("row %d\\n", i);\n }\n if (n>0) {\n  printf("done %d\\n", a[0]);\n }\n return 0;\n}',
 cpp:'#include <iostream>\nint main() {\n int n;\n std::cout << "value: ";\n std::cin >> n;\n int a[] = {3,1,4};\n for (int i=0;i<80;i++) {\n  std::cout << "row " << i << "\\n";\n }\n if (n>0) {\n  std::cout << "done " << a[0] << "\\n";\n }\n return 0;\n}'
};
(async()=>{
 const out=path.resolve('.qa/preview7-scroll-'+Date.now());fs.mkdirSync(out,{recursive:true});
 const exe=path.resolve(process.argv[2]||'../../../outputs/Spandy-Shows-1.4.5-Comparison-Preview-7/Spandy Shows/Spandy Shows.exe');
 const app=await _electron.launch({executablePath:exe,args:['--no-integration','--data-dir='+out],timeout:90000});
 const report=[],errors=[];
 try{
  const page=await app.firstWindow();page.setDefaultTimeout(60000);page.on('pageerror',e=>errors.push(e.message));await page.waitForURL('spandy://app/**');await page.locator('.monaco-editor .view-lines').waitFor();
  const button=name=>page.getByRole('button',{name,exact:true});
  await app.evaluate(({BrowserWindow})=>{const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:'));w.unmaximize();w.setBounds({width:1440,height:900})});
  for(const [language,source] of Object.entries(samples)){
   await page.getByRole('tab',{name:({python:'Python',java:'Java',c:'C',cpp:'C++'})[language],exact:true}).click();
   await page.locator('.monaco-editor').click({position:{x:100,y:45}});await page.keyboard.press('Control+A');
   await page.evaluate(s=>{const d=new DataTransfer();d.setData('text/plain',s);document.activeElement.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:d}))},source);
   await button('Canvas').click();
   for(const mode of ['Run code','Visualize']){
    const posted=page.waitForResponse(r=>r.url().endsWith('/jobs')&&r.request().method()==='POST');await button(mode).click();const job=await (await posted).json();
    await page.waitForFunction(()=>document.querySelector('#runtime-input')||[...document.querySelectorAll('button')].some(b=>b.textContent.includes('Go to input line')));if(await page.getByRole('button',{name:/Go to input line/}).isVisible())await page.getByRole('button',{name:/Go to input line/}).click();await page.getByLabel('Program input',{exact:true}).fill('7');await button('Continue').click();await button('Stop execution').waitFor({state:'hidden'});
    if(mode==='Visualize'){
     const trace=await page.evaluate(async id=>(await fetch('/api/jobs/'+id+'/trace?offset=0')).json(),job.id);
     const state=trace.steps.findIndex(s=>s.stdout.includes('row 79')&&(s.frames.length||Object.keys(s.globals).length));assert.ok(state>=0);
     await page.getByLabel('Execution step',{exact:true}).evaluate((e,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,''+n);e.dispatchEvent(new Event('input',{bubbles:true}))},state);
     await page.locator('.whiteboard-viewport').waitFor();
     for(const size of [{width:1280,height:720},{width:1600,height:1000}]){
      await app.evaluate(({BrowserWindow},size)=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().startsWith('spandy:')).setBounds(size),size);
      await page.waitForTimeout(300);
      const metrics=await page.evaluate(()=>{
       const sc=document.querySelector('.visual-content'),board=document.querySelector('.view-canvas');sc.scrollTop=board.offsetTop-sc.offsetTop;
       return {height:sc.clientHeight,board:board.getBoundingClientRect().height,overflow:sc.scrollHeight-sc.clientHeight,console:getComputedStyle(document.querySelector('.console')).overflowY};
      });assert.ok(metrics.board>=metrics.height-2,'output shrinks canvas');assert.ok(metrics.overflow>500);assert.equal(metrics.console,'visible');
      await page.waitForTimeout(180);
      const shown=await page.evaluate(()=>{const sc=document.querySelector('.visual-content').getBoundingClientRect(),b=document.querySelector('.whiteboard-viewport').getBoundingClientRect();return {top:b.top-sc.top,bottom:b.bottom-sc.bottom}});assert.ok(shown.top>=-3&&shown.bottom<=3,'full canvas cannot be reached');
      await page.screenshot({path:path.join(out,language+'-'+size.width+'.png')});
      await page.locator('.visual-content').evaluate(e=>e.scrollTop=0);const board=await page.locator('.visual-content').boundingBox();
      await page.mouse.move(board.x+board.width-40,board.y+board.height/2);await page.mouse.wheel(0,400);await page.waitForTimeout(180);
      assert.ok(await page.locator('.visual-content').evaluate(e=>e.scrollTop>0),'wheel does not scroll to canvas');
     }
     await button('Collapse output').click();await page.waitForTimeout(200);assert.equal(await page.locator('.console').isVisible(),false);await page.getByRole('button',{name:/Show output/}).click();
    }else{assert.ok((await page.locator('.console pre').innerText()).includes('row 79'));}
    report.push({language,mode,passed:true});console.log(language,mode,'PASS');
   }
  }
  assert.deepEqual(errors,[]);fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log('PASS',out);
 }finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


