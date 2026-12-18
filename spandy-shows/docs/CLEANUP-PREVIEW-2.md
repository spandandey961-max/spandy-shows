# Spandy Shows 1.5.0 preview 2

Windows Electron source preview. The associated 1.5.0.0 x64 MSIX was packaged separately for Microsoft Store review; it is unsigned and not represented as certified or published. No macOS packaging or extra toolbar buttons were added.

## Changes

- Stable per-language main buffer keys preserve Monaco model identity while Java filenames update for display, export and compilation. Helper files retain distinct models. A data-model-id attribute permits automated identity checks without visible UI.
- Member suffixes accept digits; receiver names are escaped before regular-expression use; pointer declarations such as int *p are indexed.
- Include completion handles partial directive names and partial header paths, replaces an existing closing delimiter and preserves trailing comments.
- Canvas has a subtle 6px horizontal scrollbar synchronized with bounded pan, native scrollbar movement and the existing wheel handlers. Vertical wheel chaining is preserved. Zoom no longer requests layout; layout width no longer depends on camera zoom. Controls have extra right clearance.
- Comparison expression extraction preserves quoted question marks and omits uncertain nested ternary conditions. std::size_t participates in integer division.
- Compiler component discovery and --version metadata persist under SPANDY_C_CACHE. Warm lookups validate recorded file and directory stamps, including compiler, linker, compiler components and discovered libraries. Helper content remains part of the fingerprint. Metadata writes are atomic and damaged JSON is rebuilt. This removes repeated glob discovery and compiler-version subprocesses; warm jobs still stat components to preserve invalidation coverage. No cold-start speed guarantee is made.
- Both desktop staging scripts smoke-test Python imports from the system temporary directory.

## Verification

TypeScript and frontend build passed. 165 frontend unit tests passed, 0 failed.
Four dedicated native cache tests passed, 0 failed.
Full backend run with bundled tools: 317 passed, 3 failed, 2 skipped, plus 2 subtests passed. The failures were investigated. The checkpoint test used an older batching threshold; it now checks throttling below the current 16-step batch. C++ named string values again expose character cells while map keys remain compact strings. Input IPC retries transient Windows reader sharing conflicts, with a dedicated regression test. The first affected-suite retest had 110 passed and 1 remaining string-cell failure. That final issue was resolved by explicitly separating compact map-key formatting from named string character views and handling unknown debugger string lengths. The final focused retest passed 17 tests with 0 failures. It includes all three originally failing cases, the new Windows reader-lock regression, cache tests, compact string map keys and all six repeated-live-input cases. The complete 322-test backend run was not repeated after the final fixes; its original result is retained above.

Packaged app checks passed across Python, Java, C and C++:
- line-one backspace/retype preserves the exact cursor prefix, model identity and undo history;
- autocomplete, header replacement/comment preservation, Enter/Tab behavior and execution of inserted output snippets;
- matrix visualization and 114 curved-arrow geometry checks;
- card positions unchanged through zoom; dragging to horizontal overflow exposes the scrollbar, which pans between content bounds;
- live input, long output and Run/Visualize scrolling;
- repeated binary searches, red/green comparison cards, clipboard actions and undo.

The first full backend attempt selected an older system GCC that rejects C17. That environment failure was diagnosed; the suite was restarted with the preview's bundled GCC/JDK and helper files. Results are recorded separately.

## Additional fixes from the full regression run

- Restored C++ string character-cell inspection for named destinations while preserving compact map keys.
- Input response reads retry transient PermissionError, and existing Windows IPC replace/delete retries allow up to one second.
- Corrected the checkpoint test to exercise the existing 16-step batching policy; production batching behavior was retained.

## Limits

Existing bounded visualization and heuristic autocomplete limits remain. Tests do not prove every possible program or device configuration works. Preview uses the existing separate comparison-preview data folder. Keep the complete extracted app folder together. Compiler metadata validation relies on path, size and nanosecond timestamps, as did the previous fingerprint; content tampering that preserves metadata is outside this cache's guarantee.

