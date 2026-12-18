"""Optional GCC precompiled standard header, built inside a staged toolchain."""
import json
import os
from pathlib import Path
import subprocess

FLAGS=['-std=c++20','-g','-O0','-fno-omit-frame-pointer','-Wall','-Wextra']

def build(toolchain):
    toolchain=Path(toolchain).resolve()
    compiler=toolchain/'bin'/('g++.exe' if os.name=='nt' else 'g++')
    headers=[*toolchain.glob('include/c++/*/*/bits/stdc++.h'),
             *toolchain.glob('include/c++/*/bits/stdc++.h')]
    if len(headers)!=1: raise RuntimeError('Expected one bundled bits/stdc++.h; found '+str(len(headers)))
    header=headers[0]
    target=Path(str(header)+'.gch')
    staging=target.with_suffix('.gch.tmp')
    try:
        subprocess.run([str(compiler),*FLAGS,'-x','c++-header',str(header),'-o',str(staging)],
                       check=True,capture_output=True,text=True,timeout=120,
                       creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0)
        staging.replace(target)
    finally:
        staging.unlink(missing_ok=True)
    record={'header':str(header.relative_to(toolchain)),'flags':FLAGS,'bytes':target.stat().st_size,
            'compiler':subprocess.check_output([str(compiler),'--version'],text=True).splitlines()[0]}
    (toolchain/'spandy-pch.json').write_text(json.dumps(record,indent=2))
    return record
