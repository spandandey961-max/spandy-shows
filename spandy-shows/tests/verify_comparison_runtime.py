"""Compile/trace independent comparison programs using the bundled, unchanged engines."""
from pathlib import Path
import asyncio,json,os,sys,time
ROOT=Path(__file__).resolve().parents[1]
bundle=Path(sys.argv[1]).resolve()
qa=ROOT/'.qa';qa.mkdir(exist_ok=True)
config={name:str(bundle/f'runtime/{group}/bin/{name}.exe') for name,group in [('java','java'),('javac','java'),('gcc','c'),('gdb','c')]}
(qa/'runtime.json').write_text(json.dumps(config),encoding='utf8')
os.environ.update(SPANDY_EXECUTION_MODE='trusted-local',SPANDY_TRUST_LOCAL_CODE='1',SPANDY_CONFIG_PATH=str(qa/'runtime.json'),SPANDY_JOB_ROOT=str(qa/'jobs'),SPANDY_JAVA_HELPERS=str(bundle/'app/backend/java/classes'),SPANDY_C_HELPERS=str(bundle/'app/backend/c/classes'))
sys.path.insert(0,str(ROOT))
from backend.runner import execute_job
from backend.schema import JobRequest

def program(lang,body):
 if lang=='python':return body
 if lang=='java':return 'class Main {\n public static void main(String[] args) {\n'+body+'\n }\n}'
 if lang=='cpp':return '#include <iostream>\n#include <vector>\nint main() {\n'+body+'\n return 0;\n}'
 return '#include <stdio.h>\nint main(void) {\n'+body+'\n return 0;\n}'

programs=[]
for lang in ['python','java','c','cpp']:
 out=lambda s:('print('+s+')' if lang=='python' else 'System.out.println('+s+');' if lang=='java' else 'std::cout << '+s+' << "\\n";' if lang=='cpp' else 'printf("%d\\n", '+s+');')
 py=lang=='python'
 cases=[
 ('binary', 'a=[2,5,8,12,16,23,38,56]\ntarget=38\nlow=0\nhigh=7\nwhile low <= high:\n    mid=(low+high)//2\n    if a[mid] == target:\n        print(mid)\n        break\n    elif a[mid] < target:\n        low=mid+1\n    else:\n        high=mid-1\n' if py else ('int[] a={2,5,8,12,16,23,38,56};' if lang=='java' else 'int a[]={2,5,8,12,16,23,38,56};')+'\nint target=38,low=0,high=7;\nwhile (low <= high) {\n int mid=(low+high)/2;\n if (a[mid] == target) {\n '+out('mid')+'\n break;\n } else if (a[mid] < target) {\n low=mid+1;\n } else {\n high=mid-1;\n }\n}', '6'),
 ('sorting', 'a=[7,2,5]\nfor i in range(2):\n    for j in range(2-i):\n        if a[j] > a[j+1]:\n            a[j],a[j+1]=a[j+1],a[j]\nprint(a[0])\n' if py else ('int[] a={7,2,5};' if lang=='java' else 'int a[]={7,2,5};')+'\nfor (int i=0;i<2;i++) {\n for (int j=0;j<2-i;j++) {\n if (a[j] > a[j+1]) {\n int t=a[j];a[j]=a[j+1];a[j+1]=t;\n }\n }\n}\n'+out('a[0]'),'2'),
 ('matrix', 'a=[[1,9],[4,3]]\ni=0\nj=1\nif a[i][j] > a[1][0]:\n    print(a[i][j])\n' if py else ('int[][] a={{1,9},{4,3}};' if lang=='java' else 'int a[2][2]={{1,9},{4,3}};')+'\nint i=0,j=1;\nif (a[i][j] > a[1][0]) {\n '+out('a[i][j]')+'\n}', '9'),
 ('short', 'a=[4,5]\ni=2\nn=2\nif i < n and a[i] == 4:\n    print(99)\nif i == n or a[i] == 4:\n    print(7)\n' if py else ('int[] a={4,5};' if lang=='java' else 'int a[]={4,5};')+'\nint i=2,n=2;\nif (i < n && a[i] == 4) {\n '+out('99')+'\n}\nif (i == n || a[i] == 4) {\n '+out('7')+'\n}', '7'),
 ('arithmetic','a=12\nb=38\nif a+2 < b:\n    print(14)\nif a == b:\n    print(0)\n' if py else 'int a=12,b=38;\nif (a+2 < b) {\n '+out('14')+'\n}\nif (a == b) {\n '+out('0')+'\n}', '14')]
 if py:cases.append(('membership','a=[2,4,6]\nx=4\nif x in a:\n    print(4)\nif 0 <= x < 5:\n    print(5)\n','4\n5'))
 elif lang in ('c','cpp'):cases.append(('pointer','int a=12,b=38;\nint *p=&a,*q=&b;\nif (*p < *q) {\n '+out('*q')+'\n}\nif (p != '+('nullptr' if lang=='cpp' else 'NULL')+') {\n '+out('*p')+'\n}', '38\n12'))
 else:cases.append(('identity','int[] a={1,2};\nint[] b=a;\nif (a == b) {\n System.out.println(1);\n}\nif (a.length == 2) {\n System.out.println(2);\n}', '1\n2'))
 for name,body,expected in cases:programs.append(dict(language=lang,name=name,source=program(lang,body),expected=expected))

async def main():
 extras=[
  dict(language='python',name='object',source='class Student:\n    def __init__(self):\n        self.marks=40\ns=Student()\nif s.marks > 38:\n    print(s.marks)\n',expected='40'),
  dict(language='java',name='object',source=program('java','class Student { int marks=40; }\nStudent s=new Student();\nif (s.marks > 38) {\n System.out.println(s.marks);\n}'),expected='40'),
  dict(language='c',name='object',source=program('c','struct Student {int marks;};\nstruct Student s={40};\nif (s.marks > 38) {\n printf("%d\\n",s.marks);\n}'),expected='40'),
  dict(language='cpp',name='object',source=program('cpp','struct Student {int marks;};\nStudent s{40};\nif (s.marks > 38) {\n std::cout<<s.marks<<"\\n";\n}'),expected='40'),
  dict(language='cpp',name='vector-size',source=program('cpp','std::vector<int> v={3,7,9};\nint i=1;\nif (v[i] < 9) {\n std::cout<<v[i]<<"\\n";\n}\nif (v.size() == 3) {\n std::cout<<3<<"\\n";\n}'),expected='7\n3'),
 ]
 for lang in ['c','cpp','java']:
  output='System.out.println(ch);' if lang=='java' else 'std::cout<<ch<<"\\n";' if lang=='cpp' else 'printf("%c\\n",ch);'
  extras.append(dict(language=lang,name='character',source=program(lang,"char ch='a';\nif (ch < 'z') {\n "+output+'\n}'),expected='a'))
 programs.extend(extras)
 extra_only=os.environ.get('SPANDY_QA_EXTRA')=='1'
 results=json.loads((qa/'comparison-traces.json').read_text(encoding='utf8')) if extra_only else []
 for repetition in range(2):
  for case in extras if extra_only else programs:
   start=time.monotonic()
   trace=await execute_job({'id':'compare-'+case['language']+'-'+case['name']+'-'+str(repetition),'program':JobRequest(language=case['language'],source=case['source'],execution='visualize'),'cancel':asyncio.Event()})
   assert trace['status']=='completed',(case['language'],case['name'],trace['diagnostics'])
   assert trace['steps'][-1]['stdout'].strip().replace('\r\n','\n')==case['expected'],case
   results.append({**case,'repeat':repetition,'trace':trace})
   (qa/'comparison-traces.json').write_text(json.dumps(results),encoding='utf8')
   print(case['language'],case['name'],repetition,'PASS',len(trace['steps']),round(time.monotonic()-start,2),flush=True)
 print('All',len(results),'real executions passed',flush=True)
asyncio.run(main())
