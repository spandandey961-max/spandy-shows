"""Packaging checks for the bundled Windows C++ runtime."""
from pathlib import Path

def verify_windows_cpp(root):
    root=Path(root)
    required=['bin/g++.exe','bin/gcc.exe','bin/gdb.exe','bin/libstdc++-6.dll',
              'bin/libgcc_s_seh-1.dll','bin/libwinpthread-1.dll']
    missing=[name for name in required if not (root/name).is_file()]
    printers=[*root.glob('share/gcc-*/python/libstdcxx/v6/printers.py'),
              *root.glob('share/gcc/python/libstdcxx/v6/printers.py')]
    if not printers: missing.append('share/gcc-*/python/libstdcxx/v6/printers.py')
    if missing: raise RuntimeError('Incomplete C++ runtime: '+', '.join(missing))
    return {'requiredFiles':required,'prettyPrinters':[str(p.relative_to(root)) for p in printers]}
