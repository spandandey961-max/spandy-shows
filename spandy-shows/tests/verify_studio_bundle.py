from pathlib import Path
import os,sys,json,asyncio
bundle=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(bundle/'app'))
config={name:str(bundle/f'runtime/{group}/bin/{name}.exe') for name,group in [('java','java'),('javac','java'),('gcc','c'),('gdb','c')]}
qa=Path.cwd()/'.runtime/studio-bundle-check';qa.mkdir(parents=True,exist_ok=True)
(qa/'runtime.json').write_text(json.dumps(config))
os.environ.update(SPANDY_EXECUTION_MODE='trusted-local',SPANDY_TRUST_LOCAL_CODE='1',SPANDY_CONFIG_PATH=str((qa/'runtime.json').resolve()),SPANDY_JOB_ROOT=str(qa.resolve()),SPANDY_JAVA_HELPERS=str(bundle/'app/backend/java/classes'),SPANDY_C_HELPERS=str(bundle/'app/backend/c/classes'),PATH=os.path.join(os.environ['SYSTEMROOT'],'System32'))
from backend.runner import execute_job
from backend.schema import JobRequest
sources={
'python':'a=int(input())\nb=int(input())\nprint(a+b)',
'java':'import java.util.Scanner; class Main { public static void main(String[] args) { Scanner s=new Scanner(System.in); int a=s.nextInt(); int b=s.nextInt(); System.out.println(a+b); } }',
'c':'#include <stdio.h>\nint main(void) { int a,b; if(scanf("%d%d",&a,&b)!=2)return 1; printf("%d\\n",a+b); return 0; }',
'cpp':'#include <iostream>\nint main() { int a,b; std::cin>>a>>b; std::cout<<a+b<<"\\n"; }'
}
async def main():
 results=[]
 for repetition in range(2):
  for mode in ('run','visualize'):
   for language,source in sources.items():
    trace=await execute_job({'id':f'qa-{language}-{repetition}-{mode}','program':JobRequest(language=language,source=source,stdin='3\n4\n',execution=mode),'cancel':asyncio.Event()})
    assert trace['status']=='completed',trace['diagnostics']
    assert trace['steps'][-1]['stdout'].replace('\r\n','\n')=='7\n',trace
    assert trace['durationMs']>0
    result={'language':language,'mode':mode,'repeat':repetition+1,'steps':len(trace['steps']),'durationMs':trace['durationMs'],'peakMemoryMiB':trace['peakMemoryMiB']}
    print(json.dumps(result),flush=True);results.append(result)
 (qa/'results.json').write_text(json.dumps(results,indent=2))
asyncio.run(main())
