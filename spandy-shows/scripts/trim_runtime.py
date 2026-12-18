"""Remove unused development tools from an already staged desktop bundle."""
from pathlib import Path
import shutil
def trim(bundle):
 bundle=Path(bundle).resolve()
 if not (bundle/'resources/app/main.cjs').is_file():raise ValueError('Expected a staged desktop bundle')
 before=sum(p.stat().st_size for p in bundle.rglob('*') if p.is_file())
 for relative in ['runtime/java/jmods','runtime/java/lib/src.zip']:
  p=bundle/relative
  if p.is_dir():shutil.rmtree(p)
  else:p.unlink(missing_ok=True)
 c=bundle/'runtime/c'
 for p in c.rglob('*'):
  if p.is_file() and p.name.lower() in ['f951.exe','cc1obj.exe','cc1objplus.exe','cmake.exe','cpack.exe','ctest.exe','doxygen.exe','cppcheck.exe']:p.unlink()
 for p in (c/'share').glob('cmake-*'):
  if p.is_dir():shutil.rmtree(p)
 after=sum(p.stat().st_size for p in bundle.rglob('*') if p.is_file())
 return {'removedBytes':before-after,'remainingBytes':after}
if __name__=='__main__':
 import sys,json
 print(json.dumps(trim(sys.argv[1])))
