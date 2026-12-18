# Spandy Shows 1.4.1 — release verification

Date: 6 December 2026. Target: Windows 10/11 x64 desktop. Store manifest version: 1.4.1.0.

## Verdict

Local release checks passed for the documented learning/compiler/visualizer scope. This is a Store validation candidate, not a certification that every program, library, PC or production project is supported. Public rollout still needs a Store-signed clean-device installation/upgrade flight. Windows App Certification Kit was not available here and was not run. Microsoft certification has not been submitted in this task.

## Bugs found and fixed in this audit

- C/C++ debugging could not launch from a Unicode workspace; native interactive input failed there too. Use the existing, verified ASCII NTFS alias for these native components. Preserve UTF-8 MI quoting. Plain noninteractive Run remains available without requiring this debugger alias.
- Java launcher arguments lost non-ASCII workspace paths. Use relative compilation/runtime paths, including the JDI debuggee, and explicit UTF-8 stdout/stderr encoding. Hindi output no longer becomes question marks.
- Version advanced to 1.4.1; app name remains Spandy Shows. No additional product features or UI redesign.

## Tests

- Frontend: 50 passed; production TypeScript/Vite build passed. Existing Monaco chunk-size warning remains.
- Full backend regression: two successful runs, each 319 passed, 1 skipped, 2 subtests passed. One dependency deprecation warning. Second run: 703.54 seconds. Focused Unicode/live-input checks were rerun after the final native-input follow-up.
- All 63 shipped examples passed expected outcomes, including intentionally failing error examples. C++: 14; Python: 16; Java: 14; C: 19. Includes BFS/Dijkstra, trees/lists, DP, aliases, arrays, input and files.
- Final desktop stress: 44 passed, from 11 cases in Run and Visualize, each twice. Includes actual 1,000+ line programs in every language, 64-element arrays/maps/lists, heap links, files and multiline loop iteration recording. Outputs matched exact expected values; trace schemas validated.
- Unicode paths and Unicode text: 8 passed (four languages, both modes).
- Live numeric input followed by Send EOF from a Unicode workspace: 8 passed (four languages, both modes), exactly two responses per job, expected sum 7.
- Memory inspection: four checks passed. Python/Java/C++ aliases preserve collection identity; C heap next references preserve their target. Collection contents are present and flagged truncated when bounded.
- Desktop UI: nine programs each twice, both views; 4,168 SVG endpoint checks. Themes, application zoom 100/125/150%, split resize, pan/zoom, fixed controls, line indicator, output scrolling and preference persistence passed.
- Large replay UI: 80 slider seeks across four 1,000-line programs and both views. Maximum observed seek+two-animation-frame delay: about 43 ms. This is a local measured sample, not a guarantee on every device.

## Performance and limits

All long-source programs ran and completed visualization. On this PC during checks, approximately 1,000 native trace steps needed 17–20 seconds, Java 5–6 seconds, and Python below one second. Concurrent checks affect these wall times. Replay responsiveness and trace preparation are different costs; native tracing is not instantaneous.

Limits remain: 10,000 source lines / 1 MiB source; 20,000 recorded steps / 64 MiB trace; 300 active seconds in Visualize and 60 in Run; bounded frames, objects and collection previews. Maps in this audit exposed 40 visible entries of 64 with truncation marked. Multiple statements on one source line can share one debugger snapshot; distinct source lines improve step detail. Some external libraries, GUI workflows and helper-file replay are outside the documented scope.

Windows Smart App Control/enterprise policies can block newly compiled native executables. The app reports the block; it cannot override Windows. Native non-ASCII execution workspaces need a suitable existing ASCII NTFS alias; volumes without one require an ASCII execution workspace. These were not tested on a separate physical PC or an ARM64 device.

## Package checks

MakeAppx validates and builds the candidate using the reserved identity SpandanDey.SpandyShows, publisher CN=F67A82FB-BD4D-49FF-AAAE-165B7B1A4C4E and publisher display name Spandan Dey. See package-verification.json and checksum for the final package inventory/CRC/content verification. These checks do not replace WACK or Store-signed installation tests.


## Final package result

- Final MSIX: Spandy-Shows-1.4.1.0-Store-x64.msix, 729,621,809 bytes (about 696 MiB), 17,429 archive entries.
- SHA-256: 48e998efe29938705189754f3069167478b94bd56602c32ff7d1e6c57e3fa827.
- Whole archive CRC passed. Reserved identity, x64/version 1.4.1.0, Store marker, compiler DLLs, STL printers, licenses and 106 critical packaged files were checked against the tested stage.
- The archive verifier accounts for OPC percent-encoded path names (for example Java inner-class '$' filenames). Microsoft SDK unpack restored the actual filenames correctly.
- Microsoft SDK unpack succeeded. All four engines then passed 16 Run/Visualize checks from that exact unpacked payload with host compiler paths excluded. The unpacked EXE passed the 12 theme/view/scale UI combinations too.
- Unpacking and launching a payload is not an AppX deployment or a Store-signed upgrade test. WACK and a Store flight on another device remain outstanding; this candidate has not been publicly published.
