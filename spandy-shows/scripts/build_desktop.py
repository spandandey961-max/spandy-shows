"""Build the offline Windows desktop folder from the tested bundled runtimes."""
import tempfile
import argparse,hashlib,json,os,shutil,subprocess,sys
from pathlib import Path
from tempfile import TemporaryDirectory
from brand_windows import brand
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from backend.cpp_toolchain import verify_windows_cpp

PROJECT=Path(__file__).resolve().parents[1]
EXCLUDE={'.venv','node_modules','.runtime','__pycache__','.pytest_cache','.git','test-results','.netlify','toolchains','desktop-tools','release','build'}
def link_or_copy(source,dest):
    try:os.link(source,dest)
    except OSError:shutil.copy2(source,dest)
    return dest

def compile_c_helper(dest):
    c_helpers=dest/'app/backend/c/classes'
    c_helpers.mkdir(parents=True,exist_ok=True)
    c_source=dest/'app/backend'
    with TemporaryDirectory(prefix='capture-',dir=c_helpers) as build_dir:
        shutil.copy2(c_source/'c_input.h',Path(build_dir)/'spandy_input.h')
        subprocess.run(
            [str(dest/'runtime/c/bin/gcc.exe'),'-std=gnu17','-g','-O0','-fno-omit-frame-pointer',
             '-Wall','-Wextra','-I',build_dir,'-c',str(c_source/'c_capture.c'),'-o',str(c_helpers/'capture.o')],
            check=True,creationflags=subprocess.CREATE_NO_WINDOW,
        )
    (c_helpers/'helpers.json').write_text(json.dumps({'sources':{
        name:hashlib.sha256((c_source/name).read_bytes()).hexdigest()
        for name in ('c_capture.c','c_input.h','c_file_capture.h')}}),encoding='utf-8')

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--runtimes',type=Path,required=True)
    parser.add_argument('--electron',type=Path,required=True)
    parser.add_argument('--destination',type=Path,required=True)
    parser.add_argument('--precompile-cpp',action='store_true',default=True,help='Build the C++20 bits/stdc++.h PCH in the staged runtime (default).')
    parser.add_argument('--no-cpp-pch',action='store_false',dest='precompile_cpp',help='Omit the precompiled header to reduce package size.')
    args=parser.parse_args();dest=args.destination.resolve()
    if not (PROJECT/'dist/index.html').is_file():raise SystemExit('Frontend is missing. Run pnpm run build before packaging.')
    verify_windows_cpp(args.runtimes/'c')
    if dest.exists():raise SystemExit('Use a new desktop build destination.')
    shutil.copytree(args.electron,dest)
    (dest/'electron.exe').rename(dest/'Spandy Shows.exe')
    shutil.copytree(args.runtimes,dest/'runtime',copy_function=link_or_copy,ignore=shutil.ignore_patterns('__pycache__','*.pyc'))
    print('Desktop shell and bundled compilers assembled.',flush=True)
    for name in ('backend','dist','desktop'):
        shutil.copytree(PROJECT/name,dest/'app'/name,ignore=shutil.ignore_patterns('__pycache__','*.pyc','classes'))
    (dest/'app/docs').mkdir(exist_ok=True)
    shutil.copy2(PROJECT/'docs/COMPATIBILITY.md',dest/'app/docs/COMPATIBILITY.md')
    shutil.copy2(PROJECT/'LICENSE',dest/'APP-LICENSE.txt')
    for name in ('requirements.lock.txt','toolchains.lock.json','THIRD-PARTY-NOTICES.txt'):
        shutil.copy2(PROJECT/name,dest/'app'/name)
    shell=dest/'resources/app';shutil.copytree(PROJECT/'desktop',shell)
    shutil.copy2(PROJECT/'public/spandy-shows-icon.png',shell/'icon.png')
    icon=dest/'Spandy Shows.ico'
    shutil.copy2(PROJECT/'public/spandy-shows.ico',icon)
    brand(dest/'Spandy Shows.exe',icon)
    helpers=dest/'app/backend/java/classes';helpers.mkdir(exist_ok=True)
    source=dest/'app/backend/java'
    javac=dest/'runtime/java/bin/javac.exe'
    subprocess.run([str(javac),'-J-Xmx128m','--add-modules','jdk.jdi','-d',str(helpers),str(source/'SpandyRun.java'),str(source/'SpandyTracer.java')],check=True,creationflags=subprocess.CREATE_NO_WINDOW)
    (helpers/'helpers.json').write_text(json.dumps({'sources':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in [source/'SpandyRun.java',source/'SpandyTracer.java']}}),encoding='utf-8')
    compile_c_helper(dest)
    subprocess.run([str(dest/'runtime/python/python.exe'),'-I','-B','-c','import encodings, json, sqlite3'],cwd=tempfile.gettempdir(),check=True,creationflags=subprocess.CREATE_NO_WINDOW)
    if args.precompile_cpp:
        from backend.cpp_pch import build
        print('C++ precompiled header:',build(dest/'runtime/c'),flush=True)
    shutil.copy2(PROJECT/'desktop/README-DESKTOP.txt',dest/'READ ME FIRST.txt')
    tools=PROJECT/'desktop/tools.lock.json'
    shutil.copy2(tools,dest/'DESKTOP-TOOLS.lock.json')
    notices=PROJECT/'THIRD-PARTY-NOTICES.txt'
    shutil.copy2(notices,dest/'THIRD-PARTY-NOTICES.txt')
    with (dest/'THIRD-PARTY-NOTICES.txt').open('a',encoding='utf-8') as output:
        output.write('\nElectron: https://www.electronjs.org/ — LICENSE and LICENSES.chromium.html in this folder. The EXE icon and Windows version resources are branded for Spandy Shows; runtime code is unchanged. Official release archive SHA-256 is recorded in DESKTOP-TOOLS.lock.json.\n')
    from trim_runtime import trim
    print('Runtime size:',trim(dest),flush=True)
    print('Logo, metadata and precompiled Java helpers ready:',dest,flush=True)
if __name__=='__main__':main()
