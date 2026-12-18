from pathlib import Path
import zipfile,hashlib,json,xml.etree.ElementTree as ET
root=Path.cwd();outputs=root.parents[2]/'outputs';package=outputs/'Spandy-Shows-1.4.0.0-Studio-Store.msix';bundle=outputs/'Spandy-Shows-1.4.0-Studio-Desktop'/'Spandy Shows'
with zipfile.ZipFile(package) as archive:
    assert archive.testzip() is None
    manifest=ET.fromstring(archive.read('AppxManifest.xml'));ns={'m':'http://schemas.microsoft.com/appx/manifest/foundation/windows10'}
    identity=manifest.find('m:Identity',ns).attrib
    assert identity['Name']=='SpandanDey.SpandyShows' and identity['Version']=='1.4.0.0'
    assert identity['Publisher']=='CN=F67A82FB-BD4D-49FF-AAAE-165B7B1A4C4E'
    assert archive.read('app/dist/index.html')==(root/'dist/index.html').read_bytes()
    assert archive.read('app/backend/runner.py')==(root/'backend/runner.py').read_bytes()
    for file in ['Monaco-LICENSE.txt','React-LICENSE.txt','Lucide-LICENSE.txt','GNU-GPL-3.0.txt','GCC-Runtime-Library-Exception-3.1.txt']:
        assert len(archive.read('app/dist/licenses/'+file))>500
    assert any(name.endswith('libstdcxx/v6/printers.py') for name in archive.namelist())
    assert archive.read('resources/app/store.json')==b'{"distribution": "microsoft-store"}'
    result={'identity':identity,'files':len(archive.namelist()),'bytes':package.stat().st_size,'sha256':hashlib.file_digest(package.open('rb'),'sha256').hexdigest(),'crc':'passed','frontendMatchesSource':True,'backendMatchesSource':True}
(outputs/'Studio-Package-Verification.json').write_text(json.dumps(result,indent=2));package.with_suffix('.sha256').write_text(result['sha256']+'  '+package.name+'\n');print(json.dumps(result,indent=2))
