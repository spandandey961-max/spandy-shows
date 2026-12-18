# C++ integration development preview

The current source version is 1.4.0-preview.2. See
[the polish verification](CPP-POLISH-VERIFICATION.md) for the POSIX cache fix,
expanded detection, C++17/20/23 selector, 13 examples, 2,048 allocation slots,
default desktop PCH generation and packaging guards. The coverage below
describes the foundation; the latest report records additional verified scope.

This source copy extends Spandy Shows 1.3.3. The installed application, published
Store package, and existing release toolkit are separate and have not been replaced.

## Included

- C++ language tab, `.cpp` filename, examples, language detection and editor colors.
- API, source exports, saved programs, shares and desktop drafts accept `cpp`.
- Existing `language=c, nativeMode=cpp` requests migrate to C++ on validation.
- Real G++ compilation in C++20 mode; existing input files and helper sources.
- Interactive standard stream extraction, getline, EOF, invalid stream state,
  repeated runs, and mapped qualified C-library input calls.
- Original source syntax validation runs before helper injection, so injected
  includes cannot conceal missing user headers.
- Trusted bundled libstdc++ debugger printers provide bounded container views;
  strings expose individual character cells. Raw arrays and existing pointer
  diagrams use the existing memory renderer.
- G++ link wrappers observe standard new/delete allocation calls during Visualize
  and delegate allocations to the original runtime. These support displayed heap
  nodes and links without replacing allocation behavior in Run mode.
- Shared matrix access explanations and arrows; simple C++ range loops.
- Bounded compilation artifact cache. Every click still executes a fresh process
  with its current input and files. Runtime results are not cached.

## Deliberate boundaries

The supported distribution target for this preview is Windows x64 with the
existing bundled GCC/G++/GDB toolchain. Linux printer paths and LP64 linker
wrappers are prepared but have not been verified on Linux. macOS, ARM64, Docker,
public online execution and an installed C++ MSIX release remain unverified.

Live input mapping covers explicit std::cin and conservatively recognized
unqualified cin imports, plus qualified std::scanf/fgets and related calls.
Macros redefining reader names and shadowed unqualified names are left intact.
Custom stream buffers, input from helper translation units, wide input streams,
raw OS reads, and unqualified C-library readers require additional work. Preset
input remains available. Mapping limitations must not be advertised as complete
interactive support for arbitrary C++ programs.

The memory view is bounded by existing trace/object/depth limits. Custom
allocators, allocation inside precompiled libraries, custom operator new/delete,
placement new, and concurrent allocation ordering are not comprehensively
tracked. A last observation after completion is not proof that storage is live.
Library printer availability is tied to the selected compiler distribution.

Expression arrows resolve supported simple source operands from runtime
snapshots. Arbitrary overloaded expressions, macros, side-effecting subscripts,
and iterator provenance are not fully traced. Unavailable observations are not
replaced with invented values.

This preview does not add a public hosting service, an AI tutor, model training,
every third-party library, full IDE language servers, or unrestricted graphical
applications. These remain separate roadmap stages. No production account or
Store configuration has been changed.

## Verification

`tests/test_cpp.py` runs real Run/Visualize cases for sorting, maps, unordered
collections, adapters, lists/deques, matrices, pointers, smart pointers, utility
types, ranges, files, exceptions, recursion, polymorphism, binary search, BFS,
dynamic programming, linked lists, trees, Dijkstra, numeric types, spans,
formatting, filesystem, and templated lambdas. It also checks live input, EOF,
fresh runs, source mapping, heap nodes, string cells and compilation cache reuse.

`scripts/verify_cpp_arrows.mjs` checks a JSON fixture containing actual runtime
traces: all eight multiplication operations in a 2x2 product must identify both
source cells and the destination. Range iteration must distinguish duplicate
values at different positions.

Run the existing language, API, frontend and build checks in addition to the
C++ suite. Record exact commands and results outside the shipped source, and
verify installed packages before a Store release. Passing these cases is not
proof of correctness for every possible C++ program.
