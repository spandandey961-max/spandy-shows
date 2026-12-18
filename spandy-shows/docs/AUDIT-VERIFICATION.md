# Current Canvas and editor audit verification

These audit fixes are included in Spandy Shows 1.4.4.

The audit checks were run on Windows on 9 December 2026. These results were carried into 1.4.4; subsequent package checks are recorded in [Store release verification](../../store-submission/RELEASE-VERIFICATION.md).

## Changes

- Escape cancellation works after focus in the editor, Next step or Play execution. Drag start focuses the viewport without scrolling.
- Cancellation restores the original offset and pin presence. An unmoved header click does not pin a card or show Reset layout.
- Mouse drop and keyboard movement remove zero offsets. Keyboard movement recalculates board bounds.
- Toolbar-container pointer events cannot initiate panning.
- Classic and Canvas share the visibility check for fully scrolled-out array targets. The outer Canvas clipping/layering fix is retained.
- Consecutive coincident route points are removed before corner rounding, preventing NaN coordinates in the reproduced graph route.
- Editor models are evicted in least-recently-activated order, with a limit of 24 retained models and an 8 MiB estimated UTF-16 text budget. The active model is retained even if oversized. App workspace drafts remain separate. Eviction discards older inactive undo histories, not the current workspace source. This does not bound Monaco's entire process memory.
- Completion identifiers are cached per model alternative version; scans read at most 100,000 characters and retain at most 500 identifiers. Weak model keys avoid retaining disposed models.
- Local development resolves Monaco's exported modules consistently with the production build. The worker import is excluded from dependency prebundling so Vite processes its worker wrapper correctly.
- Current README and desktop workspace instructions were updated.

## Verification

- Production TypeScript/Vite build: passed. Existing large Monaco chunk warning remains.
- Frontend tests: 64 passed.
- Actual desktop interaction checks: nine passed (header click, Escape from three focus origins, keyboard unpinning, growing board bounds/restoring a pin, toolbar isolation, scrolled array targets in both views). No renderer errors.
- Stable-layout checks: ten passed across C and C++, including forward/backward replay, manual placement persistence, resizing, reset and narrow layouts. No renderer errors.
- Varied-language application suite: 17 distinct programs across C, C++, Python and Java, each executed in Run and Visualize. 408 layout checks and 1,038 endpoint checks passed, with sampled label-crossing checks and no renderer errors. Includes matrices, pointers, heap/files, STL, Java collections, Python shared containers, recursion, trees and cycles.
- Development editor cache measurement: after 40 generated Java-document updates, the original cache retained 39 models / 315,728 characters. The bounded cache retained 24 models / 194,304 characters in the repeated scenario. These are model/text-retention measurements, not total RAM or typing-speed measurements.
- Real Monaco undo/redo, language-switch draft restoration, and the live completion suggestion for uniqueIdentifier passed after cache changes.
- The localhost editor initially failed to load because of Monaco worker/module resolution. That actual integration failure was corrected before the final editor checks.
- No backend code changed in this task. The previous full backend suite result was 319 passed, one Linux-only skip; it was not rerun. The current 17-program suite exercised the bundled backends in both execution modes.

## Deliberately unchanged

Screen-reader support stays enabled: an accessibility regression or speed benefit from auto-detection has not been established. JSON stringify comparisons, alignment cosmetics, drag shadows and the unused StructureView component were not changed because they are not confirmed functional failures. Python caches were already excluded from source packaging.

## Files

Product/config: src/Diagram.tsx, src/arrowRouting.ts, src/Editor.tsx, src/editorResources.ts (new), vite.config.ts.
Tests: tests/arrow-routing.test.ts, tests/editor-resources.test.ts (new).
Documentation: README.md, VERIFICATION.md, desktop/README-DESKTOP.txt, docs/AUDIT-VERIFICATION.md (this file).

Workspace evidence: outputs/Audit-Fixes-QA/interaction-results.json, editor-before.json, editor-after.json; outputs/Audit-Varied-QA/varied-results.json; outputs/Stable-Canvas-QA/results.json.

Reproduction helpers in the workspace work directory: verify-audit-fixes.mjs, measure-editor-cache.mjs, verify-audit-varied.mjs, verify-stable-canvas.mjs. The editor measurement uses an isolated Electron development window and a Vite server on port 5187; its page-only Monaco inspection hook is not shipped in product code.

These checks verify the listed cases on the current computer. They do not establish error-free behavior on every program, device or manually overlapping card arrangement.
