from pathlib import Path
import runpy,os,json,asyncio
fixture=runpy.run_path('tests/verify_release_stress.py',run_name='fixtures');out=fixture['out'];execute=fixture['execute_job'];Request=fixture['JobRequest']
qa=out/'workspace with spaces नमस्ते';qa.mkdir(exist_ok=True);os.environ['SPANDY_JOB_ROOT']=str(qa)
sources={'python':'print("Hello नमस्ते")','c':'#include <stdio.h>\nint main(void){puts("Hello नमस्ते");return 0;}','cpp':'#include <iostream>\nint main(){std::cout<<"Hello नमस्ते\\n";}','java':'class Main{public static void main(String[] args){System.out.println("Hello नमस्ते");}}'}
async def main():
 results=[]
 for lang,source in sources.items():
  for mode in ('run','visualize'):
   t=await execute({'id':'unicode-'+lang+'-'+mode,'program':Request(language=lang,source=source,execution=mode),'cancel':asyncio.Event()})
   actual=t['steps'][-1]['stdout'].strip() if t['steps'] else ''
   r={'language':lang,'mode':mode,'passed':t['status']=='completed' and actual=='Hello नमस्ते','status':t['status'],'actual':actual,'diagnostics':t['diagnostics']};results.append(r);print(json.dumps(r),flush=True)
 (out/'unicode-results.json').write_text(json.dumps(results,indent=2))
 assert all(r['passed'] for r in results),'Unicode path gate failed'
asyncio.run(main())
