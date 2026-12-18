"""Regression: rebuilding a Store stage must not map store.json twice."""
import importlib.util
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('store_builder', ROOT / 'scripts/build_store.py')
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)


class StoreMappingTest(unittest.TestCase):
    def test_marker_is_unique_for_desktop_and_existing_store_stages(self):
        for existing_marker in (False, True):
            with self.subTest(existing_marker=existing_marker), tempfile.TemporaryDirectory() as folder:
                root = Path(folder)
                stage = root / 'stage'
                for relative in ('app/dist/index.html','Spandy Shows.exe', 'resources/app/main.cjs',
                                 'runtime/python/python.exe', 'runtime/java/bin/javac.exe',
                                 'runtime/c/bin/gcc.exe', 'runtime/c/bin/g++.exe', 'runtime/c/bin/gdb.exe',
                                 'runtime/c/bin/libstdc++-6.dll', 'runtime/c/bin/libgcc_s_seh-1.dll',
                                 'runtime/c/bin/libwinpthread-1.dll',
                                 'runtime/c/share/gcc-fixture/python/libstdcxx/v6/printers.py',
                                 'Uninstall Spandy Shows.exe'):
                    target = stage / relative
                    target.parent.mkdir(parents=True, exist_ok=True)
                    target.write_bytes(b'fixture')
                if existing_marker:
                    (stage / 'resources/app/store.json').write_text('{"distribution":"microsoft-store"}')
                tool = root / 'makeappx.exe'
                tool.write_bytes(b'fixture')
                arguments = ['build_store.py', '--bundle', str(stage), '--makeappx', str(tool),
                             '--output', str(root / 'update.msix'), '--name', 'SpandanDey.SpandyShows',
                             '--publisher', 'CN=fixture', '--publisher-display-name', 'Spandan Dey',
                             '--version', '1.3.1.0']
                def inspect_mapping(command, **kwargs):
                    mapping = Path(command[command.index('/f') + 1]).read_text(encoding='utf-8-sig')
                    destinations = [line.rsplit('" "', 1)[1].rstrip('"').replace('\\', '/')
                                    for line in mapping.splitlines()[1:]]
                    self.assertEqual(len(destinations), len(set(destinations)))
                    self.assertEqual(destinations.count('resources/app/store.json'), 1)
                    self.assertNotIn('Uninstall Spandy Shows.exe', destinations)
                    manifest = ET.parse(Path(command[command.index('/f') + 1]).parent / 'AppxManifest.xml')
                    identity = manifest.find('{http://schemas.microsoft.com/appx/manifest/foundation/windows10}Identity')
                    self.assertEqual(identity.get('Version'), '1.3.1.0')
                with patch.object(sys, 'argv', arguments), patch.object(builder.subprocess, 'run', side_effect=inspect_mapping) as run:
                    builder.main()
                    run.assert_called_once()


if __name__ == '__main__':
    unittest.main()
