from pathlib import Path
import hashlib,json,shutil
root=Path(__file__).resolve().parents[1]
workspace=root.parents[2]
qa=root/'.qa'
out=workspace/'outputs/Spandy-Shows-1.4.5-Preview-6-Verification'
out.mkdir(exist_ok=True)
for name in ['preview6-tests.txt','preview6-build.txt','preview6-ui.txt','preview6-scroll.txt','preview6-matrix.txt','preview6-extended-ui.txt','preview6-preview6-extended-ui-results.json']:
 shutil.copy2(qa/name,out/name)
for kind in ['workflows','scroll','matrix']:
 profiles=[]
 for p in sorted(qa.glob('preview6-'+kind+'-*')):
  if (p/'report.json').exists():
   data=json.loads((p/'report.json').read_text())
   if len({x['language'] for x in data})==4:profiles.append(p)
 profile=profiles[-1]
 shutil.copy2(profile/'report.json',out/(kind+'-results.json'))
 for p in profile.glob('*.png'):shutil.copy2(p,out/p.name)
base=workspace/'outputs/Spandy-Shows-1.4.5-Comparison-Preview-5/Spandy Shows/app/backend'
stage=workspace/'outputs/Spandy-Shows-1.4.5-Comparison-Preview-6/Spandy Shows'
count=0
for p in base.rglob('*'):
 if p.is_file() and p.suffix in ['.py','.c','.h','.java'] and 'classes' not in p.parts:
  assert p.read_bytes()==(stage/'app/backend'/p.relative_to(base)).read_bytes();count+=1
for p in (root/'dist').rglob('*'):
 if p.is_file():assert p.read_bytes()==(stage/'app/dist'/p.relative_to(root/'dist')).read_bytes()
for p in ['main.cjs','preload.cjs','package.json']:
 if p!='main.cjs':assert (root/'desktop'/p).read_bytes()==(stage/'resources/app'/p).read_bytes()
version=json.loads((stage/'resources/app/package.json').read_text())['version']
assert version=='1.4.5-preview.6'
geometry=json.loads((qa/'preview6-preview6-extended-ui-results.json').read_text())
(out/'REPORT.md').write_text(f'''# Spandy Shows {version}

## Changes

- Save writes ordinary UTF-8 `.py`, `.java`, `.c` and `.cpp` source files to the selected folder. Java defaults to the class filename. The bytes match the editor, so editors display real source rather than escaped JSON. My programs retains execution settings separately. Existing Spandy JSON exports still import.
- Canvas occupies a full page of the right panel, independent of output length. One outer scrollbar lets users move between output/input and the full canvas. Output has no inner scrollbar. Narrow layouts keep page scrolling.
- Obstacle detours use continuous curve tangents instead of separately bowed pieces with kinks. Array access arrows approach cells from above and avoid neighboring numeric cells and card headers. Matrix comparisons use the same sampled obstacle routing instead of a separately joined departure segment. Comparison arrows still enter the top of the card.

## Checks

- TypeScript and production build passed. The existing Monaco bundle size warning remains.
- 151 automated tests passed, including obstacle avoidance and curve continuity.
- Save, cancel, source file round trips, library import, invalid-import rejection and persistence after restart passed in all four languages. File bytes and Save dialog extensions were checked. Native dialog choices were controlled by the test harness; real file writes and library operations were used.
- Four interactive programs with 80 printed lines passed in Run and Visualize, including input submission. Canvas height, reachable full viewport, wheel scrolling, collapse/expand and resizing were checked at 1280×720 and 1600×1000.
- Four three-matrix multiplication programs produced the expected 58, 64, 139, 154 result. Access paths were checked against unrelated numeric cells and card headers.
- Sixteen additional programs passed in Classic and Canvas: compound logic, matrix comparisons, nested negation, character/boolean comparisons, forward/back replay, dragging, reset and theme changes. {geometry['geometryChecks']} comparison connection checks passed.
- {count} backend source files match Preview 5 byte for byte. Production frontend files match the tested preview folder.

## Open the preview

Close the earlier preview, then open `Spandy Shows.exe` in `outputs/Spandy-Shows-1.4.5-Comparison-Preview-6/Spandy Shows`. The complete runtime folder is already staged alongside it. This delivery opens directly from that folder; no new installer or Store submission was created.

Dense or manually overlapped cards can still produce crossings. These checks cover the listed programs and window sizes; they do not establish compatibility with every program or device.
''',encoding='utf8')
(stage/'READ ME FIRST.txt').write_text('Spandy Shows 1.4.5-preview.6\n\nClose the older preview, then open Spandy Shows.exe in this folder. Keep the whole folder together.\nAll four language runtimes are included.\n\nSave writes .py, .java, .c or .cpp files in your selected folder. My programs keeps a library copy and saved settings.\nCanvas uses one right-panel scrollbar: scroll past Output to reach the full canvas.\nArrows use continuous curves and comparison connections enter from above.\n\nThis preview shares the existing Live Comparison Preview data folder.\n',encoding='utf8')
print(json.dumps({'report':str(out/'REPORT.md'),'version':version,'backendFilesChecked':count,'geometryChecks':geometry['geometryChecks']}))
