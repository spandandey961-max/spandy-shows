## Toggle Wars — Flagsmith Experimentation (Track 01)

**[Watch the 2:49 demo on YouTube](https://youtu.be/zJAuWfZhu_U).** Submitted to Track 01 on November 29, 2026, at 7:32 PM IST.

**Spandy Shows helps learners inspect real Python, Java and C execution one step at a time.** The compiler, visualizer and branding predate Toggle Wars. Built specifically for this submission: Flagsmith Experimentation integration, the `trace_exploration_prompt` A/B test, anonymous identity/exposure/conversion wiring, a **New Visitor** demo button, offline fallback, and a guarded synthetic traffic script with saved Cloud evidence. [Experiment method and audit](hackathon/README.md).

**Hypothesis:** showing a short trace exploration prompt increases the proportion of opted-in visitors who complete qualifying manual trace exploration compared with the original Spandy Shows interface. Completion is an early engagement proxy: manually visit at least three distinct execution steps in a trace containing at least four steps, once per execution, with the occurrence metric counting identities that convert at least once. Returning visitors are eligible; this is not restricted to first-time learners. It does not mean reaching the final step or demonstrating comprehension. Autoplay and repeated visits do not qualify.

**Flagsmith setup:** Spandy Labs → Spandy Shows → **Development**, experiment 2877, 100% eligible enrollment split **50/50**. Flag `trace_exploration_prompt` serves `control` (original UI) or `guided_prompt` (the same UI plus a short exploration prompt). Primary metric **Trace explored**, aggregation **occurrence**, direction **up**, event **`trace_explored`**. Every browser keeps a local anonymous UUID; `await identify(visitorId)` completes before `getExperimentFlag` records exposure, and conversion uses the same SDK identity. Participation is optional. With no key, no consent or unavailable Flagsmith, the original local app remains usable. **Flagsmith Production is untouched.**

### Verified synthetic results — 29 November 2026

**350 simulated users / 510 delivered events** (350 exposures + 160 conversions), all counted by the separate synthetic warehouse:

| Variant | Conversions / exposures | Conversion rate |
|---|---:|---:|
| Original (`control`) | **71/178** | **39.89%** |
| Exploration prompt (`guided_prompt`) | **89/172** | **51.74%** |

Flagsmith reports **97.37% Bayesian probability of beating control**, relative lift **29.72%**, and a 95% interval of **−0.32% to +59.77%**. The interval includes zero. The dashboard rounds probability to 97%; the precise value is in the [raw Cloud result](hackathon/synthetic-350-results.json).

**Transparency:** these conversion rates came from scripted/synthetic traffic to validate the full Flagsmith Experimentation pipeline within the four-day hackathon window (November 26–29). The script prescribes 35% control and 55% prompt conversion probabilities. This demonstrates assignment, exposure, conversion, delivery and analysis; it is **not real-user proof** of engagement or learning improvement. [Track 01 explicitly permits simulated traffic](https://www.wemakedevs.org/hackathons/flagsmith#tracks). We retained the earlier independent inconclusive test in the evidence and made no Production rollout decision.

[View synthetic experiment 2958](https://app.flagsmith.com/project/56011/environment/LTGfm9SZwbqKowYKif6PPm/experiments/2958) (Flagsmith account access required). Development's separate results do not include this scripted traffic.

![Flagsmith synthetic experiment 2958: 350 users, 178/172 exposures and 39.9%/51.7% conversion rates](../docs/flagsmith-results.png)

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

The simulation is already complete. Its rerun refusal protects the evidence; inspect the [350-UUID ledger](hackathon/synthetic-350-traffic.json) and raw results instead of resending visitors. A future batch requires a fresh isolated experiment. See [submission answers](hackathon/SUBMISSION.md) and [verification record](hackathon/VERIFICATION.md). The demo video is linked above; the Track 01 submission is filed.

# Spandy Shows

Current source edition **1.3.0-preview.7**, prepared 23 November 2026. Publisher **Spandan**.

This edition restores syntax colors on the first editor opened, enables matching brackets and quotes, and uses four-space indentation with language-aware block indentation. The desktop draft is read once at startup to reduce typing overhead. It also includes the Java compilation cache and incremental live replay improvements. See [current release notes](docs/RELEASES.md).

The full source archive contains the React/TypeScript frontend in `src/`, Python service and C/Java tracing code in `backend/`, Electron window and installer code in `desktop/`, original assets in `public/`, and build scripts and tests. Start with the development instructions below or [desktop build instructions](docs/BUILD-DESKTOP.md). Source dependencies and upstream runtimes are installed during setup. Installed programs and personal drafts stay in the device data folder.

**See your code, step by step.**

A responsive compiler and learning workspace for real Python, Java and C execution. Run code for complete output, or Visualize for reversible trace playback. Includes Monaco, real program input, optional object/reference diagrams, examples, errors, keyboard controls, copy/download code, full-page themes, browser-local saving and server-persisted share links.

The original Spandy Shows source code and project documentation are available under the [MIT License](LICENSE). Bundled third-party components keep their own licenses and notices.

For the current preview's compiler and visualizer coverage, see [DSA compatibility](docs/COMPATIBILITY.md).

## Open the working local website

For an **extract-and-run Windows edition**, use the separate `Spandy-Shows-Portable-Windows-x64.zip` package. Extract the entire ZIP and double-click **Start Spandy Shows.exe**. It includes its own Python/dependencies, JDK and GCC/GDB, opens the default browser, and needs no runtime installation, Node.js, administrator setup or PATH changes. **Stop Spandy Shows.exe** shuts down that copy. Existing starter examples, the supplied logo, live input and visualization are included. This package targets Windows 10/11 on Intel/AMD 64-bit computers; the source ZIP still uses the setup instructions below. The portable launcher/configuration source is in `portable/` and the assembly script is `scripts/build_portable.py`.

On the computer where this project was built, the working production build is at **http://127.0.0.1:8000/** while its services are running. The production browser build is in `dist/`. To launch that build later:

```powershell
cd <path-to-spandy-shows>
.\launch.ps1 -TrustedLocal
```

Open **http://127.0.0.1:8000/**. This uses the installed project environment and the paths in `runtime.local.json`. Trusted-local mode is for your own code; it does not isolate malicious programs. It binds to loopback. No public execution deployment has been made.

For Netlify hosting, see the [Netlify setup guide](docs/NETLIFY.md). The configuration is prepared, but deployment remains pending until a suitable hosted execution backend is available. The Netlify build requires that backend's HTTPS origin so a disconnected compiler cannot be published accidentally.

For Windows desktop packaging and publishing steps, see [Windows publishing](docs/WINDOWS-PUBLISHING.md). The current packaging script can build a Store package after you reserve the app identity in Partner Center.

On the build computer, the Windows task **Spandy Shows Local Server** starts the private service at sign-in using windowless Python at normal priority, with failure retries. Its entry point is `scripts/serve_local.py --trusted-local`; startup logs are in `.runtime/server.log` and unexpected job errors in `.runtime/service.log`. This task is machine-specific and is not installed by extracting the source archive. Your computer must remain awake and signed in. Manage or disable it through Windows Task Scheduler.

## Reproducible setup on another computer

Prerequisites: CPython 3.12, Node 24 (at least 24.19), pnpm 11.25.0. Real Java requires a JDK 21 with `java` and `javac`. Real C requires GCC (C17 support) and GDB with MI support. Engines may be on PATH or specified in the ignored `runtime.local.json` file. Windows users can download the verified portable toolchains into this project:

```powershell
python scripts/fetch_toolchains.py
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.lock.txt
pnpm install --frozen-lockfile
pnpm run build
.\launch.ps1 -TrustedLocal
```

On Linux/macOS:

```sh
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.lock.txt
pnpm install --frozen-lockfile
pnpm run build
sh launch.sh --trusted-local
```

Portable Windows toolchains are not included in the source archive; the setup script downloads the locked release assets and checks their recorded SHA-256 hashes. They remain project-local and do not change system PATH.

For development, run FastAPI on port 8000 and `pnpm dev` in a separate terminal. Vite proxies `/api` to FastAPI. The built application is served by FastAPI when `dist/` exists.

## Docker Compose development isolation

Docker Engine or Docker Desktop is required. This path was packaged but could not be run on the build computer, which has no Docker runtime. It is **not a public production security boundary**.

1. Copy `compose.env.example` to `.env`, set a local database password and `SPANDY_JOB_HOST_ROOT` to an absolute existing directory on the Docker host.
2. `docker compose --profile build build worker-image`
3. `docker compose up --build api postgres`
4. Open http://127.0.0.1:8000/.

The API uses PostgreSQL; each compilation/execution job runs in a fresh container with no network, an unprivileged UID, read-only root, restricted capabilities, and CPU/memory/process/file/wall/output limits. C adds SYS_PTRACE for GDB. AddressSanitizer and UBSan are enabled for container C jobs; leak checking is disabled under ptrace. Windows trusted-local C tracing has no sanitizer coverage.

The Compose API accesses the Docker socket to create per-job containers. This is a powerful orchestration privilege and is intended only for private local development. Do not expose this Compose service on a public network. Production requires a separate authenticated worker broker and hardened sandbox/microVM infrastructure. See [deployment instructions](docs/DEPLOYMENT.md).

## Program input

Run and input submission are locked immediately while a request is in flight, so repeated clicks or Enter events cannot start a second job or submit the same response twice. Distinctive Java, C and Python declarations are detected before execution; for example, pasting a Java class while Python is selected switches to the Java compiler without altering the source. Selecting the matching language tab also retains that pasted source.

The **Java utility — one choice** example is a corrected version of the supplied nine-operation menu: it prints its menu once, performs the selected operation, closes Scanner and finishes. Open `/?example=utility-once&language=java`, or download `public/examples/java-utility-once.java` and save it as `Main.java`. Its original outer `do…while (choice != 0)` repeated the menu intentionally; normal program loops remain unchanged in the compiler. Each new Run click starts a fresh execution, while input continues the current process.

Select **Visualize** or **Run code** without entering input in advance. Output appears as the program runs. **Program input** appears below Output only when the real runtime needs another response, with the source line and an integer, number, character or text hint. Enter one response, then press **Enter** or **Continue**. The same process resumes until its next input read. The Java pattern example prints its menu, waits at `next().charAt(0)`, then prints the terms prompt and waits at `nextInt()`. Invalid integer input raises the actual JVM `InputMismatchException`; CPython conversions raise their actual exceptions. No substitute values are generated.

While Visualize waits, you can replay the recorded prefix with the arrows or timeline. **Go to input line** returns to the current read and enables the input field. Earlier snapshots remain immutable. Each step has a source highlight, explanation, variable values and an old → new list when values change. Completion keeps the full output; rewind to inspect the recorded execution. Submitted input is displayed in blue, separately from the runtime's cumulative stdout. Run code keeps the same interactive input flow without recording a trace.

C `scanf`/`fscanf`/`vscanf`/`vfscanf`, `getchar`/`fgetc`/`getc` and `fgets` stdin calls use the actual libc readers on a blocking pipe. Multiple conversions can wait for further responses inside the same original scanf call. Buffered input, including the newline left by scanf, retains normal C semantics. Invalid/failed reads stop before unread destinations are used; direct destinations remain labeled **awaiting input** until the real read succeeds. C programs intentionally handling failed reads or EOF, indirect/custom readers, Python unbounded `stdin.read()` and raw Java `System.in` EOF workflows are outside this interface. Type labels are hints derived from the read statement; runtime conversion rules are authoritative (for example, Java `next().charAt(0)` takes the first character of a token).

The API preserves backward compatibility: jobs default to pre-supplied `stdin`; browser jobs use `interactive: true`. Saved/shared input is a transcript for reference and is never silently fed to a new interactive run. Total input is bounded to 4 KB and 128 responses. Waiting suspends the active execution timer, with a three-minute idle limit per response.

## Scope and limits

**Run code** executes to completion without recording intermediate snapshots. Long loops are not subject to the visualizer's 20,000-step cap. Both modes support the installed standard libraries. Python supports imports, builtins, user functions/classes, generators and async functions; generator/async suspension and resumption are labeled in playback. Java uses the declared public class name for the source file and discovers the class containing static main; package declarations and helper classes in the same source file work in both modes. C links libm for math calls. Third-party Python packages, external Java JARs and extra native libraries require installation/configuration; the app does not include every package ever published. See [language support](docs/SUPPORT.md). Native Run code uses real GCC/javac output and does not inspect frames or objects. **Visualize** records states for variable inspection, source highlighting and playback. Visualize publishes its first real state as soon as the debugger reaches user code. It stays paused on that state while the remaining trace is prepared; only your playback controls advance the display. Output is the selected step’s output, with live prompts shown at actual reads. All resource and supported-program boundaries still apply.

The workspace fits the viewport, with playback controls anchored at the bottom. They remain visible before execution and in compiler mode, disabled until a replayable visualization is available. Stepping, code highlighting, input, errors and variable changes never move the bar. On laptops the editor fills its panel and the wider output panel scrolls independently. On phones and tablets the stacked code and output scroll above the same persistent controls, with no panel-switching tabs.

Output has a simple heading and preserves every printed row within the scrolling execution details. Whitespace is preserved. Wide banners scale to fit the available width, down to an 8px monospaced font; unusually wide lines retain horizontal scrolling rather than corrupting their layout. Objects & memory starts closed. Its header button appears only when the current state contains actual relevant object records; programs without objects have no empty memory panel. Java's unused empty startup argument array is hidden in the presentation, while the raw trace stays unchanged and explicitly used arguments/user arrays remain visible. Variables remain visible during visualization.

Use **Copy code** to copy the full editor source, or the download button to save the language's source file. **Ctrl / Command + Enter** runs from the editor; **Ctrl / Command + Shift + Enter** visualizes. Outside typing fields, **Left / Right** steps, **Home / End** or **Ctrl / Command + Left / Right** jumps to first/last, and **Space** plays or pauses. Theme switching covers the entire page, editor, diagrams, inputs and dialogs. The supplied gold Spandy Shows logo is preserved in `public/spandy-shows-icon.png` for the header, favicon and touch icon; the supplied full wordmark is `public/spandy-shows-logo.png` and is referenced in social metadata.

See [language support](docs/SUPPORT.md) for the exact constructs, timing convention and known limitations. Java uses `public class Main` and `public static void main(String[] args)`. C has debugger-visible local values whose initialization status is unknown unless separately instrumented. Pointers connect to displayed symbols, fields, rows and individual array elements; arbitrary pointers are not dereferenced. Dynamic allocation/freed/out-of-bounds state is not inferred.

10,000 source lines, 1 MiB UTF-8 source, 4 KB input, 20,000 snapshots in Visualize, 60 seconds of active work for Run code and 300 seconds for Visualize preparation, including compilation, three minutes of idle waiting per response, a local memory budget based on 25% of device RAM (512–4,096 MiB by default; Docker remains 768 MiB), 8 KB output per stream, 64 MiB trace, 256 MiB workspace files, 50 frames, 80 objects, 6 traversal levels and 40 items per collection. Run code returns a single completion or termination observation. Two workers run concurrently with eight queued/running/waiting jobs total. Job traces expire after an hour; the in-memory store has 128 entries. Job/save/share writes are limited to 20 per minute per client; input responses have a separate 120-per-minute limit. Local limits are monitoring controls; Docker additionally enforces cgroups and process/file limits.

## Save and share

“Save locally” stores up to 30 programs in this browser on this device. “Share” persists source, language, input, title and selected step in the service and creates an unguessable URL. Anyone with the URL can read the source. Retention is 30 days; expired rows are removed on the next save. A recipient re-executes the program to obtain a new real trace. Localhost links work only on the computer serving them. Basic use needs no account. Server APIs also support saving programs via `POST /api/programs`. Local service persistence uses SQLite when `DATABASE_URL` is absent.

## Verify

```powershell
.\.venv\Scripts\python.exe -m pytest tests -q
.\.venv\Scripts\python.exe -m tests.verify_examples
node --experimental-strip-types --test tests/*.test.ts tests/*.test.mjs
pnpm run build
```

Native tests skip only when their engine is unavailable. The recorded [verification report](VERIFICATION.md) distinguishes passing local checks from unverified deployment infrastructure. No hardcoded or guessed execution traces are used.

## Project guide

- `src/`: React/TypeScript interface, editor, responsive output and optional SVG diagram.
- `backend/`: FastAPI, schema validation, job supervisor, CPython tracer, Java JDI tracer and GDB/MI adapter.
- `tests/`: state/identity tests, API integration checks and verified language examples.
- `migrations/`: persistence schema.
- [Architecture](docs/ARCHITECTURE.md), [trace format](docs/TRACE.md), [support](docs/SUPPORT.md), [deployment](docs/DEPLOYMENT.md).

The interaction model was studied from [Python Tutor](https://pythontutor.com/index.html). Spandy Shows has its own interface and branding. Tracers follow the official [CPython tracing hooks](https://docs.python.org/3.12/library/sys.html#sys.settrace), [Java Debug Interface](https://docs.oracle.com/en/java/javase/21/docs/api/jdk.jdi/com/sun/jdi/package-summary.html), and [GDB/MI](https://sourceware.org/gdb/current/onlinedocs/gdb.html/GDB_002fMI.html).
# Spandy Shows desktop edition

The Windows desktop release opens in its own native window, includes the supplied logo, creates desktop and Start menu shortcuts, and keeps named programs in a permanent local SQLite library. Closing the window shuts down the app's own compiler service and workers. Python, Java, C, real input, visualization, diagrams, playback and the corrected editor cursor are retained.

Use `Spandy-Shows-Setup-Windows-x64.exe` for a normal per-user installation, or extract `Spandy-Shows-Desktop-Windows-x64.zip` and transfer its whole **Spandy Shows** folder. Open **Spandy Shows.exe**. First launch of the copyable edition registers this location's shortcuts. Both releases include every required runtime; no cloud or separate compiler installation is needed. They target Windows 10/11 Intel/AMD x64 and are unsigned.

Named programs, theme, draft and window settings are stored in `%LOCALAPPDATA%\Spandy Shows`, independently of the app files. My programs supports search, rename, reopening and deletion. Native File → Open reads source files and exported `.spandy.json` files; Share exports a program file for manual transfer. Desktop source and installer configuration are in `desktop/`; assembly scripts are in `scripts/build_desktop.py` and `scripts/brand_windows.py`. See `desktop/README-DESKTOP.txt` for user instructions and retained limits.


Desktop 1.2.0 adds indexed 1D arrays, 2D rows/columns and 3D slices; pointer aliases follow exact displayed elements. Runtime-sized C arrays are inspected only after their declaration. See [release notes](docs/RELEASES.md).

Developers can rebuild the complete offline app and installer using [desktop build instructions](docs/BUILD-DESKTOP.md).
