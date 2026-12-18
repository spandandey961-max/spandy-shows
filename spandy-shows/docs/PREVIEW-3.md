# Spandy Shows 1.4.5-preview.3

The existing desktop architecture and compiler/debugger workflow are retained. This is a separate preview, with its own application data and no Store submission.

## Changes

- The local service prepares the shipped C/C++ compiler and debugger in a background thread. It uses a fixed internal sample, below-normal process priority, no submitted program, a 20-second per-process deadline, and stops when a user job starts or the app closes.
- Run code omits user debug information. Visualize retains full symbols. Syntax validation, include-aware compilation caching, file handling and heap tracing remain enabled.
- Ordinary C debugging no longer imports the C++ STL printers.
- Java publishes early usable steps and smaller subsequent batches. Python/native publication batches are also smaller.
- The code editor has a native Cut, Copy, Paste and Select All menu. A restricted desktop bridge preserves Monaco selections and undo boundaries. Clipboard reads/writes await the bundled Electron API. Other editable controls retain native editing menus.
- Shared index routes use separate lanes and arrivals. Comparison ports now use separate sides. Obstructed routes consider local clearance before exterior detours. Repeated routes receive separate bend offsets.
- Initial canvas layout and window resizing fit content while the camera is automatic. Explicit panning, zooming or card movement takes control. User placements and the existing Recenter/Reset actions remain available.
- Screen-reader detection is automatic. Arrow updates compare fields directly instead of serializing every route.

## Review of the supplied audit

The audit correctly identified repeated compiler work, absent editor context menus and routing that did not reserve separate paths. Some suggested shortcuts were intentionally excluded. Preprocessing protects cache validity for actual headers and time-sensitive macros. Separate syntax validation protects diagnostics for instrumented source. Those checks remain. The existing cache already uses uncompressed ZIP storage, so the proposed compression change would not help. Claims that particular PCH flags invalidate GCC headers need measured compiler evidence. No security protections were disabled.

## Verification

- Type checking and production build passed.
- 145 frontend tests passed.
- 27 targeted Python tests passed, covering native execution, cache and input.
- All 63 bundled examples passed their expected results, including intentional errors, file handling and input.
- 64 real execution checks passed across all four languages with varied comparison programs and repeated runs.
- 16 expanded programs passed Classic and Canvas checks, including forward/backward replay, red/green state, dragging, resizing and themes. 648 comparison-arrow geometry checks passed.
- Native menu actions were invoked and selection/cut/copy/paste/select-all round trips and undo of cut/paste passed in all four languages.
- Binary search ran twice in each language through the app. Matrix programs also passed in each language at 1280 by 720, with the comparison card inside the visible canvas. An additional path-sampling check confirmed that comparison lines did not cross any matrix numeric cell in these programs.
- During development, tests caught missing native menus on Monaco content and asynchronous clipboard reads. Both were corrected before packaging.
- Initial pytest collection used the embedded interpreter without the project import path. The corrected test launch passed.
- Test automation initially clicked outside visible editor lines after changing large buffers. Explicit visible positions corrected the test.

## Measured times and limits

One tested first binary-search run per language reached initial trace data in Python 0.34s, Java 1.26s, C 0.94s and C++ 1.97s. Repeat initial data arrived in 0.17s, 0.60s, 0.70s and 0.92s respectively. These were app measurements on this Windows PC, with a fresh workspace and previously accessed installed tool files. They are not measurements on a freshly booted clean PC. Timing JSON includes full recording times too.

Java still took about 3.0ÃƒÆ’Ã‚Â¢ÃƒÂ¢Ã¢â‚¬Å¡Ã‚Â¬ÃƒÂ¢Ã¢â€šÂ¬Ã…â€œ3.7s to complete recording although early steps were available sooner. C++ first full recording took about 2.5s. Completely cold disk/tool loading can still be slower, especially if a user requests execution before background preparation has finished.

Dense, arbitrary user layouts can still require crossings or long paths. Curves are attached and routes are spaced more clearly, but this preview does not guarantee zero crossings for every possible graph. Fitting very large diagrams is bounded to preserve the existing zoom limits. Pan/zoom and Recenter remain useful for large programs.

No claim of universal device compatibility, every possible program, or zero remaining bugs is made.

Clipboard behavior was checked against the current [Electron clipboard API](https://www.electronjs.org/docs/latest/api/clipboard).

The final installer exited successfully. All 121 application and support files checked after extraction matched the tested stage. The extracted app passed editing, undo and repeated red/green binary-search checks in Python, Java, C and C++.

Installer SHA-256 is 694150939124126d8e504ff820e69bc2f061f995e4efb08c4f6bbf9b197a3f51.
