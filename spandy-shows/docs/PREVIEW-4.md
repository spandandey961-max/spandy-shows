# Spandy Shows 1.4.5-preview.4

This preview changes the shared visualization UI in response to the screenshot. The existing architecture and execution features remain in place.

## What changed

- Comparison inputs now arrive from above, at separate points on the top edge of the card, in both Classic and Canvas. Compound conditions also have independent top ports.
- The old side-entry comparison paths and the legacy horizontal/vertical Classic detours have been removed.
- Reference, index and comparison routes use cubic or quadratic curves. Aligned cards receive a visible arc. Obstacle detours use flowing curves with clearance checks instead of straight runs joined by right angles.
- Card spacing increased from 24 to 40 canvas pixels. Automatic comparison placement reserves 86 pixels above the card to make room for the input curves. Existing automatic fitting, dragging, zoom, pan, Recenter and Reset remain available.
- Matrix connections leave inner rows through the gap between rows and use curves to reach the comparison card.
- All 29 backend source files checked against Preview 3 are byte-identical. Compiler, debugger, input, file handling, cache and startup preparation changes from Preview 3 are retained.

## Verification

- 147 frontend tests passed, including explicit top-entry tangent checks, visible arcs for aligned cards, and obstacle clearance tests.
- Type checking and production build passed. The existing Monaco bundle-size warning remains.
- Sixteen different programs across Python, Java, C and C++ passed Classic/Canvas checks, forward and backward replay, colors, dragging, zoom, resize and theme checks.
- 648 comparison-arrow geometry checks passed. The desktop test also rejects any rendered arrow containing SVG L, H or V line commands, verifies that comparison ports sit on the card top, and verifies downward arrival at those ports.
- Matrix programs passed in all four languages at 1280 by 720. The comparison card remained visible and sampled comparison routes avoided all numeric cells.
- Binary-search programs passed in all four languages in the actual app at 1920 by 1080 in dark mode, showing both red False and green True results.
- Cut, Copy, Paste, Select All and undo round trips passed in all four languages.
- During development, concurrent tests interfered through the Windows system clipboard. Final editing tests were run sequentially. The expanded visualization test now injects its own paste data and verifies the submitted source, avoiding shared clipboard interference.
- Initial broad smoothing cut into comparison-card bounds in unit tests. Curve clearance checks and smaller safe bends corrected this before packaging.

## Limits

The screenshots are captures of the real desktop preview. Routes can still cross one another in dense or manually overlapped diagrams. The connections remain identifiable through their endpoints and hover highlighting. This update does not claim zero crossings for arbitrary graphs or bug-free behavior for every possible program.

No Microsoft Store or GitHub changes were made.

The final installer exited successfully. All 114 application/support files checked after extraction matched the tested build. The installed EXE passed red/green binary-search replay and editor clipboard/undo checks in all four languages. Installer SHA-256 is 557d5f0006e48b1867d07bf07ca5046afe4d813cc6b5c7ead434112fbb8b4544.
