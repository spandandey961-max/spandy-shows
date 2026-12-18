"""Additional independent programs for compound conditions and replay."""
from pathlib import Path
import asyncio,json,os,sys
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
bundle=Path(sys.argv[1]).resolve();qa=ROOT/'.qa'
config={name:str(bundle/f'runtime/{group}/bin/{name}.exe') for name,group in [('java','java'),('javac','java'),('gcc','c'),('gdb','c')]}
(qa/'extended-runtime.json').write_text(json.dumps(config),encoding='utf8')
os.environ.update(SPANDY_EXECUTION_MODE='trusted-local',SPANDY_TRUST_LOCAL_CODE='1',SPANDY_CONFIG_PATH=str(qa/'extended-runtime.json'),SPANDY_JOB_ROOT=str(qa/'extended-jobs'),SPANDY_JAVA_HELPERS=str(bundle/'app/backend/java/classes'),SPANDY_C_HELPERS=str(bundle/'app/backend/c/classes'))
from backend.runner import execute_job
from backend.schema import JobRequest
def wrap(lang,body):
 if lang=='python':return body
 if lang=='java':return 'class Main {\n public static void main(String[] args) {\n'+body+'\n }\n}'
 return '#include <stdio.h>\nint main(void) {\n'+body+'\n return 0;\n}'
cases=[]
for lang in ['python','java','c','cpp']:
 py=lang=='python'
 def output(expr):return 'print('+expr+')' if py else 'System.out.println('+expr+');' if lang=='java' else 'printf("%d\\n",'+expr+');'
 compound='a=12\nb=38\nc=2\nd=7\nif a < b and c < d:\n    print(1)\nif a > b or c > d:\n    print(0)\n' if py else 'int a=12,b=38,c=2,d=7;\nif (a < b && c < d) {\n '+output('1')+'\n}\nif (a > b || c > d) {\n '+output('0')+'\n}'
 cases.append(dict(language=lang,name='compound-both',source=wrap(lang,compound),expected='1'))
 matrix='g=[[-2,4],[1,4]]\ncount=0\nfor i in range(2):\n    for j in range(2):\n        if g[i][j] >= g[j][i]:\n            count+=1\nprint(count)\n' if py else ('int[][] g={{-2,4},{1,4}};' if lang=='java' else 'int g[2][2]={{-2,4},{1,4}};')+'\nint count=0;\nfor (int i=0;i<2;i++) {\n for (int j=0;j<2;j++) {\n if (g[i][j] >= g[j][i]) {\n count++;\n }\n }\n}\n'+output('count')
 cases.append(dict(language=lang,name='matrix-transpose',source=wrap(lang,matrix),expected='3'))
 nested='a=3\nb=6\nc=9\nif ((a+b)) == (c):\n    if not (a > b):\n        print(c)\nif (a == b) or ((b == 6) and (c < 0)):\n    print(99)\n' if py else 'int a=3,b=6,c=9;\nif (((a+b)) == (c)) {\n if (!(a > b)) {\n '+output('c')+'\n }\n}\nif ((a == b) || ((b == 6) && (c < 0))) {\n '+output('99')+'\n}'
 cases.append(dict(language=lang,name='nested-not',source=wrap(lang,nested),expected='9'))
 if py:
  strings='left="amber"\nright="green"\nif left < right:\n    print(1)\nif left == right:\n    print(0)\nif 0 <= len(left) < 8:\n    print(2)\n'
  cases.append(dict(language=lang,name='strings-chain',source=strings,expected='1\n2'))
 else:
  chars="char a='c',b='m';\nif (a < b) {\n "+output('1')+"\n}\nif (a == b) {\n "+output('0')+"\n}\nint score=4;\n"+('boolean' if lang=='java' else 'int')+" ok = (score >= 4);\nif (ok == "+('true' if lang=='java' else '1')+") {\n "+output('2')+"\n}"
  cases.append(dict(language=lang,name='characters-bool',source=wrap(lang,chars),expected='1\n2'))
async def main():
 results=[]
 for repeat in range(2):
  for case in cases:
   trace=await execute_job({'id':'extended-'+case['language']+'-'+case['name']+'-'+str(repeat),'program':JobRequest(language=case['language'],source=case['source'],execution='visualize'),'cancel':asyncio.Event()})
   assert trace['status']=='completed',(case['language'],case['name'],trace['diagnostics'])
   assert trace['steps'][-1]['stdout'].strip().replace('\r\n','\n')==case['expected'],case
   results.append({**case,'repeat':repeat,'trace':trace})
   (qa/'extended-comparison-traces.json').write_text(json.dumps(results),encoding='utf8')
   print(case['language'],case['name'],repeat,'PASS',len(trace['steps']),flush=True)
asyncio.run(main())
