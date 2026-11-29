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
