# C++ polish verification — 1.4.0-preview.2

Date: 4 December 2026. This development copy is separate from the published
Microsoft Store app and the 1.3.3 Store toolkit.

## Checklist results

| Requested item | Change and evidence |
|---|---|
| POSIX cache-hit permission | restore() applies 0755 after writing the binary. A real Ubuntu WSL check compiled once and executed twice with fresh input, producing 6 and 18. The restored binary was executable. |
| C++ language detection | Recognizes using namespace std and additional C++ standard headers. Tests cover each reported header and ensure comments/literals do not trigger switches. |
| Large-source stepping | C++ GDB setup skips standard-header functions during fallback stepping. A source with 140 sequential updates plus vector sorting completed with output 140:1 and user-source locations only. |
| Precompiled bits header | Desktop builds generate a C++20 PCH with the matching flags; --no-cpp-pch omits it. GCC -H confirmed actual PCH consumption, including with injected input support and the app's debug/cache flags. NDEBUG with an explicit cassert include preserved disabled assertions. |
| Heap registry | Increased capture and observer capacity to 2,048. A test with 600 simultaneous allocations resolved the final node. Display limits (80 objects and bounded collection previews) are separate and unchanged. |
| Standard selector | C++17/20/23 appears in Program options. Execution, desktop/browser drafts, named programs, exports/imports and shared links retain the standard. C++20 remains the default for older programs. |
| DSA library | 13 examples total, including 9 new examples: linked list, frequencies, priority queue/stack, BFS, Dijkstra, recursive tree, knapsack, sliding window and bitset. |
| STL printers in packaging | Both desktop and Store builders reject a runtime missing the G++ executable, required DLLs or libstdc++ Python printers. Verified the existing complete runtime contains them. |
| Clean Windows device | Restricted-PATH execution passed using bundled files plus Windows System32. This is not a separate clean-device or installed-MSIX test; that release gate remains pending. |

## Tests

- C++ core plus API/local-library checks: **86 passed**.
- New polish, permission and Store mapping suite: **38 passed, 2 subtests passed**.
- Frontend: **32 passed**.
- Existing C/Python/Java, input, single-execution and C-array regression checks:
  **57 passed**.
- Production TypeScript/Vite build: **passed**.
- Browser: C++17 and C++23 matrix runs both returned 19/22/43/50; the standard
  selector and all 13 example cards were observed in the UI.
- Additional existing-language regression results are recorded in
  `verification/regression-preview2.xml` outside the source distribution.

The polish checks include the actual curated source files in Run and Visualize,
PBDS, thread/regex/unordered-map/smart-pointer combinations, popcount, ranges
sorting, feature macros, invalid-standard rejection, link persistence, large
sources and the expanded heap registry.

The build retains the existing large editor-bundle warning. FastAPI tests retain
the existing Starlette/httpx deprecation warning. Neither is a failed check.

## Performance measurement

Three artifact-uncached compilations before and after PCH, using the bundled
MinGW G++ 16.2.0 on this computer, with no test suite running concurrently:

| Program | Normal median | PCH median |
|---|---:|---:|
| bits/stdc++.h + thread + regex + unordered_map + unique_ptr | 3.303 s | 2.391 s |

This is about **28% faster compilation** for that workload, not a guarantee for
every source file. GCC confirmed use of the .gch file. Moving the staged
toolchain to another directory and compiling with the app's debug/cache flags
also passed. The generated PCH is approximately **153 MiB uncompressed**; it
improves eligible compilation rather than initial application startup.

GCC chooses whether an existing PCH is valid for the current standard, options
and macros. The ordinary header remains available for incompatible cases. See
[GCC's PCH rules](https://gcc.gnu.org/onlinedocs/gcc/Precompiled-Headers.html).
The source ZIP includes the builder, not the compiler or generated .gch.

## Limits and unresolved release checks

This is broad tested coverage, not proof that every possible C++ program works.
Ubuntu Run/cache behavior was exercised; WSL lacks GDB and pytest, so Linux
visualization and its full suite were not run. macOS, ARM64, Docker isolation,
an independently clean Windows machine and installed-MSIX behavior remain
unverified. No Store submission was changed.

During development the PCH probe initially omitted cassert and GCC reported
`assert was not declared`; the test was corrected to include the required
header. A large-allocation test initially mixed registry capacity with the
separate object-display cap; it was corrected to isolate registry capacity.
The example reorder briefly failed the build with TS1005 (missing comma), which
was fixed before the successful final build.
