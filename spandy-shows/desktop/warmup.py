"""Best-effort preparation of bundled tools, never submitted programs."""
import os, subprocess, tempfile, time
from pathlib import Path

def prepare(root, data, stopping):
    jobs=data/'Jobs'
    flags=(subprocess.CREATE_NO_WINDOW|subprocess.BELOW_NORMAL_PRIORITY_CLASS) if os.name=='nt' else 0
    def busy():
        return stopping() or any(jobs.glob('job-*'))
    def run(command, source=None):
        if busy():return False
        with tempfile.TemporaryFile() as input_:
            input_.write((source or '').encode());input_.seek(0)
            process=subprocess.Popen(command,stdin=input_,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,
                cwd=folder,creationflags=flags)
            deadline=time.monotonic()+20
            try:
                while process.poll() is None:
                    if busy() or time.monotonic()>deadline:
                        # Kill compiler children too on Windows.
                        if os.name=='nt':
                            subprocess.run(['taskkill.exe','/PID',str(process.pid),'/T','/F'],
                                stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=flags,timeout=3)
                        else:process.kill()
                        return False
                    time.sleep(.05)
                return process.returncode==0
            finally:
                if process.poll() is None:process.kill()
                process.wait()
    try:
        time.sleep(.5)
        with tempfile.TemporaryDirectory(prefix='spandy-prepare-') as folder:
            for executable,language,source in [
                ('gcc','c','#include <stdio.h>\nint main(void){return 0;}'),
                ('g++','c++','#include <iostream>\n#include <vector>\nint main(){return 0;}')]:
                if not run([str(root/f'runtime/c/bin/{executable}.exe'),'-x',language,'-g','-O0','-','-o','prepare.exe'],source):return
            run([str(root/'runtime/c/bin/gdb.exe'),'--nx','--batch','-ex','set auto-load off',
                 '-ex','python import json, pathlib','-ex','file prepare.exe'])
    except (OSError,subprocess.SubprocessError):
        pass # Preparation never controls availability of execution.
