from pathlib import Path
import hashlib,json
root=Path(__file__).resolve().parents[1]
workspace=root.parents[2]
stage=workspace/'outputs/Spandy-Shows-1.4.5-Comparison-Preview-5/Spandy Shows'
installed=workspace/'work/comparison-installed-preview5'
files=[stage/'Spandy Shows.exe']
for directory in ['app','resources/app']:
 files += [p for p in (stage/directory).rglob('*') if p.is_file() and '__pycache__' not in p.parts and p.suffix!='.pyc']
for p in files:
 destination=installed/p.relative_to(stage)
 assert destination.is_file(),str(destination)
 assert hashlib.file_digest(p.open('rb'),'sha256').digest()==hashlib.file_digest(destination.open('rb'),'sha256').digest(),str(destination)
report={'filesChecked':len(files),'mismatches':[]}
(root/'.qa/preview5-installed-files.json').write_text(json.dumps(report))
print(json.dumps(report))
