# Spandy Shows 1.4.0 RC3

## Implemented

- Save, Open, export/import and shared links preserve arguments and uploaded input files along with code, language, standard, preset input and selected step. Old records default to empty options. Input validation remains bounded and rejects unsafe filenames and malformed data.
- Browser libraries reject a 31st new program with an explanatory message; existing programs can still be updated. No oldest program is silently discarded.
- Malformed library records and unavailable preference/draft storage cannot prevent the editor from opening. Valid records are retained when other records are invalid.
- The code/output divider supports pointer capture, keyboard arrows, Home and double-click reset, saved width, minimum pane widths and a stacked narrow layout.
- Run output expands naturally in the outer right-panel scroll region. Visualize retains compact output, with explanation and memory before file cards. A Files button jumps to the relevant file section and respects reduced motion.
- Generated text previews retain line numbers and omit the whitespace toggle.
- The example test inventory is generated from the actual example library, including raw source assets, before example verification. There are 47 bundled examples: C++ 13, Python 10, Java 9 and C 15.

## Validation and remaining release gates

See the accompanying RC3 verification report for actual results. Testing on this Windows x64 device cannot establish equal performance on every device. Clean-machine Windows, a real Store MSIX install/update, Windows Application Control policy behaviour and operating-system display scaling still require dedicated verification. Browser viewport checks do not replace OS DPI tests.

The compatibility limits documented in COMPATIBILITY.md remain: optional third-party libraries, GUI windows, arbitrary allocators and concurrency, child-process tracing and unbounded histories are not universally supported. No model training is involved. Native execution uses the bundled compilers and interpreters.

Before a Store submission, install the resulting MSIX on clean Windows 10/11 x64 accounts, verify the four runtimes without developer tools on PATH, test Save/Open/restart/update, file export, repeated interactive sessions, and matrix/pointer replay at 100/125/150/200% scaling. Record device specifications and timings. Treat any failed check as a release blocker rather than describing it as passed.
