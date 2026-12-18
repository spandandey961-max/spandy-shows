import asyncio,base64,os,stat,subprocess
from pathlib import Path
import pytest
from backend.file_snapshots import FileSnapshots
from backend.runner import workspace_size,prepare_files,execute_job,binary
from backend.schema import JobRequest

ROOT=Path(__file__).resolve().parents[1]

def test_nested_disk_accounting_and_distinct_snapshot_paths(tmp_path):
    folder=prepare_files(tmp_path,{},'trusted-local')
    (folder/'out.txt').write_bytes(b'root')
    (folder/'files/out.txt').write_bytes(b'file')
    (folder/'files/deeper').mkdir();(folder/'files/deeper/big').write_bytes(b'x'*9000)
    assert workspace_size(tmp_path)==9008
    reader=FileSnapshots(folder);snapshots=reader.capture()
    assert {f['name']:base64.b64decode(f['data']) for f in snapshots}=={'out.txt':b'root','files/out.txt':b'file'}
    (folder/'out.txt').unlink()
    assert [f['name'] for f in reader.capture()]==['files/out.txt']
    assert len(reader.cache)==1

def test_docker_prepares_both_writable_locations(monkeypatch,tmp_path):
    calls=[];original=Path.chmod
    def chmod(path,mode,*args,**kwargs):
        calls.append((path.relative_to(tmp_path).as_posix(),mode))
        return original(path,mode,*args,**kwargs)
    monkeypatch.setattr(Path,'chmod',chmod)
    folder=prepare_files(tmp_path,{'in.txt':base64.b64encode(b'input').decode()},'docker')
    assert ('files',0o777) in calls and ('files/files',0o777) in calls
    assert ('files/in.txt',0o666) in calls and ('files/files/in.txt',0o666) in calls
    assert (folder/'in.txt').read_bytes()==(folder/'files/in.txt').read_bytes()==b'input'

@pytest.mark.parametrize('language',['c','cpp','python','java'])
@pytest.mark.parametrize('name',['out.txt','files/out.txt'])
def test_runtime_file_phases_and_final_flush(monkeypatch,language,name):
    sources={
      'c':f'#include <stdio.h>\nint main(){{\nFILE *f=fopen("{name}","w");\nfputs("one\\n",f);\nfflush(f);\nfputs("two\\n",f);\nreturn 0;\n}}',
      'cpp':f'#include <fstream>\nint main(){{\nstd::ofstream f("{name}");\nf<<"one\\n";\nf.flush();\nf<<"two\\n";\nreturn 0;\n}}',
      'python':f'with open("{name}","w") as f:\n f.write("one\\n")\n f.flush()\n f.write("two\\n")\nx=1\n',
      'java':f'import java.io.*;\nclass Main {{public static void main(String[] args)throws Exception{{\ntry(FileWriter f=new FileWriter("{name}")){{\nf.write("one\\n");\nf.flush();\nf.write("two\\n");\n}}\nint x=1;\n}}}}'
    }
    monkeypatch.setenv('SPANDY_EXECUTION_MODE','trusted-local');monkeypatch.setenv('SPANDY_TRUST_LOCAL_CODE','1')
    trace=asyncio.run(execute_job({'id':'rc2-files','program':JobRequest(language=language,source=sources[language]),'cancel':asyncio.Event()}))
    assert trace['status']=='completed',trace['diagnostics']
    def contents(step):
        return next((base64.b64decode(f['data']).replace(b'\r\n',b'\n') for f in step['files'] if f['name']==name),None)
    assert b'one\n' in [contents(step) for step in trace['steps'][:-1]]
    assert contents(trace['steps'][-1])==b'one\ntwo\n'

def test_closed_stdio_slots_are_reused_for_distinct_handles(tmp_path):
    source=r'''
#include <stdio.h>
#include <stdint.h>
#include <stdarg.h>
#include <string.h>
#include <errno.h>
#include <assert.h>
static uintptr_t next_handle=100;
static FILE *fake_open(const char *n,const char *m){return (FILE*)next_handle++;}
static int fake_close(FILE *f){return 0;}
static long fake_tell(FILE *f){return 0;}
#define fopen fake_open
#define fclose fake_close
#define ftell fake_tell
#include "c_file_capture.h"
int main(){
 for(int i=0;i<64;i++){
  FILE *f=spandy_fopen(i,"out.txt","w");
  assert(spandy_stream(f)&&spandy_stream(f)->open);
  assert(spandy_stream_count<=16);
  assert(spandy_fclose(i,f)==0);
  assert(!spandy_stream(f)->open);
 }
 return 0;
}
'''
    (tmp_path/'test.c').write_text(source)
    executable=tmp_path/('check.exe' if os.name=='nt' else 'check')
    built=subprocess.run([binary('gcc'),'-I',str(ROOT/'backend'),str(tmp_path/'test.c'),'-o',str(executable)],capture_output=True,text=True)
    assert built.returncode==0,built.stderr
    assert subprocess.run([str(executable)]).returncode==0

def test_python_process_exit_flush_is_reflected_in_terminal_snapshot(monkeypatch):
    monkeypatch.setenv('SPANDY_EXECUTION_MODE','trusted-local');monkeypatch.setenv('SPANDY_TRUST_LOCAL_CODE','1')
    source='f=open("out.txt","w")\nf.write("exit-flushed")\ndef retain_namespace():\n return f\n'
    trace=asyncio.run(execute_job({'id':'exit-flush','program':JobRequest(language='python',source=source),'cancel':asyncio.Event()}))
    assert trace['status']=='completed',trace['diagnostics']
    assert base64.b64decode(trace['steps'][-1]['files'][0]['data'])==b'exit-flushed'
