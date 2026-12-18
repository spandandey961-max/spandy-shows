SPANDY SHOWS — See your code, step by step.
Desktop edition 1.4.4 — Windows 10/11, Intel/AMD x64

COPYABLE APP
Copy this entire Spandy Shows folder to another compatible Windows computer.
Open Spandy Shows.exe. Keep app, resources, runtime, DLLs and the EXE together.
No separate Python, Java, C, C++, Node or browser installation is needed.
The first launch creates desktop and Start menu shortcuts for this location.
After moving the folder, open the EXE once to refresh those shortcuts.

WINDOW AND PROGRAMS
Spandy Shows opens in its own native window. Close X stops its private backend
and running code. Minimize, maximize and the remembered window bounds work normally.
Multiple launches bring the existing window forward instead of starting duplicates.

Save names a program. Saving it again updates that program. My programs opens,
searches, renames and deletes your local saved programs. They have no expiry.
Each language keeps its own draft, input, arguments and uploaded files. These
drafts and your theme are restored next time the app opens. Browsing Examples
does not replace your editor until you select an example.
File > Open loads code and exported .spandy.json program files. Share exports
a program file you can transfer yourself. Export code saves a normal source file.

DATA
Programs, settings, draft/browser storage and logs stay in:
  %LOCALAPPDATA%\Spandy Shows
My programs > Device folder opens this location. Programs are in programs.sqlite3.
These device saves are separate from the app folder, so reinstalling or copying
the app does not erase them. They do not travel when you copy just the app folder;
use Share to export programs you want to transfer. Old browser saves remain in
that browser; export their code and open it in the desktop app.

Run and Visualize work with the included Python, Java, GCC, G++ and GDB tools.
Choose the C++ tab. Program options offers C++17, C++20 (default) and C++23.
Program options also accepts arguments and uploaded helper files. Live C, Java,
Python and C++ input can be closed with Send EOF.

FILES CREATED BY YOUR PROGRAM
Ordinary names such as student.txt use a fresh per-run files directory.
Collected outputs (up to eight files, 256 KiB total) appear under Generated files.
Desktop outputs are also copied to Documents\Spandy Shows\Files in a unique
folder per run. Use Show in folder, Open file or Save As. Output from earlier
runs is not fed into later runs; upload it under Program options if needed.
C/C++ replay can show disk-visible file snapshots and supported C FILE stream
metadata. These snapshots do not expose private stdio buffers or force a flush.
Python and Java replay also show bounded disk snapshots. Final generated files
are shown once; changing your code hides files from the previous execution.
Existing drafts are protected from automatic language carry-over.
C Visualize shows supported heap allocations, aliases and exact array cells.
Try Follow a heap list in Examples. Python and Java show more collection types
and record stacks for user threads.
See app/docs/COMPATIBILITY.md for supported features and current limits.
This is for your own trusted code. A desktop window does not isolate that code.
This test installer is unsigned. Follow the device's normal software policy.
Windows Application Control / Smart App Control can block native C/C++ binaries
compiled on your device. The app reports this instead of waiting indefinitely;
it cannot grant an exception or change Windows security settings.
License notices and editable source are included. See THIRD-PARTY-NOTICES.txt,
APP-LICENSE.txt, LICENSE, LICENSES.chromium.html, runtime licenses and app/desktop/.

WORKSPACE — 1.4.4
Classic is the default: Output, step explanation, Variables & Objects, Files.
The Classic / Canvas switch preserves the current replay step. Canvas supports stable movable cards, Shift-drag for connected cards, drag-to-pan, Ctrl+wheel zoom, Recenter, Reset layout and minus/plus controls. Header arrow keys move a card; Escape cancels a drag.
Attached UTF-8 helper files get editor tabs; the tabs appear only when helpers exist.
Zen expands the editor. Ctrl+Space opens snippets and local identifier suggestions.
Help can select a Python 3.12 site-packages folder for next launch; binary packages must match bundled Python. Reset is available.
Application zoom: Ctrl+=, Ctrl+-, Ctrl+0.

WINDOWS PATH COMPATIBILITY
Java launches use relative workspace paths and UTF-8 output. Native debugging and live input use existing NTFS short aliases when a workspace contains non-ASCII characters. On volumes without suitable aliases, an ASCII execution-workspace location is required; Windows security policy can separately block native compiled programs. These limits cannot be changed by the visualizer.

REPLAY LIMITS
Source up to 10,000 lines / 1 MiB; recording up to 20,000 steps / 64 MiB and 300 active seconds. Objects and collections have bounded previews with truncation notices. Multiple statements on one line can share a debugger snapshot; separate source lines improve step clarity.
