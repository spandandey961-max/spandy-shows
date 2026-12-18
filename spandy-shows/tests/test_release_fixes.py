import asyncio,base64,hashlib,io,json,os,queue,shutil
from pathlib import Path
import pytest
from backend import c_worker
from backend.runner import execute_job
from backend.schema import JobRequest
from backend import c_cache

ROOT=Path(__file__).resolve().parents[1]

def test_large_expansion_still_has_cache_key(tmp_path):
    (tmp_path/'files').mkdir();(tmp_path/'main.cpp').write_text('source')
    expanded=tmp_path/'expanded.i';expanded.write_bytes(b'a'*(17*1024*1024))
    assert c_cache.key('compiler',[],tmp_path,['main.cpp'],expanded,ROOT/'backend')
    expanded.write_bytes(b'a'*100+b'.incbin "external"')
    assert c_cache.key('compiler',[],tmp_path,['main.cpp'],expanded,ROOT/'backend') is None

def test_policy_launch_failure_is_terminal(monkeypatch,tmp_path):
    def fail(*args):
        error=OSError('An Application Control policy has blocked this file');error.winerror=4551;raise error
    monkeypatch.setattr(c_worker,'_execute',fail)
    trace=c_worker.execute({'language':'cpp','source':'int main(){}'},tmp_path)
    assert trace['terminationReason']=='security_policy_blocked'
    assert 'Windows Security' in trace['diagnostics'][0]['message']

def test_gdb_exec_run_policy_error_does_not_wait():
    mi=c_worker.MI.__new__(c_worker.MI)
    mi.proc=type('Process',(),{'stdin':io.StringIO()})();mi.token=0;mi.pending=[];mi.observations=[];mi.queue=queue.Queue()
    mi.queue.put({'type':'result','token':1,'message':'error','payload':{'msg':'Error creating process: 4551 Application Control policy'}})
    with pytest.raises(c_worker._policy.PolicyBlocked):mi.command('-exec-run')

def test_terminal_trace_reset_exposes_original_error():
    from fastapi.testclient import TestClient
    from backend.app import app,jobs
    jobs['terminal-reset']={'status':'failed','cancel':asyncio.Event(),'trace':{'steps':[],'diagnostics':[{'message':'original worker crash'}]}}
    try:
        with TestClient(app) as client:
            response=client.get('/api/jobs/terminal-reset/trace?offset=20')
            assert response.status_code==200
            assert response.json()['reset'] is True
            assert response.json()['diagnostics'][0]['message']=='original worker crash'
    finally:jobs.pop('terminal-reset',None)

@pytest.mark.parametrize('language,source',[
 ('c','#include <stdio.h>\nint main(){\nFILE *fp=fopen("student.txt","w");\nfprintf(fp,"101 Aarav 92.50\\n");\nfflush(fp);\nfclose(fp);\nprintf("saved");\n}'),
 ('cpp','#include <fstream>\n#include <iostream>\nint main(){\nstd::ofstream file("student.txt");\nfile<<"101 Aarav 92.50\\n";\nfile.close();\nstd::cout<<"saved";\n}'),
 ('python','with open("student.txt","w") as file:\n    file.write("101 Aarav 92.50\\n")\nprint("saved",end="")'),
 ('java','import java.nio.file.*;\nclass Main { public static void main(String[] args) throws Exception {\nFiles.writeString(Path.of("student.txt"),"101 Aarav 92.50\\n");\nSystem.out.print("saved");\n}}')
])
@pytest.mark.parametrize('mode',['run','visualize'])
def test_textbook_files_collected_and_saved(monkeypatch,tmp_path,language,source,mode):
    monkeypatch.setenv('SPANDY_EXECUTION_MODE','trusted-local');monkeypatch.setenv('SPANDY_TRUST_LOCAL_CODE','1')
    monkeypatch.setenv('SPANDY_USER_FILES_DIR',str(tmp_path/'Documents/Spandy Shows/Files'))
    job={'id':'file-check','program':JobRequest(language=language,source=source,execution=mode,title='File test'),'cancel':asyncio.Event()}
    trace=asyncio.run(execute_job(job))
    assert trace['status']=='completed',trace['diagnostics']
    assert trace['steps'][-1]['stdout']=='saved'
    expected=b'101 Aarav 92.50\n'
    assert base64.b64decode(job['files']['student.txt']).replace(b'\r\n',b'\n')==expected
    assert Path(job['savedFiles']['student.txt']).read_bytes().replace(b'\r\n',b'\n')==expected
    if language=='c' and mode=='visualize':
        assert any(file['data'] for step in trace['steps'] for file in step['files'])
        assert any(obj['type']=='FILE stream' for step in trace['steps'] for obj in step['objects'].values())
