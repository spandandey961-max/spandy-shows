import os
import stat
import subprocess
from pathlib import Path

from backend.c_cache import save, restore


def test_restored_cache_artifact_is_executable(tmp_path):
    original = tmp_path/'original'
    original.write_bytes(b'#!/bin/sh\nprintf cache-ok')
    entry = tmp_path/'cache'/'entry.zip'
    save(entry, original, '', 'fixture')
    target = tmp_path/'restored'
    assert restore(entry, target) is not None
    assert target.read_bytes() == original.read_bytes()
    if os.name != 'nt':
        assert target.stat().st_mode & stat.S_IXUSR
        assert subprocess.check_output([str(target)]) == b'cache-ok'

def test_large_debug_artifacts_are_cached_with_a_total_budget(tmp_path, monkeypatch):
    from backend import c_cache
    monkeypatch.setattr(c_cache, 'MAX_CACHE_BYTES', 8 * 1024 * 1024)
    original = tmp_path/'debug-program.exe'
    original.write_bytes(os.urandom(3 * 1024 * 1024))
    entries = [tmp_path/'cache'/(str(i)*64+'.zip') for i in range(3)]
    for entry in entries:
        save(entry, original, '', 'fixture')
    target = tmp_path/'restored.exe'
    assert restore(entries[-1], target) is not None
    assert target.read_bytes() == original.read_bytes()
    assert not entries[0].exists()
    assert sum(p.stat().st_size for p in entries[0].parent.glob('*.zip')) <= c_cache.MAX_CACHE_BYTES

def test_persistent_toolchain_metadata_invalidates_components_and_helper(tmp_path, monkeypatch):
    from backend import c_cache
    compiler=tmp_path/'toolchain/bin/gcc.exe';compiler.parent.mkdir(parents=True);compiler.write_bytes(b'gcc')
    linker=compiler.with_name('ld.exe');linker.write_bytes(b'link')
    lib=tmp_path/'toolchain/lib/gcc/x/1/libstdc++.a';lib.parent.mkdir(parents=True);lib.write_bytes(b'lib')
    helper=tmp_path/'helper.o';helper.write_bytes(b'helper')
    monkeypatch.setenv('SPANDY_C_CACHE',str(tmp_path/'cache'))
    first=c_cache.toolchain_key(str(compiler),helper)
    original=Path.glob
    monkeypatch.setattr(Path,'glob',lambda *args: (_ for _ in ()).throw(AssertionError('warm lookup globbed')))
    assert c_cache.toolchain_key(str(compiler),helper)==first
    monkeypatch.setattr(Path,'glob',original)
    lib.write_bytes(b'changed lib');second=c_cache.toolchain_key(str(compiler),helper);assert second!=first
    linker.write_bytes(b'new linker');third=c_cache.toolchain_key(str(compiler),helper);assert third!=second
    helper.write_bytes(b'new helper');assert c_cache.toolchain_key(str(compiler),helper)!=third
    metadata=next((tmp_path/'cache').glob('toolchain-*.json'));metadata.write_text('{broken')
    assert c_cache.toolchain_key(str(compiler),helper)

def test_compiler_version_metadata_is_reused(tmp_path, monkeypatch):
    from backend import c_cache
    compiler=tmp_path/'gcc.exe';compiler.write_bytes(b'gcc')
    monkeypatch.setenv('SPANDY_C_CACHE',str(tmp_path/'cache'))
    calls=[]
    def run(*a,**k):
        calls.append(a);return subprocess.CompletedProcess([],0,stdout='GCC fixture\n')
    monkeypatch.setattr(c_cache.subprocess,'run',run)
    assert c_cache.compiler_version(str(compiler))=='GCC fixture'
    assert c_cache.compiler_version(str(compiler))=='GCC fixture';assert len(calls)==1
    compiler.write_bytes(b'new gcc');c_cache.compiler_version(str(compiler));assert len(calls)==2
