# C++ preview verification — 4 December 2026

Source version: 1.4.0-preview.1. Base: the separate local final-1.3.3 source.
Target exercised: Windows x64 using the existing bundled GCC/G++/GDB and Python.

| Check | Observed result |
|---|---|
| C++ native suite, tests/test_cpp.py | 72 passed, no skips or failures; 193.78 seconds |
| Existing native/input/single-execution/C-array/Python suites | 57 passed; one existing Starlette/httpx deprecation warning |
| Existing API and local-library suites | 14 passed; same deprecation warning |
| Store mapping and C-array follow-up | 9 passed plus 2 subtests; overlaps some checks above |
| Frontend TypeScript tests | 31 passed |
| Production build | Type checking and Vite build passed; existing large editor-chunk warning remains |
| Real matrix trace through frontend access resolver | All 8 products identify two operands and an accumulator |
| Real range-loop trace through frontend loop resolver | Distinct cells 0, 1 and 2 identified despite duplicate values |
| Browser vector example | C++ tab, indexed cells 2/4/6, playback and final output 12 observed |
| Browser matrix example | Correct output 19/22/43/50 and runtime explanation 1 × 5 = 5; accumulator 0 + 5 = 5 observed |

The C++ suite includes 25 program examples tested in both modes, plus targeted
input, object, source-mapping, compatibility and cache checks. Passing examples
include DP, BFS, Dijkstra, linked lists, trees, pointers, matrices, sorting,
recursion, polymorphism, strings, containers, ranges, spans, smart pointers,
formatting, filesystem and file streams.

Defects found and corrected during this work:

- vector<bool> debugger printers can return Python booleans rather than gdb.Value;
  the observer now converts synthetic scalar children explicitly.
- A helper header initially referenced a workspace-only include name; it now
  resolves the trusted adjacent C declarations.
- The initial cache test mock did not accept subprocess.run(args=...), and its
  direct-worker setup omitted the bundled runtime DLL directory from PATH. Both
  test-harness errors were corrected. The cache test verifies one compilation
  across two fresh executions with different input and output.
- C++ class declarations can resemble Java; detection now recognizes C++ access
  specifiers and preserves the C++ selection for ambiguous class-only code.

## Local speed measurements

Three cold/warm pairs per execution mode, measured end to end with the same
small standard-input program and a fresh process/input on every execution.
No other test suite was running during the recorded measurements.

| Mode | Cold median | Cached median |
|---|---:|---:|
| Run | 2.189 seconds | 1.303 seconds |
| Visualize | 2.656 seconds | 1.863 seconds |

These measure compilation-cache benefit for this program on this computer.
They are not an app-startup benchmark or a guarantee for large programs.

## Remaining release gates

This is a development preview, not a certified Store update. An installed EXE,
MSIX upgrade, other Windows machines, ARM64, Linux, Docker isolation and public
online hosting have not been verified for this C++ version. No production
deployment or Store submission was made. Full feature boundaries are in
CPP-INTEGRATION.md. Additional third-party libraries and AI training are not
included in this milestone.
