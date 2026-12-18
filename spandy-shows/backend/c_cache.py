"""Local desktop cache for compiled C programs, independent of execution state."""
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from zipfile import BadZipFile, ZipFile


MAX_ENTRIES = 128
MAX_ARTIFACT_BYTES = 64 * 1024 * 1024
MAX_CACHE_BYTES = 256 * 1024 * 1024


def _metadata_path(compiler, prefix):
    cache = os.getenv('SPANDY_C_CACHE')
    if not cache: return None
    return Path(cache)/(prefix+'-'+hashlib.sha256(str(compiler).encode()).hexdigest()+'.json')

def _atomic_metadata(path, data):
    if path is None: return
    temporary = None
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.NamedTemporaryFile(mode='w', encoding='utf-8', dir=path.parent, delete=False) as f:
            temporary = Path(f.name)
            json.dump(data, f)
        os.replace(temporary, path)
    except OSError: pass
    finally:
        if temporary: temporary.unlink(missing_ok=True)

def _stamp(path):
    st = path.stat()
    return [str(path), st.st_size, st.st_mtime_ns]

def compiler_version(gcc):
    compiler=Path(shutil.which(gcc) or gcc).resolve()
    path=_metadata_path(compiler, 'version')
    signature=_stamp(compiler)
    try:
        data=json.loads(path.read_text(encoding='utf-8'))
        if data['signature']==signature and isinstance(data['version'],str):return data['version']
    except (OSError,ValueError,KeyError,TypeError,AttributeError):pass
    result=subprocess.run([str(compiler),'--version'],capture_output=True,text=True,timeout=3,
                          creationflags=subprocess.CREATE_NO_WINDOW if os.name=='nt' else 0)
    version=result.stdout.splitlines()[0][:256] if result.stdout else ''
    if version:_atomic_metadata(path,{'signature':signature,'version':version})
    return version

def toolchain_key(gcc, helper):
    compiler = Path(shutil.which(gcc) or gcc).resolve()
    # The desktop installs the compiler and linker together. Include other
    # executable components in case its toolchain is refreshed in place.
    root = compiler.parent.parent
    metadata = _metadata_path(compiler, 'toolchain')
    try:
        record=json.loads(metadata.read_text(encoding='utf-8'))
        paths=[Path(row[0]) for row in record['files']]
        directories=[Path(row[0]) for row in record['directories']]
        if record.get('schema')==1 and paths and compiler in paths and all(_stamp(p)==row for p,row in zip(paths,record['files'])) and all(_stamp(p)==row for p,row in zip(directories,record['directories'])):
            digest=hashlib.sha256(record['fingerprint'].encode())
            digest.update(hashlib.sha256(helper.read_bytes()).digest())
            return digest.hexdigest()
    except (OSError,ValueError,KeyError,TypeError,AttributeError,IndexError):pass
    tools = [compiler, *compiler.parent.glob('ld*.exe'), *compiler.parent.glob('as.exe'),
             *root.glob('libexec/gcc/*/*/cc1.exe'), *root.glob('libexec/gcc/*/*/cc1plus.exe'), *root.glob('libexec/gcc/*/*/collect2.exe'), *root.glob('lib/gcc/*/*/cc1.exe'), *root.glob('lib/gcc/*/*/cc1plus.exe'), *root.glob('lib/gcc/*/*/collect2.exe'),
             *root.glob('*/lib/*.a'), *root.glob('*/lib/*.o'),
             *root.glob('lib/gcc/*/*/*.a'), *root.glob('lib/gcc/*/*/*.o')]
    paths=sorted(set(tools))
    rows=[_stamp(p) for p in paths]
    directories={root}
    for p in paths:
        parent=p.parent
        while parent.is_relative_to(root):
            directories.add(parent)
            if parent==root:break
            parent=parent.parent
    # Include known discovery roots even when a component folder is initially empty.
    for relative in ('lib','lib/gcc','libexec','libexec/gcc'):
        p=root/relative
        if p.is_dir():directories.add(p)
    fingerprint=hashlib.sha256(json.dumps(rows).encode()).hexdigest()
    _atomic_metadata(metadata,{'schema':1,'files':rows,'directories':[_stamp(p) for p in sorted(directories)],'fingerprint':fingerprint})
    digest=hashlib.sha256(fingerprint.encode())
    digest.update(hashlib.sha256(helper.read_bytes()).digest())
    return digest.hexdigest()


def key(toolchain, flags, workspace, names, expanded, adapter):
    digest = hashlib.sha256(json.dumps([toolchain, flags, names]).encode())
    for file in (adapter / 'c_worker.py', adapter / 'c_input.py',
                 *(workspace / name for name in names),
                 *sorted((workspace / 'files').iterdir())):
        if file.is_file():
            digest.update(file.name.encode())
            with file.open('rb') as stream:
                digest.update(hashlib.file_digest(stream, 'sha256').digest())
    with expanded.open('rb') as stream:
        # Inline assembly can depend on assembler directives and files which
        # the C preprocessor cannot report.
        expansion=hashlib.sha256();tail=b''
        while data:=stream.read(1024*1024):
            if re.search(rb'\.(?:incbin|include)\b',tail+data):return None
            expansion.update(data);tail=data[-32:]
        digest.update(expansion.digest())
    return digest.hexdigest()


def restore(entry, target):
    try:
        with ZipFile(entry) as archive:
            if (archive.getinfo('program.exe').file_size > MAX_ARTIFACT_BYTES
                    or archive.getinfo('manifest.json').file_size > 65536):
                return None
            record = json.loads(archive.read('manifest.json'))
            data = archive.read('program.exe')
        if (not isinstance(record['warnings'], str) or not isinstance(record['version'], str)
                or hashlib.sha256(data).hexdigest() != record['sha256']):
            return None
        target.write_bytes(data)
        if os.name != 'nt':
            target.chmod(0o755)
        os.utime(entry, None)
        return record
    except (BadZipFile, OSError, ValueError, TypeError, KeyError):
        return None


def save(entry, target, warnings, version):
    if target.stat().st_size > MAX_ARTIFACT_BYTES:
        return
    cache = entry.parent
    cache.mkdir(parents=True, exist_ok=True)
    entries = sorted((path for path in cache.glob('*.zip') if len(path.stem) == 64),
                     key=lambda path: path.stat().st_mtime)
    total=sum(path.stat().st_size for path in entries)
    budget=MAX_CACHE_BYTES-target.stat().st_size-65536
    for index,old in enumerate(entries):
        if len(entries)-index<MAX_ENTRIES and total<=budget:break
        total-=old.stat().st_size
        try:
            old.unlink(missing_ok=True)
        except OSError:
            pass
    with tempfile.TemporaryDirectory(prefix='.staging-', dir=cache) as name:
        staging = Path(name) / 'artifact.zip'
        data = target.read_bytes()
        with ZipFile(staging, 'w') as archive:
            archive.writestr('program.exe', data)
            archive.writestr('manifest.json', json.dumps({
                'sha256': hashlib.sha256(data).hexdigest(), 'warnings': warnings, 'version': version,
            }))
        os.replace(staging, entry)
