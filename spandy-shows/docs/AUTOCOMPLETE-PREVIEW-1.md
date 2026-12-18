# Spandy Shows 1.5.0 preview 1 verification

Editor autocomplete for Python, Java, C and C++. No language server or added dependency.

## Changes

- Curated keywords, standard library names, import/header hints, DSA collections and placeholder snippets.
- Member context excludes general keywords. Basic receiver declarations select collection methods; simple known user classes/structs offer their fields. Includes Python set literals, Java array length, C pointers, C++ namespace completion and qualified Java output names.
- Version/language cached lexical index masks comments, escaped quoted strings, Python triple strings, Java text blocks and C++ raw strings. Numeric digit separators are retained.
- Filters the unfinished word if it has no other occurrence or recognized declaration. Local declarations can shadow catalog entries. Unique labels and explicit ranking retain existing algorithm snippets.
- Monaco raw word suggestions disabled. Automatic popups disabled in comments/strings. Ctrl+Space remains available. Enter inserts a newline; Tab accepts a visible suggestion.
- C document prefixes retain C catalogs for helper headers.

## Verification

- TypeScript check and production frontend build passed.
- 163 unit tests passed, including new catalog, field, lexical, cache and context regressions.
- Actual preview EXE tested for all four languages: member filtering, namespace/receiver insertion, unique visible labels, Tab insertion, Enter behavior, literal/comment suppression and header insertion. Accepted print/output snippets ran successfully and returned 7 in each language.
- Four-language matrix visualizations passed, including 114 arrow path checks.
- Four-language interactive Run and Visualize tests passed with long output, input, scrolling and collapse/expand checks.
- Repeated binary search visualization tests passed in all four languages with red/green comparison states, native clipboard actions and undo.
- Four-language source saving, cancel, importing, library restore/persistence, variable next-change navigation and Find checks passed.

## Performance on this PC

Catalog serialized as JSON: 30,138 bytes, 2,514 bytes gzip. This is a measurement of the catalog representation, not the entire feature or editor bundle.
50–500 line synthetic files: cached suggestion p95 0.040–0.430 ms.
5,000 line synthetic files: first lexical scan 4.92–7.99 ms; cached suggestion p95 0.178–0.332 ms.
Node measurements exclude Monaco rendering, Electron scheduling and total keystroke latency. No universal sub-1-ms or 10-KB feature-size guarantee is claimed. See AUTOCOMPLETE-PERFORMANCE.json and scripts/benchmark_completions.mjs.

## Limits

Completion uses bounded lexical hints, not full semantic analysis. Complex aliases, reassignment, inheritance, templates, overloaded methods and nested expressions can need manual typing. Unknown receivers receive a common member catalog with a type-check reminder. F-string expressions are masked with their containing string. Suggestions do not validate imports, insert dependencies or prove a member exists. At most the last 500 distinct file identifiers are candidates, with up to 1,100,000 source characters indexed. Existing program runtime/visualizer limits remain documented in COMPATIBILITY.md.

The preview is an extracted application folder. Keep it intact and open Spandy Shows.exe. It uses the existing separate comparison-preview data folder. No installer, MSIX, public upload or Store submission was created for this preview. Backend/runtime behavior is unchanged by autocomplete. Historical 1.4.5 source and MSIX artifacts remain separate.
