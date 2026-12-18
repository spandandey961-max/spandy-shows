# Studio 1.4.0-studio.3 performance and UI fixes

Removed the visible ms/MiB badge. Reserved a fixed grid slot with tabular numbers for the current-line indicator. Canvas controls now occupy a stable top-right position. Their pointer interaction avoids focus-driven scrolling.

Canvas panning updates the shared diagram transform through requestAnimationFrame and refs instead of rendering React state on every pointer move. Recenter uses the current zoom value, including pending animation frames. Memory cards and variable rows are memoized. Arrow targets are indexed once per measurement and rectangle reads are reused.

Workspace disk scans are sampled at 250 ms instead of every 30 ms, with a final quota check when the process exits. Cancellation, trace/output checks and memory checks remain. Native artifact caching supports executables up to 64 MiB with a 256 MiB total eviction budget instead of silently bypassing all artifacts over 2 MiB.

## Verification

- Production TypeScript/Vite build passed; existing Monaco chunk warning remains.
- 50 frontend tests passed.
- 29 targeted backend tests passed; one dependency deprecation warning. New large-cache/eviction regression and existing cache-execution test: 2 passed in a separate invocation (one overlaps the targeted suite).
- Desktop EXE: nine real programs, each replayed twice in both views across Python, Java, C and C++. 4,168 arrow target checks passed.
- 12 combinations of view, theme and application scaling passed. Checks include stationary Canvas controls during drag, exact arrow attachment after pan/zoom/resize, badge absence after execution, a stationary line indicator between steps, output without an inner scrollbar and view persistence.
- Sequential comparison with separate empty caches, same C++ regex program and bundled toolchain: previous version Run times 8953, 6578, 6609 ms; new version 7204, 1828, 1593 ms. Repeated-run mean fell from 6593.5 to 1710.5 ms (about 3.85x). These are whole-job wall times, not compiler-stage measurements. The previous cache retained no executable for this case; the new cache retained the debug executable. Small sample on this Windows PC; no universal speed claim.

## Limits

Safe dependency preprocessing still occurs before native cache reuse. Full trace indexing/Java presentation filtering can still cost time on large histories; these are remaining profiling targets. No trace limits or program semantics were removed to obtain a speedup. No new installer or MSIX was produced in this pass; launch the complete new desktop folder. Close the older Spandy Shows copy first to avoid its single-instance window being selected.

During development, tests caught an indentation error in the supervision loop; it was corrected before the successful runs. An initial packaging attempt also failed with WinError 5 because QA launched its EXE before branding completed; the delivered desktop folder was freshly built to completion before testing.
