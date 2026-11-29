## Toggle Wars — Flagsmith Experimentation (Track 01)

**[Watch the 2:49 demo on YouTube](https://youtu.be/zJAuWfZhu_U).** Submitted to Track 01 on November 29, 2026, at 7:32 PM IST.

**Spandy Shows helps learners inspect real Python, Java and C execution one step at a time.** The compiler, visualizer and branding predate Toggle Wars. Built specifically for this submission: Flagsmith Experimentation integration, the `trace_exploration_prompt` A/B test, anonymous identity/exposure/conversion wiring, a **New Visitor** demo button, offline fallback, and a guarded synthetic traffic script with saved Cloud evidence. [Experiment method and audit](spandy-shows/hackathon/README.md).

**Hypothesis:** showing a short trace exploration prompt increases the proportion of opted-in visitors who complete qualifying manual trace exploration compared with the original Spandy Shows interface. Completion is an early engagement proxy: manually visit at least three distinct execution steps in a trace containing at least four steps, once per execution, with the occurrence metric counting identities that convert at least once. Returning visitors are eligible; this is not restricted to first-time learners. It does not mean reaching the final step or demonstrating comprehension. Autoplay and repeated visits do not qualify.

**Flagsmith setup:** Spandy Labs → Spandy Shows → **Development**, experiment 2877, 100% eligible enrollment split **50/50**. Flag `trace_exploration_prompt` serves `control` (original UI) or `guided_prompt` (the same UI plus a short exploration prompt). Primary metric **Trace explored**, aggregation **occurrence**, direction **up**, event **`trace_explored`**. Every browser keeps a local anonymous UUID; `await identify(visitorId)` completes before `getExperimentFlag` records exposure, and conversion uses the same SDK identity. Participation is optional. With no key, no consent or unavailable Flagsmith, the original local app remains usable. **Flagsmith Production is untouched.**

### Verified synthetic results — 29 November 2026

**350 simulated users / 510 delivered events** (350 exposures + 160 conversions), all counted by the separate synthetic warehouse:

| Variant | Conversions / exposures | Conversion rate |
|---|---:|---:|
| Original (`control`) | **71/178** | **39.89%** |
| Exploration prompt (`guided_prompt`) | **89/172** | **51.74%** |

Flagsmith reports **97.37% Bayesian probability of beating control**, relative lift **29.72%**, and a 95% interval of **−0.32% to +59.77%**. The interval includes zero. The dashboard rounds probability to 97%; the precise value is in the [raw Cloud result](spandy-shows/hackathon/synthetic-350-results.json).

**Transparency:** these conversion rates came from scripted/synthetic traffic to validate the full Flagsmith Experimentation pipeline within the four-day hackathon window (November 26–29). The script prescribes 35% control and 55% prompt conversion probabilities. This demonstrates assignment, exposure, conversion, delivery and analysis; it is **not real-user proof** of engagement or learning improvement. [Track 01 explicitly permits simulated traffic](https://www.wemakedevs.org/hackathons/flagsmith#tracks). We retained the earlier independent inconclusive test in the evidence and made no Production rollout decision.

[View synthetic experiment 2958](https://app.flagsmith.com/project/56011/environment/LTGfm9SZwbqKowYKif6PPm/experiments/2958) (Flagsmith account access required). Development's separate results do not include this scripted traffic.

![Flagsmith synthetic experiment 2958: 350 users, 178/172 exposures and 39.9%/51.7% conversion rates](docs/flagsmith-results.png)

*SIMULATED results captured directly from Flagsmith Cloud. The dashboard's suggested rollout concerns this artificial scenario; it is not evidence for a real-user rollout.*

### Quick start and verification (Windows PowerShell)

Requirements: Python 3.12, Node 24+, pnpm, and internet for optional Flagsmith Cloud. From the repository root:

```powershell
cd spandy-shows
python scripts/fetch_toolchains.py
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.lock.txt
pnpm install --frozen-lockfile
# Public Development client-side key only; this local file is ignored by Git.
Set-Content .env.local 'VITE_FLAGSMITH_ENVIRONMENT_KEY=LAfGMmBsNLLw6J94dhjg95'
pnpm run build
.\launch.ps1 -TrustedLocal
```

Open http://127.0.0.1:8000/, click **Join experiment**, then **Visualize** and manually visit three distinct steps. Trusted local execution is for your own code. **New Visitor** renews the UUID and reloads flags; assignment may repeat. For repeated video demonstrations, build using the Simulation key `LTGfm9SZwbqKowYKif6PPm` instead of the Development key so demo identities remain separate from real participants.

In another terminal, from `spandy-shows`:

```powershell
pnpm run build
node --experimental-strip-types --test tests/*.test.ts tests/netlify.test.mjs
.\.venv\Scripts\python.exe -m pytest tests/test_python.py tests/test_checkpoint.py tests/test_api.py tests/test_interactive.py -q
# CLI v2+; sign in locally. Never put CLI credentials into this repo.
flagsmith login
node scripts/check-experiment.mjs LAfGMmBsNLLw6J94dhjg95 2877
node scripts/results-summary.mjs
# Sends traffic only to synthetic experiment 2958; refuses to resend this completed batch.
node scripts/simulate-traffic.mjs
```

The simulation is already complete. Its rerun refusal protects the evidence; inspect the [350-UUID ledger](spandy-shows/hackathon/synthetic-350-traffic.json) and raw results instead of resending visitors. A future batch requires a fresh isolated experiment. See [submission answers](spandy-shows/hackathon/SUBMISSION.md) and [verification record](spandy-shows/hackathon/VERIFICATION.md). The demo video is linked above; the Track 01 submission is filed.

# Spandy Shows

**See your code, step by step.**

An offline Windows desktop compiler and code execution visualizer for Python, Java and C.

## Download for Windows

### [Download Spandy Shows 1.3.0-preview.7 for Windows x64](https://github.com/spandandey961-max/spandy-shows/releases/download/v1.3.0-preview.7/Spandy-Shows-1.3.0-preview.7-Setup-Fixed-CI-Windows-x64.exe)

[View all release files and notes](https://github.com/spandandey961-max/spandy-shows/releases/tag/v1.3.0-preview.7)

For Windows 10 and 11 on Intel or AMD x64 PCs. The installer is about 671 MiB and includes Python, Java and C.

1. Download the Windows x64 installer above.
2. Open **Downloads** and double-click **Spandy-Shows-1.3.0-preview.7-Setup-Fixed-CI-Windows-x64.exe**.
3. Press the Windows key, type **Spandy Shows**, and open the app.

**Windows security notice:** This preview installer is unsigned. “Spandan” is a publisher display label, not a verified digital signature. SmartScreen may warn and Smart App Control may block it. Keep those protections enabled; do not disable them to install this preview.

## What it does

- Run Python, Java and C programs locally with interactive input.
- Visualize recorded execution with step controls and playback.
- Inspect variables, function frames, supported objects and pointer connections.
- Explore indexed 1D, 2D and 3D arrays.
- Edit with syntax highlighting, undo/redo, bracket matching and automatic indentation.
- Save, name, search and reopen programs locally.

Programs and settings are stored on your device under `%LOCALAPPDATA%\Spandy Shows`. The bundled compilers run on your PC; no cloud execution account is required. Only run code you trust. Programs run with your Windows user's permissions.

## Source code and development

- [Full source ZIP](https://github.com/spandandey961-max/spandy-shows/releases/download/v1.3.0-preview.7/Spandy-Shows-1.3.0-preview.7-Full-Source.zip)
- [Browse the source on GitHub](./spandy-shows/)
- [Windows publishing and Store preparation guide](./spandy-shows/docs/WINDOWS-PUBLISHING.md)
- [Store submission materials](./store-submission/)
- [MIT license](./LICENSE)

The interface uses React, TypeScript, CSS and Monaco Editor. FastAPI manages execution. CPython tracing, Java JDI and GDB collect execution states; Electron provides the desktop window, and SQLite stores local programs. No custom AI model is used.

## Preview 7 highlights

- Installer recovery for incomplete older installations.
- Fresh interactive input on repeated runs.
- Faster C compilation reuse and C visualization.
- Editor undo/redo and improved typing behavior.
- Updated Java compatibility and collection displays.

Visualization has recording limits and deep recursion can remain slow. Some advanced language features, graphical programs and third-party libraries are unsupported.

## Verify your download

The [preview.7 SHA-256 checksums](./Spandy-Shows-1.3.0-preview.7-SHA256SUMS.txt) match the installer and source ZIP linked above. In PowerShell, run:

```powershell
Get-FileHash .\Spandy-Shows-1.3.0-preview.7-Setup-Fixed-CI-Windows-x64.exe -Algorithm SHA256
```

The installer was built and checked by [GitHub Actions](https://github.com/spandandey961-max/spandy-shows/actions/runs/45135280941), including installation and removal checks on its Windows runner.

## Microsoft Store status

This repository includes draft listing and packaging materials. Spandy Shows is **not yet available in the Microsoft Store**. A valid Partner Center product identity, final package, privacy-policy review, certification checks and Microsoft's approval are still required. See the [Store preparation guide](./spandy-shows/docs/WINDOWS-PUBLISHING.md).
