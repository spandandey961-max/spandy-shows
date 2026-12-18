# Spandy Shows 1.4.0-studio.2 cleanup verification

6 December 2026. Windows x64, this device. Product name remains Spandy Shows.

## Changes

Classic is the default and its order is Output, Step explanation, Variables & Objects/Memory, Files. The one Classic/Canvas toggle persists in localStorage and preserves replay state. Canvas retains readable cards, pan and Recenter/minus/plus. Helpers receive tabs only when present.

Removed Indent and its custom rewriting shortcut, Test Cases, extended playback controls, memory toolbar labels/checkboxes, PNG export and duplicate solitary file tabs. Normal playback, Zen, editor completion, appearance, fonts, diagnostics, drafts, local files, runtime badges and all four engines remain.

Fixed duplicated local-array rendering by using one set of memory cards and reference anchors in both views. Local array names and pointer variables are no longer filtered out of stack frames. Reference/operand SVG endpoints use diagram coordinates normalized by the active canvas scale. Same-column links approach the destination edge; hidden array cells do not attract dangling arrows. Canvas drag prevents native text selection. Header controls wrap within their pane bounds; Output uses the outer panel scrollbar.

## Verification

- pnpm test: 50 passed, zero failed; repeated after final UI correction.
- pnpm run build: passed repeatedly (TypeScript plus Vite). Existing Monaco chunk size warning remains; no build error.
- pytest with bundled toolchain paths: 318 passed, 1 skipped, 2 subtests passed, one Starlette/httpx deprecation warning; 689.30 seconds.
- Native desktop replay: nine real programs, each run twice, each visited step in Classic and Canvas. 538 recorded steps across executions; 4,168 arrow endpoint checks; no duplicate anchors or page errors. Covers C aliasing and pointer arrays, 3D storage/heap links/files, matrix multiplication in C/Java/Python, C++ STL/tree/file IO, Java collections and aliases, Python BFS/nested-list/dict aliases and files.
- Both themes at application zoom 100%, 125%, 150%: 12 view/theme/scale combinations. Pan/zoom and split resize checks verify bounds and attached arrows. Thirty output lines remain visible without an inner console scrollbar in Run and Visualize. View preference survives reload.
- Bundled runtimes, host compiler paths excluded: 16 checks passed (Run and Visualize, four languages, twice), exact output and timing metadata checked.
- Fresh final desktop stage: frontend inventory and SHA-256 exactly match the final production build; backend runner/schema and desktop launch/preload/version files match source.

## Scope and limits

These are representative program checks on one Windows x64 device, not proof that every possible program or PC has no bugs. Runtime traces retain their existing limits and final frames can leave scope naturally. No ML model, dataset, compiler or storage engine was changed. No MSIX was built and no Store submission was made. The EXE remains unsigned; Windows reputation/security policy may still affect installation or native program launches.

The first test setup attempts stopped for a wrong working directory, Windows default text decoding and missing compiler-path configuration. Those attempts are not counted as successful checks; the corrected UTF-8 and bundled-toolchain runs produced the results above.

Installer installation and final archive checks are recorded in the kit alongside this report.

## Final installer and installed-app checks

- NSIS completed with no error log entries. Setup: 689,164,041 bytes, publisher metadata Spandan, product Spandy Shows, version 1.4.0-studio.2.
- Silent isolated installation with /NOINTEGRATION completed with exit code 0. Existing installed apps and user programs were not replaced.
- SHA-256 checks matched all 17,422 static payload files (1,959,311,080 bytes) against the final stage. The first broad comparison encountered debugger-generated Python bytecode caches that change during execution; 615 generated .pyc/cache files were excluded from the static comparison rather than treated as immutable application files.
- The installed EXE launched successfully and passed 12 theme/view/scaling combinations with split resize, pan/zoom, output and persistence checks.
- Installed bundled engines passed 16 further checks: Run and Visualize for Python, Java, C and C++, repeated twice, with exact expected output.
- Final setup SHA-256: 2f301cd8272a247de9272f92d64ec0607de5ac7eaff4eea59d4eece84b68d358.
- Source packaging verifies the ZIP CRC and every source file against its SHA-256 manifest. Source and setup checksum sidecars are provided in the kit.
