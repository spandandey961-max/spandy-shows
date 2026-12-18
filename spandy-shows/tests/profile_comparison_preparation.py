"""Measure native preparation phases without changing the worker implementation."""
from pathlib import Path
import json,os,sys,time,subprocess,tempfile
ROOT=Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT))
bundle=Path(sys.argv[1]).resolve();qa=ROOT/'.qa'
os.environ.update(SPANDY_GCC=str(bundle/'runtime/c/bin/gcc.exe'),SPANDY_GDB=str(bundle/'runtime/c/bin/gdb.exe'),SPANDY_C_HELPERS=str(bundle/'app/backend/c/classes'),SPANDY_C_CACHE=str(qa/'profile-cache'),PATH=str(bundle/'runtime/c/bin')+os.pathsep+os.environ['PATH'])
from backend import c_worker
cases=json.loads((qa/'comparison-traces.json').read_text(encoding='utf8'))
records=[];current=None
original_run=subprocess.run
def timed_run(command,*args,**kwargs):
 start=time.perf_counter()
 try:return original_run(command,*args,**kwargs)
 finally:
  current['processes'].append({'name':Path(command[0]).name,'phase':'preprocess' if '-E' in command else 'syntax' if '-fsyntax-only' in command else 'version' if '--version' in command else 'compile','ms':round((time.perf_counter()-start)*1000,2)})
subprocess.run=timed_run
original_batch=c_worker.MI.batch
def timed_batch(self,commands):
 start=time.perf_counter()
 try:return original_batch(self,commands)
 finally:
  name='observer-bootstrap' if any('python exec(' in c for c in commands) else commands[0].split(' ',1)[0]
  current['debugger'].append({'phase':name,'count':len(commands),'ms':round((time.perf_counter()-start)*1000,2)})
c_worker.MI.batch=timed_batch
original_stop=c_worker.MI.stopped
def timed_stop(self):
 start=time.perf_counter()
 try:return original_stop(self)
 finally:current['stopMs']+=round((time.perf_counter()-start)*1000,2)
c_worker.MI.stopped=timed_stop
for language in ['c','cpp']:
 case=next(c for c in cases if c['language']==language and c['name']=='binary')
 for repeat in range(2):
  current={'language':language,'repeat':repeat,'processes':[],'debugger':[],'stopMs':0}
  with tempfile.TemporaryDirectory(prefix='profile-',dir=qa) as directory:
   workspace=Path(directory);(workspace/'files').mkdir()
   start=time.perf_counter();trace=c_worker.execute(dict(language=language,source=case['source'],execution='visualize'),workspace)
   current['totalMs']=round((time.perf_counter()-start)*1000,2);current['steps']=len(trace['steps'])
   assert trace['status']=='completed',trace['diagnostics']
  records.append(current)
  print(json.dumps(current),flush=True)
(qa/'native-preparation-profile.json').write_text(json.dumps(records,indent=2),encoding='utf8')
