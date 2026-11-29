# Hackathon verification — 29 November 2026

## Completed

- Read-only warehouse/experiment check run twice: same warehouse 14067, running simulation experiment 2845, 100% rollout, 50/50 split. No duplicate warehouse creation.
- Native Windows Flagsmith binary used for checks; errors propagate through `execFileSync`. The npm CLI JavaScript launcher spawns a child without propagating its exit status, which explains why the original shell sequence continued after the 409 error. No global installed CLI files were changed.
- One simulated batch: 400 anonymous synthetic identities, 500 accepted SDK events. Warehouse count and Flagsmith analysis matched the local ledger.
- Production frontend build passed: TypeScript check and Vite bundling.
- 32 submitted Node tests passed, including identity persistence, distinct-step counting, eligibility, invalid steps and once-per-run conversions, plus existing playback, source detection, memory and explanation tests.
- 43 Python backend tests passed across `test_python.py`, `test_checkpoint.py`, `test_api.py`, `test_interactive.py` using the bundled CPython 3.12 runtime. Tests used a separate local database/job directory.
- Browser check against isolated localhost service: Python example produced `The total is 12`; Java example produced `12`; C pointer example produced `3 14`. Trace navigation, memory views and opt-out were visible. Browser console contained no errors.

- Found and fixed a Vite development worker import issue: resolve Monaco worker through the package resolver before applying the worker query. The production editor was already working; the local QA/development editor now loads too.

## Limits

- No human behavior study was performed. Synthetic results are inconclusive and do not support a claim of improved learning or engagement.
- Local browser fixture also verified both variants: treatment prompt visible, control prompt absent; no conversion after two destinations; exactly one after the third; repeated visits do not add a conversion; autoplay produces no conversion; keyboard navigation does convert; leaving closes the SDK; a three-step trace has no exposure or conversion; an unavailable Flagsmith service still permits execution and complete output. Fixture traffic never reaches Cloud.
- Smart Focus source/test files were preserved locally from earlier work but are not part of the active app or the submitted experiment.
- Existing Monaco bundle-size warning remains; editor loads separately. Existing Starlette/httpx deprecation warning remains in backend tests. Neither check failed.
- No public native-code execution service was deployed. Local execution is for the owner's trusted code.
- No custom domain purchased, no demo video created, no final hackathon form submitted.

- Final submitted test selection passed again after the worker fix (32 tests). Three preserved legacy Smart Focus checks also passed locally but are excluded from the submission.

## Final audit and additional scenario

- CLI v2.0.0 authenticated successfully; Development warehouse 11921 is connected. Development experiment 2877 is running with keyed guided_prompt, control default, 100% eligible rollout, 50/50 allocation, and occurrence/up metric 552 event trace_explored. Read-only checks passed again after strengthening key/metric validation.
- JS SDK remains pinned to 12.5.0 in package and lockfile; events enabled. Explicit identify completes before getExperimentFlag; its returned value selects the visible variation. New Visitor flushes/closes and renews local UUID/flags, retaining that UUID on reload.
- Separate environment Hackathon Synthetic 350, experiment 2958, warehouse 14084. All 350 exposures and 160 conversions were HTTP accepted and warehouse counted. Warehouse API still labels the connection created, with no error. No scripted events sent into Development or Production.
- Prescribed 35%/55% probabilities produced 71/178 and 89/172. Flagsmith result snapshot agrees. Artificial rates do not support human engagement claims; earlier 400-identity evidence remains unchanged.
- Browser fixture rechecked treatment and control, exposure ordering after identity, two steps without conversion then third distinct step converts, repeated visits do not reconvert, New Visitor produces a different UUID, reload reuses it, opt-out closes, and Flagsmith-offline fallback still executes Python with The total is 12. No browser console errors. Browser fixture sends no Cloud traffic.
- Production build passed after correcting explicit TypeScript types in the keepalive fetch wrapper (initial TS7006). All 32 frontend tests passed with the renewed-identity assertion. All 43 backend tests passed again with isolated job/database paths; initial embedded-runtime import error was corrected by explicitly inserting the project directory into sys.path.
- Fixed API helper parsing: successful empty response from results refresh (204) no longer raises Unexpected end of JSON input. Refreshed once more than 60 seconds after traffic finished; read results without resending traffic.
- Credential audit: tracked/index content contains no detected Flagsmith admin/server key or credential assignment. Broad ser. matches were parser.add_argument false positives. Only .env.example is tracked, with placeholder values; .env.local is ignored. Added .env.* ignore coverage while retaining the placeholder template. Public client keys and synthetic UUIDs in evidence are intentional.

- Reconciled the earlier identical-tree remote snapshot without discarding local history. Integrated current origin/main into the hackathon branch. Resolved only root README (main's current release text plus hackathon section) and the release checksum file (main's current checksum). Store corrections from main were retained. A second merge-tree preview is clean, and both remote refs are ancestors of the branch. Remote main remains fb9f61378581b0ea5f9f498ec2a8ad983755a8cd.
- Final production build and all 32 frontend tests passed again after integration. Only original untracked SmartFocus.tsx and smart-focus.test.mjs remain outside commits.

## Publication preparation

- Captured an unedited full-size PNG directly from Flagsmith Cloud experiment 2958; verified the synthetic environment, 350 participants, 178/172 exposures, 39.9%/51.7% rounded rates and 97% rounded probability against the stored precise API evidence. Saved at root docs/flagsmith-results.png; screenshot SHA256 510872f5aadbbdcca97f1785bac622a7324a55eaa14abb30257aebeffcc51e32.
- Both READMEs now include exact results, scripted assumptions, operational completion definition, environment separation, complete Windows setup/test commands and relative screenshot links. The first-time completion hypothesis uses the documented three-distinct-step engagement proxy; it is not a comprehension or final-step metric. Track 01's permission for simulated traffic was rechecked on the official event page.
- Renamed the placeholder .env.example to compose.env.example and updated setup/source-packaging references. No files whose names begin .env remain tracked. Removed the historical Spandy-Shows-1.2.0-source.zip from Git's index while preserving the original ZIP locally. Application behavior was not changed in this publication step.
