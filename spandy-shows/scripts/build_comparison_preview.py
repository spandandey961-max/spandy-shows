"""Stage the additive comparison preview using an existing complete Windows runtime bundle."""
import tempfile
import argparse,os,shutil,json,sys,hashlib,subprocess
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
from brand_windows import brand
from build_desktop import compile_c_helper
ROOT=Path(__file__).resolve().parents[1]
def stage(base,destination):
 base=base.resolve();destination=destination.resolve()
 if destination.exists():raise ValueError('Choose a new preview folder.')
 if not (base/'runtime/python/python.exe').is_file():raise ValueError('The base must be the complete desktop bundle.')
 if not (ROOT/'dist/index.html').is_file():raise ValueError('Build the frontend first.')
 def copied(source,target):
  if 'runtime' in Path(source).relative_to(base).parts:
   try:os.link(source,target);return target
   except OSError:pass
  return shutil.copy2(source,target)
 shutil.copytree(base,destination,copy_function=copied,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
 subprocess.run([str(destination/'runtime/python/python.exe'),'-I','-B','-c','import encodings, json, sqlite3; print("Python runtime ready")'],cwd=tempfile.gettempdir(),check=True,creationflags=subprocess.CREATE_NO_WINDOW)
 for directory in ('backend','dist','desktop'):
  target=destination/'app'/directory
  # Keep the matching compiled helper classes from the complete base bundle.
  if directory!='backend':shutil.rmtree(target)
  shutil.copytree(ROOT/directory,target,dirs_exist_ok=True,ignore=shutil.ignore_patterns('__pycache__','*.pyc','classes'))
 shell=destination/'resources/app'
 shutil.copytree(ROOT/'desktop',shell,dirs_exist_ok=True)
 # Source archives may contain historical class/object artifacts. Only the
 # matching helper binaries in the verified runtime bundle may be retained.
 for language,names in [('c',('c_capture.c','c_input.h','c_file_capture.h')),('java',('SpandyRun.java','SpandyTracer.java'))]:
  directory=destination/'app/backend'/language/'classes'
  manifest=json.loads((directory/'helpers.json').read_text(encoding='utf8'))
  sources=[destination/'app/backend'/name if language=='c' else destination/'app/backend/java'/name for name in names]
  expected={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sources}
  if any(manifest.get('sources',{}).get(name)!=digest for name,digest in expected.items()):
   print('Rebuilding matching '+language+' support files once for this package.',flush=True)
   if language=='c':compile_c_helper(destination)
   else:
    if not directory.resolve().is_relative_to(destination):raise ValueError('Helper destination escaped the preview.')
    shutil.rmtree(directory);directory.mkdir()
    subprocess.run([str(destination/'runtime/java/bin/javac.exe'),'-J-Xmx128m','--add-modules','jdk.jdi','-d',str(directory),*map(str,sources)],check=True,creationflags=subprocess.CREATE_NO_WINDOW)
    (directory/'helpers.json').write_text(json.dumps({'sources':expected}),encoding='utf8')
  verified=json.loads((directory/'helpers.json').read_text(encoding='utf8'))
  if any(verified.get('sources',{}).get(name)!=digest for name,digest in expected.items()):raise ValueError('Helper fingerprint validation failed after rebuilding '+language)
 for target in (shell,destination/'app/desktop'):
  main=target/'main.cjs';s=main.read_text(encoding='utf8')
  s=s.replace("'Spandy Shows'));","'Spandy Shows Live Comparison Preview'));")
  s=s.replace("if(STORE||process.argv.includes('--no-integration'))","if(true/* Separate preview, no shortcut replacement */||STORE||process.argv.includes('--no-integration'))")
  main.write_text(s,encoding='utf8')
 from trim_runtime import trim
 print('Runtime size:',trim(destination),flush=True)
 brand(destination/'Spandy Shows.exe',destination/'Spandy Shows.ico')
 version=json.loads((ROOT/'package.json').read_text(encoding='utf8'))['version']
 (destination/'READ ME FIRST.txt').write_text(
  'Spandy Shows — Editor autocomplete and Live Comparison preview '+version+'\n\n'
  'Tab accepts suggestions. Enter keeps a new line. Ctrl+Space opens suggestions.\n'
  'Basic member hints require the appropriate receiver type and imports/headers.\n\n'
  'Open Spandy Shows.exe. All four runtimes are included.\n'
  'Visualize a program and step onto an if/while/for condition to see Compare.\n'
  'True is green, False is red. Curved dotted arrows connect recorded operands.\n'
  'Drag the card header in Canvas; Reset layout restores its position.\n'
  'Classic and both themes are supported. No extra execution steps are created.\n\n'
  'This preview keeps its own drafts/library in %LOCALAPPDATA%/Spandy Shows Live Comparison Preview.\n'
  'The existing installed app and Store release are unchanged.\n'
  'Calls, custom operators, unavailable values, Java boxed/String identity, uncertain arithmetic and ambiguous for-header stops have no card.\n'
  'The card describes the current captured pre-line state. It does not execute the expression again.\n',
  encoding='utf8')
 installer=(ROOT/'desktop/installer.nsi').read_text(encoding='utf8')
 installer=installer.replace('SpandyShows','SpandyShowsComparisonPreview')
 installer=installer.replace('Programs\\Spandy Shows','Programs\\Spandy Shows Live Comparison Preview')
 installer=installer.replace('Spandy Shows.lnk','Spandy Shows Live Comparison Preview.lnk')
 installer=installer.replace('Name "Spandy Shows"','Name "Spandy Shows Live Comparison Preview"')
 installer=installer.replace('"DisplayName" "Spandy Shows"','"DisplayName" "Spandy Shows Live Comparison Preview"')
 (destination.parent/'comparison-installer.nsi').write_text(installer,encoding='utf8')
 print(destination,flush=True)
if __name__=='__main__':
 parser=argparse.ArgumentParser(description=__doc__)
 parser.add_argument('--base',type=Path,required=True);parser.add_argument('--destination',type=Path,required=True)
 a=parser.parse_args();stage(a.base,a.destination)
