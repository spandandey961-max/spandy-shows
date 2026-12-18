from pathlib import Path
import runpy,os,json,asyncio,time
f=runpy.run_path('tests/verify_release_stress.py',run_name='fixtures');out=f['out'];execute=f['execute_job'];Request=f['JobRequest']
from backend.runner import pending_input,respond
from backend.schema import InputResponse
root=out/'interactive workspace नमस्ते';root.mkdir(exist_ok=True);os.environ['SPANDY_JOB_ROOT']=str(root)
sources={'python':'import sys\ntotal=0\nfor line in sys.stdin:\n    total+=int(line)\nprint(total)','c':'#include <stdio.h>\nint main(void){int x,sum=0;while(scanf("%d",&x)==1){sum+=x;}printf("%d\\n",sum);return 0;}','cpp':'#include <iostream>\nint main(){int x,sum=0;while(std::cin>>x){sum+=x;}std::cout<<sum<<"\\n";}','java':'import java.util.Scanner;class Main{public static void main(String[] args){Scanner s=new Scanner(System.in);int sum=0;while(s.hasNextInt()){sum+=s.nextInt();}System.out.println(sum);}}'}
async def main():
 rows=[]
 for lang,source in sources.items():
  for mode in ('run','visualize'):
   job={'id':'live-'+lang+'-'+mode,'program':Request(language=lang,source=source,execution=mode,interactive=True),'cancel':asyncio.Event()};task=asyncio.create_task(execute(job));sent=set();start=time.monotonic()
   while not task.done():
    if time.monotonic()-start>45:job['cancel'].set();break
    p=pending_input(job)
    if p and p['id'] not in sent:
     assert respond(job,InputResponse(id=p['id'],text='7' if not sent else '',eof=bool(sent)))
     sent.add(p['id'])
    await asyncio.sleep(.03)
   t=await task;actual=t['steps'][-1]['stdout'].strip() if t['steps'] else ''
   row={'language':lang,'mode':mode,'passed':t['status']=='completed' and actual=='7' and len(sent)==2,'responses':len(sent),'status':t['status'],'actual':actual,'diagnostics':t['diagnostics']};rows.append(row);print(json.dumps(row),flush=True)
 (out/'unicode-interactive-results.json').write_text(json.dumps(rows,indent=2));assert all(r['passed'] for r in rows),'Interactive Unicode gate failed'
asyncio.run(main())
