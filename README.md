# Spandy Shows

**See Python, Java, C, and C++ execute one step at a time.** Spandy Shows is a Windows learning tool for people who want to understand how code changes variables, objects, and memory as it runs.

[![Preview release](https://img.shields.io/badge/release-v1.5.0--preview.2-orange)](https://github.com/spandandey961-max/spandy-shows/releases/tag/v1.5.0-preview.2)
[![MIT license](https://img.shields.io/github/license/spandandey961-max/spandy-shows)](./LICENSE)
[![Windows 10/11](https://img.shields.io/badge/platform-Windows%2010%20%2F%2011-blue)](https://apps.microsoft.com/detail/9N4LS5PXGQKQ)
[![Source validation](https://github.com/spandandey961-max/spandy-shows/actions/workflows/windows-release.yml/badge.svg?branch=main)](https://github.com/spandandey961-max/spandy-shows/actions/workflows/windows-release.yml)

## Get Spandy Shows

**[Download from Microsoft Store](https://apps.microsoft.com/detail/9N4LS5PXGQKQ)** · [Get the current source and release notes](https://github.com/spandandey961-max/spandy-shows/releases/tag/v1.5.0-preview.2)

The Store link always opens Microsoft's listing. The 1.5.0.0 x64 package is a submission candidate; Store availability depends on Microsoft's certification and publication.

![Spandy Shows live comparison view](./assets/readme/live-comparison.png)

*Live comparison example: the canvas highlights the values being compared and shows the result for the current step.*

## What it does

Spandy Shows makes execution state visible while learners step through real programs. Run a snippet, pause on each statement, and inspect variables, arrays, objects, references, and output without leaving the editor.

- Run Python, Java, C, and C++ with interactive input.
- Step, replay, and inspect local variables, call frames, arrays, objects, and pointer/reference relationships.
- Compare operands in context, including the current element when an array value is involved.
- Switch between Classic view and a pannable, zoomable Canvas with movable cards and connected curved arrows.
- Use syntax highlighting, indentation, autocomplete, undo/redo, examples, local program storage, and generated files.

## Quick start

### For learners

1. Install Spandy Shows from the [Microsoft Store](https://apps.microsoft.com/detail/9N4LS5PXGQKQ).
2. Choose Python, Java, C, or C++, enter a program, and select **Visualize**.
3. Step through execution and inspect the state. See [known limits](./spandy-shows/docs/COMPATIBILITY.md).

### For developers

Requirements: Windows 10/11 x64, Node.js 24+, pnpm 11.25.0, and Python 3.12. From a checkout:

```powershell
cd spandy-shows
pnpm install --frozen-lockfile
pnpm test
pnpm run build
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.lock.txt
python scripts/fetch_toolchains.py
.\launch.ps1 -TrustedLocal
```

See the [developer guide](./spandy-shows/README.md), [desktop build guide](./spandy-shows/docs/BUILD-DESKTOP.md), and [Windows publishing guide](./spandy-shows/docs/WINDOWS-PUBLISHING.md).

## How it is built

```mermaid
flowchart LR
  A[React and Monaco editor] --> B[Electron desktop shell]
  B --> C[Python FastAPI execution service]
  C --> D[CPython tracing]
  C --> E[Java JDI tracing]
  C --> F[GDB observation for C and C++]
  D --> G[Step replay and Canvas]
  E --> G
  F --> G
```

The editor and playback UI are React/TypeScript. Electron hosts the Windows desktop app and local service. The backend records runtime state using language-specific tools rather than guessing state from source text. Local execution keeps programs on the device; programs run with the signed-in Windows user's permissions, so run only code you trust.

**Trade-off:** bundling the local runtimes keeps the app usable offline but makes the Store submission package larger. The current 1.5.0.0 x64 candidate is **489.77 MiB**; its SHA-256 and package checks are documented in the [release verification](./store-submission/RELEASE-VERIFICATION.md). No smaller-size or sub-millisecond performance claim is made without a reproducible benchmark.

## Compatibility and limits

The current desktop package targets Windows 10 (version 2004 or later) and Windows 11 on x64. Visualization has bounded inspection and replay limits; external libraries and GUI applications are not all bundled. See [compatibility notes](./spandy-shows/docs/COMPATIBILITY.md) and [support guidance](./spandy-shows/docs/SUPPORT.md).

## Roadmap

Near-term project priorities are broader automated backend/compiler coverage, accessibility checks, and more short in-app demonstrations. Track or suggest work through [GitHub Issues](https://github.com/spandandey961-max/spandy-shows/issues).

## Security and contribution

Programs execute locally with your Windows permissions. Do not run code you do not trust. See [security guidance](./SECURITY.md) and [contribution instructions](./CONTRIBUTING.md). The project is licensed under the [MIT License](./LICENSE); bundled components are listed in [third-party notices](./spandy-shows/THIRD-PARTY-NOTICES.txt).

## Release and verification

The latest source snapshot is **1.5.0-preview.2**. The Store package candidate is **1.5.0.0 x64** and remains subject to Microsoft certification. Read the [release notes](./spandy-shows/docs/RELEASES.md), [preview verification](./spandy-shows/docs/CLEANUP-PREVIEW-2.md), and [Store package report](./store-submission/RELEASE-VERIFICATION.md).

