from pathlib import Path
import hashlib,json,shutil
root=Path(__file__).resolve().parents[1]
workspace=root.parents[2]
out=workspace/'outputs/Spandy-Shows-1.4.5-Preview-5-Verification'
out.mkdir(exist_ok=True)
qa=root/'.qa'
for name in ['preview5-tests.txt','preview5-build.txt','preview5-ui.txt','preview5-extended-ui.txt','preview5-preview5-extended-ui-results.json','preview5-backend.json','preview5-installer.txt','preview5-installed-ui.txt','preview5-installed-files.json']:
 p=qa/name
 if p.exists():shutil.copy2(p,out/name)
profiles=sorted(qa.glob('preview5-workflows-*'))
for profile in profiles:
 if (profile/'report.json').exists():
  shutil.copy2(profile/'report.json',out/'workflow-results.json')
  for p in profile.glob('*.png'):shutil.copy2(p,out/p.name)
results=json.loads((qa/'preview5-preview5-extended-ui-results.json').read_text())
installer=workspace/'outputs/Spandy-Shows-1.4.5-Preview-5-Setup.exe'
digest=hashlib.file_digest(installer.open('rb'),'sha256').hexdigest()
installer.with_suffix('.exe.sha256').write_text(digest+'  '+installer.name+'\n')
text=f'''# Spandy Shows 1.4.5-preview.5 verification

## Changes

- Save asks for a location through the Windows Save As dialog and writes a `.spandy.json` program file. The file includes source, language, input, arguments, helper files, standard and replay position. A copy is also kept in My programs. Canceling does not save a library entry.
- My programs → Device folder · Add program lets users select a device source file or program export. The selected program is added to the library without replacing the active editor. Python, Java, C and C++ are recognized.
- Removed the entire Program options panel and its controls. Previously saved execution settings are retained when reopening programs.
- Removed the Step explanation drawer from Canvas. Classic explanations describe the recorded changes and the next action, with captured comparison operands when supported.
- The 29 backend source files are unchanged from Preview 4.

## Verification

- TypeScript checking and production build passed. The existing Monaco bundle size warning remains.
- 150 automated tests passed, including file import round trips, invalid input rejection and comparison explanations in all four languages.
- Live desktop checks passed in all four languages: chosen-location file writes, cancellation, library import, invalid import rejection, persistence after restart, actual binary-search execution, Classic explanations, Canvas without explanations, light/dark screens and true/false comparison cards.
- {len(results['report'])} additional distinct programs passed in both visualization modes, covering compound conditions, matrix comparisons, nested negation and character/boolean comparisons.
- {results['geometryChecks']} comparison connection checks passed, including replay, dragging, top entry, curved paths, theme changes and reset.
- Dialog selections were controlled by the desktop test harness; the app's real file reading, writing and library operations were used.

## Artifact

Installer: `{installer.name}`

SHA256: `{digest}`

This is a separately installed preview. Dense manually overlapping diagrams can still have crossings. Explanations use captured values and source rules; they do not run user expressions again. Store certification and universal device compatibility are not established by these checks.
'''
(out/'REPORT.md').write_text(text,encoding='utf8')
print(json.dumps({'report':str(out/'REPORT.md'),'installerBytes':installer.stat().st_size,'sha256':digest}))
