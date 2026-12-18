# Spandy Shows

**Writing code is easy. Understanding it shouldn't be hard.**

Run and explore **Python, Java, C and C++** on Windows. Spandy Shows combines a code editor, local compilers and step-by-step runtime visualization.

## Download

- **Microsoft Store:** [Get Spandy Shows](https://apps.microsoft.com/detail/9N4LS5PXGQKQ) — the Store serves the latest version Microsoft has published. The 1.5.0.0 update is the current Store package candidate; availability depends on Microsoft certification and publication.
- **Full source code:** [Download the latest source ZIP](https://github.com/spandandey961-max/spandy-shows/archive/refs/heads/main.zip) · [Browse the source folder](./spandy-shows/)
- [Release and verification details](./store-submission/RELEASE-VERIFICATION.md) · [Report an issue](https://github.com/spandandey961-max/spandy-shows/issues) · [MIT license](./LICENSE)

## Current source: 1.5.0-preview.2

The repository contains the complete current application source for Python, Java, C and C++. This update includes editor cursor and undo stability, curated autocomplete improvements, comparison expression fixes, smoother bounded Canvas scrolling and zoom, and persistent C/C++ compiler-cache metadata. Existing app features and Electron packaging are retained. See the [preview change and test record](./spandy-shows/docs/CLEANUP-PREVIEW-2.md) and the [full source verification report](./spandy-shows/VERIFICATION.md).

The associated **1.5.0.0 x64 MSIX** is a 489.77 MiB Store submission package. Its SHA-256 is recorded in [release verification](./store-submission/RELEASE-VERIFICATION.md). It was locally validated and exercised in all four languages. Microsoft certification, Store signing and a Store-signed clean-device upgrade test are not claimed. The Microsoft Store URL above is the enduring product link; until the update is published, it continues to offer Microsoft's currently released version.

## Features

- Run Python, Java, C and C++ locally, including interactive input and EOF.
- Replay execution with variables, call frames, supported objects, arrays and pointer/reference connections.
- Use Classic view or a Canvas with movable cards, curved arrows, bounded pan and zoom, recenter and layout reset.
- Edit with syntax highlighting, indentation, autocomplete, bracket completion and undo/redo.
- Keep separate language drafts, save named programs locally and inspect generated files.

Programs execute with your Windows user's permissions. Run code you trust. Visualization and object previews have documented bounds; not every external library or GUI application is bundled. See [compatibility and limits](./spandy-shows/docs/COMPATIBILITY.md).

## Build from source

The app uses React, TypeScript, Monaco Editor, Electron and a Python/FastAPI backend. Runtime states come from CPython tracing, Java JDI and GDB for C/C++; no custom trained AI model is required.

On Windows, install Node 24+, pnpm 11 and Python 3.12, then:

```powershell
cd spandy-shows
pnpm install --frozen-lockfile
pnpm run build
pnpm test
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.lock.txt
python scripts/fetch_toolchains.py
.\launch.ps1 -TrustedLocal
```

See the [developer README](./spandy-shows/README.md), [desktop build guide](./spandy-shows/docs/BUILD-DESKTOP.md), and [Windows publishing guide](./spandy-shows/docs/WINDOWS-PUBLISHING.md).
