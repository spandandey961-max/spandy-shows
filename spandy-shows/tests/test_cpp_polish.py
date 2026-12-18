import os
import base64
from pathlib import Path
import pytest
from backend.schema import JobRequest
from backend.cpp_toolchain import verify_windows_cpp
from tests.test_cpp import run

ROOT=Path(__file__).resolve().parents[1]

@pytest.mark.parametrize('standard,value',[('c++17','201703'),('c++20','202002'),('c++23','202302')])
def test_standard_selection(standard,value):
    trace=run('#include <iostream>\nint main(){ std::cout<<__cplusplus; }','run',cppStandard=standard)
    assert trace['steps'][-1]['stdout']==value

def test_invalid_standard_rejected():
    with pytest.raises(ValueError): JobRequest(language='cpp',cppStandard='-fplugin=anything',source='int main(){}')

@pytest.mark.parametrize('name,expected',[
    ('linked-list','6'),('frequency','a: 3\nb: 1\nn: 2'),('adapters','10'),
    ('graph-bfs','0123'),('dijkstra','3'),('tree','6'),('knapsack','Best value: 22'),
    ('window','Best window: 9'),('bits','00000011 count=2')])
@pytest.mark.parametrize('mode',['run','visualize'])
def test_curated_examples(name,expected,mode):
    trace=run((ROOT/f'public/examples/cpp-{name}.cpp').read_text(),mode)
    assert trace['steps'][-1]['stdout'].strip()==expected

def test_large_source_step_fallback():
    source='#include <vector>\n#include <algorithm>\n#include <iostream>\nint main(){\nint total=0;\n'+''.join('total += 1;\n' for _ in range(140))+'std::vector<int> a={3,1,2};\nstd::sort(a.begin(),a.end());\nstd::cout<<total<<":"<<a[0];\n}\n'
    trace=run(source)
    assert trace['steps'][-1]['stdout']=='140:1'
    assert all(s['location'] is None or s['location']['file']=='main.cpp' for s in trace['steps'])

def test_bundling_guard_rejects_missing_components(tmp_path):
    with pytest.raises(RuntimeError,match=r'pretty|printers|g\+\+'):
        verify_windows_cpp(tmp_path)

def test_heap_registry_over_512_allocations():
    source='''#include <iostream>
#include "many_nodes.h"
int main() {
    int* last=make_nodes();
    std::cout<<*last;
    clear_nodes();
}
'''
    # Keep the 600 allocation handles out of the displayed main frame so this
    # tests registry capacity independently of the separate 80-object UI limit.
    helper='''inline int** handles(){static int* p[600];return p;}
inline int* make_nodes(){for(int i=0;i<600;++i) handles()[i]=new int(i);return handles()[599];}
inline void clear_nodes(){for(int i=0;i<600;++i) delete handles()[i];}
'''
    trace=run(source,files={'many_nodes.h':base64.b64encode(helper.encode()).decode()})
    assert trace['steps'][-1]['stdout']=='599'
    assert any(frame['locals'].get('last',{}).get('kind')=='reference' for step in trace['steps'] for frame in step['frames'])

@pytest.mark.parametrize('mode',['run','visualize'])
@pytest.mark.parametrize('headers,body,expected',[
    ('#include <bits/stdc++.h>', 'std::unordered_map<int,int> m={{1,9}};\nstd::thread t([]{});\nt.join();\nstd::regex expression("a+");\nauto p=std::make_unique<int>(3);\nstd::cout<<*p<<":"<<std::regex_match("aa",expression)<<":"<<m[1];','3:1:9'),
    ('#include <bits/stdc++.h>\n#include <ext/pb_ds/assoc_container.hpp>\n#include <ext/pb_ds/tree_policy.hpp>', 'using namespace __gnu_pbds;\ntree<int,null_type,std::less<int>,rb_tree_tag,tree_order_statistics_node_update> values;\nvalues.insert(8);\nvalues.insert(3);\nstd::cout<<values.order_of_key(8);','1'),
    ('#define NDEBUG\n#include <cassert>\n#include <iostream>', 'assert(false);\nstd::cout<<"macro-ok";','macro-ok'),
    ('#include <bit>\n#include <numbers>\n#include <iostream>', 'std::cout<<std::popcount(15u)<<":"<<(std::numbers::pi>3.0);','4:1'),
    ('#include <algorithm>\n#include <vector>\n#include <iostream>', 'std::vector<int> values={3,1,2};\nstd::ranges::sort(values);\nstd::cout<<values[0];','1'),
])
def test_extended_libraries(headers,body,expected,mode):
    trace=run(headers+'\nint main(){\n'+body+'\n}\n',mode)
    assert trace['steps'][-1]['stdout']==expected

def test_standard_is_preserved_in_api_links():
    from fastapi.testclient import TestClient
    from backend.app import app,attempts
    attempts.clear()
    with TestClient(app) as client:
        for standard in ['c++17','c++23']:
            payload={'language':'cpp','source':'int main(){}','cppStandard':standard}
            for kind in ['programs','shares']:
                saved=client.post('/api/'+kind,json=payload)
                assert saved.status_code==201,saved.text
                fetched=client.get('/api/'+kind+'/'+saved.json()['id']).json()
                assert fetched['cppStandard']==standard
