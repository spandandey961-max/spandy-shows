Historical Studio 1 verification. Superseded for the current cleanup by STUDIO-2-VERIFICATION.md.

# Spandy Shows Studio candidate — verification, 5–6 December 2026

Version: 1.4.0-studio.1. MSIX identity version: 1.4.0.0. Product name stays Spandy Shows.

## Implemented

- Whole-job duration and approximate sampled process-tree private memory where available. Compilation, tracing and waits are included; this is not algorithm-only runtime or exact peak RAM.
- Desktop Python site-packages selection, reset and persistence for next launch. Binary packages must match bundled Python 3.12; arbitrary venv compatibility is not certified.
- Per-file Monaco models for UTF-8 attachments; main source remains the execution entry. Syntax markers, clickable diagnostic navigation, 32 offline hint patterns, local identifier completion and contextual DSA snippets.
- Indentation command and Zen mode. Indent is not a semantic formatter; Python indentation can change behavior. Enter preserves a newline; completion can be selected explicitly.
- Sequential independent input/output tests, Pass/Diff/Error, cancellation and invalidation when the program changes. Output contains the live input area.
- Explanation below code, dotted canvas, pointer pan, keyboard pan, canvas zoom, fit and recenter. C stack arrays are inline; Java/Python heap identities remain references.
- Pointer array dots with accessible labels; routed reference arcs; recorded matrix reads/writes. Source-cell read and destination-write endpoints matched their DOM cell bounds at 90% canvas zoom.
- Step over/out, next change, line navigation, output/file/error timeline ticks (bounded to 300 visible ticks).
- Linked list/tree views based on known field links, known collection type views, and explicit unweighted numeric adjacency-list graph interpretation. Cycles and identities are preserved; arbitrary structure intent is not guessed.
- PNG export, topic-filtered offline examples (63), full frontend/license texts, original app copyright updated as requested.

## Automated checks

- Frontend: 50 tests passed after the final functional changes. Production TypeScript/Vite build passed repeatedly.
- Full backend suite: 317 passed, 2 skipped, 2 subtests passed; one dependency deprecation warning. Windows run: this does not verify Linux/macOS-specific branches.
- All 63 bundled examples passed expected completion/error outcome in Visualize: C++ 14, Python 16, Java 14, C 19. Deliberate error examples correctly failed.
- Staged bundled engines: 16 checks passed, Run and Visualize for all four languages repeated twice with host compilers removed from PATH; exact output 7 and positive timing metadata checked. See Studio-Bundled-Runtime-Results.json.
- MSIX created successfully using Microsoft MakeAppx. ZIP CRC, reserved identity, 1.4.0.0 version, exact frontend/backend source content, license payloads and libstdc++ pretty-printers checked. Package contains 17,433 entries.

## Browser and desktop observations

- Browser: both themes; Python sum; C++ matrix state; linked-list structure; topic filtering; zoom buttons and fit; Pass and intentional Diff; edited helper-module execution returned 63; diagnostic hint display; Zen enter/exit.
- PNG initially failed with tainted-canvas export. Corrected to a self-contained SVG data source; download verified and PNG opened visually.
- Desktop EXE opened its native window and connected to its bundled backend. Python visual playback completed with output 12. A QA editor buffer with invalid indentation produced the expected error; the corrected buffer ran successfully. The user was interacting with the desktop during checks, so no claim of a pristine automated desktop UI run is made.
- No installed app or production Store submission was replaced. Test desktop uses a separate data directory and no shortcut integration.

## Observed small-program timings (one machine, not a controlled performance study)

| Language | Run first / repeat | Visualize first / repeat |
|---|---|---|
| Python | 172 / 171 ms | 203 / 140 ms |
| Java | 1031 / 235 ms | 4015 / 3516 ms |
| C | 813 / 437 ms | 1204 / 797 ms |
| C++ | 1578 / 563 ms | 2000 / 1094 ms |

## Remaining release checks / explicit limits

- Not run: Windows App Certification Kit, a Store-signed private Package Flight, seamless upgrade over 1.3.3.0, clean-machine installation, Windows 100/125/150% display-scale matrix across all languages, ARM or other devices.
- Semantic formatting/language-server diagnostics, arbitrary graph/weighted-graph recognition, and tracing helper source files in a separate replay editor are not implemented. Existing compilers execute helper files; replay remains focused on main source.
- Structure view covers recognized shapes only. It cannot guarantee zero crossing in arbitrary cyclic graphs. Very large structures remain bounded by trace limits and export limits.
- Full Python dependency-environment selection and arbitrary binary packages are not cross-version tested. No WASM fallback or trained AI model was added.
- Vite warns that the separately loaded Monaco chunk remains large (~2.9 MB before gzip). The main app chunk is ~367 KB; no startup-speed guarantee is made.
- GNU license texts and pinned supplier/source links are included. This is a packaging inventory, not a legal certification of every bundled upstream component.

This is a tested local release candidate suitable for your review and a private Store flight; it is not a claim of universal perfection or completed Microsoft certification.
