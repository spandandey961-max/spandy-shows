"""C++ end-to-end checks against the real compiler and debugger."""
import asyncio
import base64
import json
import os
import time
from pathlib import Path

import pytest

from backend.runner import execute_job, respond, pending_input
from backend.schema import JobRequest, InputResponse

CASES = [
    ('dp', '#include <vector>', 'std::vector<int> dp(11);\ndp[1]=1;\nfor(int i=2;i<=10;++i) {\ndp[i]=dp[i-1]+dp[i-2];\n}\nstd::cout<<dp[10];', '55'),
    ('linked-list', '', 'struct Node {int x; Node* next;};\nNode* a=new Node{1,new Node{2,new Node{3,nullptr}}};\nint sum=0;\nwhile(a) {\nsum+=a->x;\nNode* old=a;\na=a->next;\ndelete old;\n}\nstd::cout<<sum;', '6'),
    ('tree', '', 'struct Node {int x; Node* left; Node* right; int sum(){return x+(left?left->sum():0)+(right?right->sum():0);}};\nNode a{2,nullptr,nullptr}, b{3,nullptr,nullptr}, root{1,&a,&b};\nstd::cout<<root.sum();', '6'),
    ('dijkstra', '#include <vector>\n#include <queue>\n#include <functional>\n#include <utility>', 'using P=std::pair<int,int>;\nstd::vector<std::vector<P>> g={{{1,2},{2,7}},{{2,1}}, {}};\nstd::vector<int> d(3,999);\nstd::priority_queue<P,std::vector<P>,std::greater<P>> q;\nd[0]=0; q.push({0,0});\nwhile(!q.empty()) {\nauto [cost,u]=q.top(); q.pop();\nif(cost!=d[u]) continue;\nfor(auto [v,w]:g[u]) {\nif(d[v]>cost+w) {d[v]=cost+w; q.push({d[v],v});}\n}\n}\nstd::cout<<d[2];', '3'),
    ('numeric', '#include <numeric>\n#include <cmath>\n#include <complex>', 'std::complex<double> z(3,4);\nstd::cout<<std::gcd(24,18)<<":"<<std::abs(z);', '6:5'),
    ('array-span', '#include <array>\n#include <span>', 'std::array<int,3> a={1,2,3};\nstd::span<int> view(a);\nview[1]=9;\nstd::cout<<a[1];', '9'),
    ('format', '#include <format>', 'std::cout<<std::format("{} + {} = {}",2,3,5);', '2 + 3 = 5'),
    ('filesystem', '#include <filesystem>\n#include <fstream>', 'std::ofstream("sample.txt")<<"abc";\nstd::cout<<std::filesystem::file_size("sample.txt");', '3'),
    ('template-lambda', '', 'auto twice=[]<typename T>(T value) {return value+value;};\nconstexpr int x=3;\nstd::cout<<twice(x);', '6'),
    ('sort', '#include <algorithm>\n#include <vector>', 'std::vector<int> a={4,1,3,2};\nstd::sort(a.begin(),a.end());\nfor(int x:a) std::cout<<x;', '1234'),
    ('map', '#include <map>', 'std::map<int,int> a;\na[2]=7;\na[1]=9;\nstd::cout<<a[1]+a[2];', '16'),
    ('unordered', '#include <unordered_map>\n#include <unordered_set>', 'std::unordered_map<int,int> a={{1,4}};\nstd::unordered_set<int> b={1,1,2};\nstd::cout<<a[1]+b.size();', '6'),
    ('adapters', '#include <queue>\n#include <stack>', 'std::priority_queue<int> q;\nq.push(3); q.push(8);\nstd::stack<int> s;\ns.push(2);\nstd::cout<<q.top()+s.top();', '10'),
    ('list', '#include <list>\n#include <deque>', 'std::list<int> a={1,2};\nstd::deque<int> b={3,4};\nstd::cout<<a.front()+b.back();', '5'),
    ('matrix', '', 'int A[2][2]={{1,2},{3,4}}, B[2][2]={{5,6},{7,8}}, C[2][2]={};\nfor(int i=0;i<2;i++) {\nfor(int j=0;j<2;j++) {\nfor(int k=0;k<2;k++) {\nC[i][j]+=A[i][k]*B[k][j];\n}\n}\n}\nstd::cout<<C[0][0]<<" "<<C[1][1];', '19 50'),
    ('pointers', '', 'int a[]={5,10,15,15};\nint *p=&a[3];\n*p=40;\nint sum=0;\nfor(int *q=a;q!=a+4;++q) sum+=*q;\nstd::cout<<sum;', '70'),
    ('smart', '#include <memory>', 'auto a=std::make_unique<int>(42);\nauto b=std::make_shared<int>(3);\nstd::cout<<*a+*b;', '45'),
    ('utilities', '#include <optional>\n#include <variant>\n#include <tuple>', 'std::optional<int> a=7;\nstd::variant<int,double> b=2;\nauto [x,y]=std::make_tuple(3,4);\nstd::cout<<*a+std::get<int>(b)+x+y;', '16'),
    ('ranges', '#include <ranges>\n#include <vector>', 'std::vector<int> a={1,2,3,4};\nint sum=0;\nfor(int x:a|std::views::filter([](int x){return x%2==0;})) sum+=x;\nstd::cout<<sum;', '6'),
    ('files', '#include <fstream>', 'std::ofstream("data.txt")<<42;\nint n=0;\nstd::ifstream("data.txt")>>n;\nstd::cout<<n;', '42'),
    ('exceptions', '#include <stdexcept>', 'try {\nthrow std::runtime_error("expected");\n} catch(const std::exception& e) {\nstd::cout<<e.what();\n}', 'expected'),
    ('recursion', '', 'std::cout<<factorial(6);', '720'),
    ('polymorphism', '', 'Derived d;\nBase &b=d;\nstd::cout<<b.value();', '9'),
    ('binary-search', '#include <algorithm>\n#include <vector>', 'std::vector<int> a={1,3,5,7};\nstd::cout<<std::binary_search(a.begin(),a.end(),5);', '1'),
    ('graph-bfs', '#include <vector>\n#include <queue>', 'std::vector<std::vector<int>> g={{1,2},{3},{3},{}};\nstd::vector<bool> seen(4);\nstd::queue<int> q;\nq.push(0); seen[0]=true;\nwhile(!q.empty()) {\nint u=q.front(); q.pop();\nstd::cout<<u;\nfor(int v:g[u]) {\nif(!seen[v]) {seen[v]=true; q.push(v);}\n}\n}', '0123'),
]

def source_for(name, headers, body):
    helper = ('int factorial(int n) {\nreturn n<2?1:n*factorial(n-1);\n}\n' if name=='recursion' else
              'struct Base { virtual int value(){return 1;} virtual ~Base()=default; };\nstruct Derived: Base { int value() override { return 9; } };\n' if name=='polymorphism' else '')
    return '#include <iostream>\n'+headers+'\n'+helper+'int main() {\n'+body+'\n}\n'

def run(source, mode='visualize', **kwargs):
    job={'id':'cpp-check','program':JobRequest(language='cpp',source=source,execution=mode,**kwargs),'cancel':asyncio.Event()}
    trace=asyncio.run(execute_job(job))
    assert trace['status']=='completed', (trace.get('terminationReason'),trace.get('diagnostics'))
    assert trace['language']=='cpp'
    return trace

@pytest.mark.parametrize('mode',['run','visualize'])
@pytest.mark.parametrize('name,headers,body,expected', CASES, ids=[c[0] for c in CASES])
def test_cpp_programs(mode,name,headers,body,expected):
    trace=run(source_for(name,headers,body),mode)
    assert trace['steps'][-1]['stdout'].strip()==expected
    if mode=='visualize':
        assert any(s['location'] and s['location']['file']=='main.cpp' for s in trace['steps'])

def test_container_cells():
    trace=run(source_for('sort','#include <vector>\n#include <map>', 'std::vector<int> a={2,4,6};\nstd::map<int,int> m={{1,9}};\na[1]=7;\nstd::cout<<a[1];'))
    objects=[o for s in trace['steps'] for o in s['objects'].values()]
    assert any([v.get('value') for v in o['items']]==[2,7,6] for o in objects)
    assert any(o['entries'] and o['entries'][0][0].get('value')==1 and o['entries'][0][1].get('value')==9 for o in objects)

@pytest.mark.parametrize('mode',['run','visualize'])
def test_live_input_and_fresh_runs(mode):
    async def session(answer):
        job={'id':'cpp-live','program':JobRequest(language='cpp',source=source_for('input','','int x;\nstd::cout<<"Number: ";\nstd::cin>>x;\nstd::cout<<x*2;'), execution=mode,interactive=True),'cancel':asyncio.Event()}
        task=asyncio.create_task(execute_job(job))
        deadline=time.monotonic()+40
        while not task.done() and time.monotonic()<deadline:
            await asyncio.sleep(.05)
            pending=pending_input(job)
            if pending:
                assert respond(job,InputResponse(id=pending['id'],text=str(answer)))
                break
        else:
            job['cancel'].set()
            trace=await task
            pytest.fail('No interactive prompt: '+str(trace))
        trace=await task
        assert trace['status']=='completed',trace
        assert trace['steps'][-1]['stdout']=='Number: '+str(answer*2)
    asyncio.run(session(7))
    asyncio.run(session(11))

def test_legacy_saved_cpp():
    assert JobRequest(language='c',nativeMode='cpp',source='int main(){}').language=='cpp'

def test_helper_and_arguments():
    trace=run('#include <iostream>\n#include "helper.h"\nint main(int argc,char** argv) {\nstd::cout<<number()<<":"<<argc<<":"<<argv[1];\n}', 'run', arguments=['hello'],files={'helper.h':base64.b64encode(b'inline int number(){return 42;}').decode()})
    assert trace['steps'][-1]['stdout']=='42:2:hello'

@pytest.mark.parametrize('mode',['run','visualize'])
@pytest.mark.parametrize('body,answers,expected',[
    ('std::ios::sync_with_stdio(false);\nint x;\nstd::cin>>x;\nstd::cout<<x;', ['13'], '13'),
    ('using namespace std;\nint x;\ncin>>x;\ncout<<x;', ['14'], '14'),
    ('std::string s;\nstd::getline(std::cin,s);\nstd::cout<<s;', ['hello world'], 'hello world'),
    ('int x,total=0;\nwhile(std::cin>>x) {\ntotal+=x;\n}\nstd::cout<<total;', ['3','4',None], '7'),
    ('int x=9;\nstd::cin>>x;\nif(std::cin.fail()) {\nstd::cout<<"invalid";\n}', ['oops'], 'invalid'),
    ('int x;\nstd::scanf("%d",&x);\nstd::cout<<x;', ['17'], '17'),
])
def test_live_stream_semantics(mode,body,answers,expected):
    async def session():
        job={'id':'stream','program':JobRequest(language='cpp',source=source_for('stream','#include <string>\n#include <cstdio>',body),execution=mode,interactive=True),'cancel':asyncio.Event()}
        task=asyncio.create_task(execute_job(job))
        deadline=time.monotonic()+40
        sent=0
        while not task.done() and time.monotonic()<deadline:
            await asyncio.sleep(.025)
            pending=pending_input(job)
            if pending:
                if sent>=len(answers):
                    job['cancel'].set()
                    await task
                    pytest.fail('Unexpected additional input request')
                answer=answers[sent];sent+=1
                assert respond(job,InputResponse(id=pending['id'],text=answer or '',eof=answer is None))
        if not task.done():
            job['cancel'].set()
        trace=await task
        assert trace['status']=='completed',trace['diagnostics']
        assert sent==len(answers)
        assert trace['steps'][-1]['stdout']==expected
    asyncio.run(session())

def test_no_hidden_missing_header():
    trace=asyncio.run(execute_job({'id':'bad','program':JobRequest(language='cpp',source='int main(){ std::cout<<1; }'),'cancel':asyncio.Event()}))
    assert trace['terminationReason']=='compilation_error'

def test_source_mapping_preserves_literals_and_members():
    from backend.cpp_source import instrument
    source='// std::cin\nconst char* s=R"tag(std::cin)tag";\nstruct X { int cin; };\nusing std::cin;\nstd::cin >> x;'
    mapped=instrument(source)
    assert 'R"tag(std::cin)tag"' in mapped
    assert 'using std::cin;' in mapped
    assert 'int cin;' in mapped
    assert '::spandy_cpp::input(5) >> x;' in mapped

def test_new_delete_heap_nodes():
    source='''#include <iostream>
struct Node { int value; Node* next; };
int main() {
    Node* tail = new Node{7, nullptr};
    Node* head = new Node{3, tail};
    std::cout << head->value + head->next->value;
    delete tail;
    delete head;
}
'''
    trace=run(source)
    objects=[obj for step in trace['steps'] for obj in step['objects'].values()]
    assert trace['steps'][-1]['stdout']=='10'
    assert any(obj['fields'].get('value',{}).get('value')==7 and obj.get('allocation')=='allocated' for obj in objects)
    assert any(obj['fields'].get('next',{}).get('kind')=='reference' for obj in objects)

def test_string_cells():
    trace=run(source_for('string','#include <string>','std::string text="cat";\ntext[1]=\'o\';\nstd::cout<<text;'))
    assert trace['steps'][-1]['stdout']=='cot'
    assert any([v.get('value') for v in obj['items']]==list('cot') for step in trace['steps'] for obj in step['objects'].values())

def test_compilation_cache_reuses_binary_not_execution(tmp_path,monkeypatch):
    from backend import c_worker
    from backend.runner import binary
    monkeypatch.setenv('SPANDY_GCC',binary('gcc'))
    monkeypatch.setenv('PATH',str(Path(binary('gcc')).parent)+os.pathsep+os.environ['PATH'])
    monkeypatch.setenv('SPANDY_C_CACHE',str(tmp_path/'cache'))
    original=c_worker.subprocess.run
    builds=[]
    def measured(command=None,**options):
        if command is None:
            command=options.pop('args')
        if 'cpp_main.cpp' in command and '-o' in command:
            builds.append(command)
        return original(command,**options)
    monkeypatch.setattr(c_worker.subprocess,'run',measured)
    request={'language':'cpp','source':source_for('cache','','int n;\nstd::cin>>n;\nstd::cout<<n;'),'execution':'run','stdin':'3'}
    for index,value in enumerate(['3','9']):
        folder=tmp_path/str(index);folder.mkdir();(folder/'files').mkdir()
        trace=c_worker.execute({**request,'stdin':value},folder)
        assert trace['status']=='completed',trace['diagnostics']
        assert trace['steps'][-1]['stdout']==value
    assert len(builds)==1, 'Unchanged source should compile once while both runs consume fresh input'

def test_string_map_keys_remain_compact():
    trace=run(source_for('map-string','#include <string>\n#include <map>','std::map<std::string,int> values={{"A",7}};\nstd::string text="cot";\nstd::cout<<text<<values["A"];'))
    assert trace['steps'][-1]['stdout']=='cot7'
    assert any(pair[0].get('value')=='A' for step in trace['steps'] for obj in step['objects'].values() for pair in obj['entries'])
    assert any([v.get('value') for v in obj['items']]==list('cot') for step in trace['steps'] for obj in step['objects'].values())
