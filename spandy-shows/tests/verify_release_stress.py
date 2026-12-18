"""Repeat real desktop-engine stress cases; preserve sources and honest failures."""
from pathlib import Path
import sys,os,json,asyncio,time
base=Path.cwd().parents[2];bundle=Path(sys.argv[1]);out=base/'outputs/Studio-3-Release-QA';out.mkdir(exist_ok=True)
sys.path.insert(0,str(Path.cwd() if '--source' in sys.argv else bundle/'app'))
qa=out/('jobs-'+str(time.time_ns()));qa.mkdir()
config={name:str(bundle/f'runtime/{group}/bin/{name}.exe') for name,group in [('gcc','c'),('gdb','c'),('java','java'),('javac','java')]}
(qa/'runtime.json').write_text(json.dumps(config));os.environ.update(SPANDY_CONFIG_PATH=str(qa/'runtime.json'),SPANDY_JOB_ROOT=str(qa),SPANDY_EXECUTION_MODE='trusted-local',SPANDY_TRUST_LOCAL_CODE='1',SPANDY_JAVA_HELPERS=str(bundle/'app/backend/java/classes'),SPANDY_C_HELPERS=str(bundle/'app/backend/c/classes'))
from backend.runner import execute_job
from backend.schema import JobRequest,Trace
cases=[]
for lang,head,statement,tail in [
 ('python','total=0\n','total += 1\n','print(total)\n'),
 ('c','#include <stdio.h>\nint main(void){long long total=0;\n','total += 1;\n','printf("%lld\\n",total);return 0;}\n'),
 ('cpp','#include <iostream>\nint main(){long long total=0;\n','total += 1;\n','std::cout<<total<<"\\n";}\n'),
 ('java','public class Main{public static void main(String[] args){long total=0;\n','total += 1;\n','System.out.println(total);}}\n')]:
 cases.append((lang,'1000-lines',head+statement*1000+tail,'1000'))
cases += [
 ('python','collections-alias-files', '''from collections import deque, Counter
values=list(range(64))
d={str(x):x*x for x in values}
alias=d
q=deque(values)
counts=Counter(x%4 for x in values)
while q:
    x=q.popleft()
    alias[str(x)]+=1
with open('report.txt','w') as f:
    f.write(str(sum(alias.values())))
print(sum(alias.values()),sum(counts.values()))
''','85408 64'),
 ('c','array-heap-files','''#include <stdio.h>
#include <stdlib.h>
typedef struct Node {int value; struct Node *next;} Node;
int main(void){
 int a[64],sum=0;
 for(int i=0;i<64;i++){a[i]=i;sum+=a[i];}
 Node *head=malloc(sizeof(Node)),*tail=malloc(sizeof(Node));
 head->value=sum;head->next=tail;tail->value=64;tail->next=NULL;
 FILE *f=fopen("report.txt","w");fprintf(f,"%d",head->value);fclose(f);
 printf("%d %d\\n",head->value,head->next->value);
 free(tail);free(head);return 0;
}''','2016 64'),
 ('cpp','stl-alias-files','''#include <vector>
#include <unordered_map>
#include <queue>
#include <fstream>
#include <iostream>
int main(){
 std::vector<int> a(64);std::unordered_map<int,int> d;std::priority_queue<int> q;
 for(int i=0;i<64;i++){a[i]=i;d[i]=i*i;q.push(i);}
 auto &alias=d;
 long long sum=0;
 for(int i=0;i<64;i++){alias[i]+=1;sum+=alias[i];}
 std::ofstream f("report.txt");f<<sum;f.close();
 std::cout<<sum<<" "<<q.top()<<"\\n";
}''','85408 63'),
 ('java','collections-alias-files','''import java.util.*;
import java.io.*;
public class Main{public static void main(String[] args)throws Exception{
 int[] a=new int[64];HashMap<Integer,Integer> map=new HashMap<>();ArrayList<Integer> list=new ArrayList<>();
 for(int i=0;i<64;i++){a[i]=i;map.put(i,i*i);list.add(i);}
 HashMap<Integer,Integer> alias=map;long sum=0;
 for(int i=0;i<64;i++){alias.put(i,alias.get(i)+1);sum+=alias.get(i);}
 PrintWriter f=new PrintWriter("report.txt");f.println(sum);f.close();
 System.out.println(sum+" "+list.size());
}}''','85408 64')]
# Separate statements onto distinct source lines to check iteration replay too.
for lang,name,source,expected in list(cases):
 if name=='1000-lines' or lang=='python':continue
 if lang=='c':source=source.replace('for(int i=0;i<64;i++){a[i]=i;sum+=a[i];}', 'for(int i=0;i<64;i++){\n a[i]=i;\n sum+=a[i];\n}')
 elif lang=='cpp':source=source.replace('for(int i=0;i<64;i++){a[i]=i;d[i]=i*i;q.push(i);}', 'for(int i=0;i<64;i++){\n a[i]=i;\n d[i]=i*i;\n q.push(i);\n}').replace('for(int i=0;i<64;i++){alias[i]+=1;sum+=alias[i];}', 'for(int i=0;i<64;i++){\n alias[i]+=1;\n sum+=alias[i];\n}')
 else:source=source.replace('for(int i=0;i<64;i++){a[i]=i;map.put(i,i*i);list.add(i);}', 'for(int i=0;i<64;i++){\n a[i]=i;\n map.put(i,i*i);\n list.add(i);\n}').replace('for(int i=0;i<64;i++){alias.put(i,alias.get(i)+1);sum+=alias.get(i);}', 'for(int i=0;i<64;i++){\n alias.put(i,alias.get(i)+1);\n sum+=alias.get(i);\n}')
 cases.append((lang,name+'-multiline',source,expected))
async def main():
 results=[]
 for lang,name,source,expected in cases:
  if len(sys.argv)>2 and sys.argv[2]=='multiline' and not name.endswith('-multiline'):continue
  (out/(lang+'-'+name+('.py' if lang=='python' else '.java' if lang=='java' else '.cpp' if lang=='cpp' else '.c'))).write_text(source,encoding='utf-8')
  for mode in ('run','visualize'):
   for repeat in range(2):
    t=await execute_job({'id':f'{lang}-{name}-{mode}-{repeat}','program':JobRequest(language=lang,source=source,execution=mode),'cancel':asyncio.Event()})
    Trace.model_validate(t)
    actual=t['steps'][-1]['stdout'].strip() if t['steps'] else ''
    passed=t['status']=='completed' and actual==expected
    r={'language':lang,'case':name,'mode':mode,'repeat':repeat+1,'passed':passed,'status':t['status'],'reason':t['terminationReason'],'steps':len(t['steps']),'durationMs':t.get('durationMs'),'expected':expected,'actual':actual,'diagnostics':t['diagnostics']}
    if mode=='visualize':
     r['maxObjects']=max((len(step['objects']) for step in t['steps']),default=0)
     if name.endswith('-multiline'):r['passed']=passed and len(t['steps'])>=128
    results.append(r);(out/('multiline-results.json' if len(sys.argv)>2 else 'stress-results.json')).write_text(json.dumps(results,indent=2));print(json.dumps(r),flush=True)
    if not passed: print('RELEASE GATE FAILURE',flush=True)
 assert all(r['passed'] for r in results), 'Release gate failed; see stress-results.json'
if __name__=='__main__':asyncio.run(main())
