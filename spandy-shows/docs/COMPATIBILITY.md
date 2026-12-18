# Compatibility in 1.4.5

Spandy Shows executes real programs and records bounded runtime observations.
It does not train an AI model or infer values that the runtime did not report.

| Area | Available | Limits |
| --- | --- | --- |
| C | GNU C17, compiler diagnostics, conversion/EOF results, live input, arguments, uploaded source/headers, observed heap allocations, pointer offsets, nested/runtime-sized arrays, bitfields and bounded flexible arrays. | Arbitrary macro/library/function-pointer calls are not all instrumented. Initialization and pointer provenance can be unknown; unions do not reveal the active member reliably. |
| C++ | Separate C++ tab, G++, C++17/20/23 options, live streams and EOF, arguments/files, STL debugger printers and observed new/delete allocations. Curated examples include lists, trees, heaps, BFS, Dijkstra, knapsack and sliding windows. | Compiler support varies by standard/library. Container and heap displays are bounded. Custom allocators, arbitrary library internals, concurrent ordering and every storage lifetime cannot be reconstructed. |
| Python | Runs as __main__, live input and EOF, arguments/files, standard-library collection inspectors, user-thread stacks and bounded recursion display. | Subprocess frames are not recorded; dynamic source has no separate editor. Optional packages must be installed in a compatible runtime. Custom properties and representation methods are excluded from inspection. |
| Java | Bundled JDK 21, ordinary and supported instance/compact main methods, live input/EOF, arguments, uploaded Java/JAR files, thread-aware JDI and bounded collection inspectors. | System.console() needs a terminal. Child JVMs and native calls are not stepped through. Debugger loops and very deep recursion can be much slower than Run. |
| Editor | Per-language drafts and undo models, syntax colors, indentation, bracket closing, Run/Visualize, examples, local saved programs and export. | Browsing examples preserves code; selecting one replaces that language's current document. Browser storage quotas still apply. Save or export important programs. |
| User files | Relative names such as student.txt use a fresh files directory. Collected outputs have text/image previews and Save As. Desktop copies outputs into a unique Documents/Spandy Shows/Files folder per run. | Eight files and 256 KiB combined collection limit; subdirectories and oversized files are not generally exported. Later runs are isolated: upload an earlier output to read it. |
| File replay | All four languages show bounded disk-visible file snapshots, including legacy files/ names. Supported direct C stdio calls expose filename, mode, cursor, open state and last operation. | Sixteen simultaneous tracked C stream handles, with closed slots reused; snapshots show at most eight files and 8 KiB per file. Internal buffers are not reconstructed and the visualizer does not force a flush. C++ fstream internals are not presented as C FILE metadata. |

Run and Visualize show up to 64 KiB per stream on the final step. Intermediate
snapshots retain up to 8 KiB per stream. The 20,000-step, 64 MiB trace and execution
time limits still apply. Browser text previews are limited to 32 KiB per file.
Desktop execution is for trusted code and is not an operating-system sandbox.
Docker execution has separate isolation/resource restrictions.

Native C/C++ programs compiled on-device can be blocked by Windows Application
Control, including Smart App Control. The app reports known policy failures
promptly; it cannot grant an exception or alter the policy. A Store-signed outer
package does not automatically sign the user's newly compiled executables.

Graphical windows, every third-party library, every operating system, arbitrary
program size and every concurrency order are not supported or tested universally.
The release verification report records the specific checks performed. A Store
release still needs actual MSIX, clean-machine and certification checks.
