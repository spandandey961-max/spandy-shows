"""Verify the exact Store upload candidate against the tested desktop stage."""
from pathlib import Path
import argparse,zipfile,json,hashlib,xml.etree.ElementTree as ET
from urllib.parse import unquote
p=argparse.ArgumentParser();p.add_argument('--package',type=Path,required=True);p.add_argument('--bundle',type=Path,required=True);p.add_argument('--version',default='1.4.1.0');a=p.parse_args()
with zipfile.ZipFile(a.package) as z:
 assert z.testzip() is None,'Archive CRC failed'
 names={unquote(name):name for name in z.namelist()}
 assert len(names)==len(z.namelist()),'Decoded package path collision'
 def read(name):return z.read(names[name])
 ns={'m':'http://schemas.microsoft.com/appx/manifest/foundation/windows10'};manifest=ET.fromstring(read('AppxManifest.xml'));identity=manifest.find('m:Identity',ns).attrib
 assert identity=={'Name':'SpandanDey.SpandyShows','Publisher':'CN=F67A82FB-BD4D-49FF-AAAE-165B7B1A4C4E','Version':a.version,'ProcessorArchitecture':'x64'},identity
 assert manifest.find('m:Properties/m:PublisherDisplayName',ns).text=='Spandan Dey'
 count=0
 for prefix in ('app/dist','app/backend','app/desktop','resources/app'):
  for f in (a.bundle/prefix).rglob('*'):
   if not f.is_file() or '__pycache__' in f.parts or f.suffix=='.pyc' or f.name=='store.json':continue
   relative=f.relative_to(a.bundle).as_posix();assert read(relative)==f.read_bytes(),relative;count+=1
 assert read('resources/app/store.json')==b'{"distribution": "microsoft-store"}'
 assert json.loads(read('resources/app/package.json'))['version']=='.'.join(a.version.split('.')[:3])
 assert 'Runtime badges show' not in read('READ ME FIRST.txt').decode('utf-8')
 assert any(n.endswith('libstdcxx/v6/printers.py') for n in z.namelist())
 for n in ('libstdc++-6.dll','libgcc_s_seh-1.dll','libwinpthread-1.dll'):
  assert read('runtime/c/bin/'+n)[:2]==b'MZ',n
 for n in ('Monaco-LICENSE.txt','React-LICENSE.txt','Lucide-LICENSE.txt','GNU-GPL-3.0.txt','GCC-Runtime-Library-Exception-3.1.txt'):
  assert len(read('app/dist/licenses/'+n))>500,n
 assert not any('__pycache__' in n or n.endswith('.pyc') for n in z.namelist())
 result={'identity':identity,'packageFiles':len(z.namelist()),'bytes':a.package.stat().st_size,'crc':'passed','criticalStageFilesCompared':count,'compilerDlls':'present','stlPrinters':'present','signature':'unsigned Store upload candidate','WACK':'not run','StoreSignedCleanDeviceFlight':'not run'}
with a.package.open('rb') as f:result['sha256']=hashlib.file_digest(f,'sha256').hexdigest()
a.package.with_suffix('.sha256').write_text(result['sha256']+'  '+a.package.name+'\n',encoding='ascii');(a.package.parent/'package-verification.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
