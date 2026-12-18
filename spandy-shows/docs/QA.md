# Local verification scripts

The optional Electron UI verification scripts under `tests/verify_*` and `scripts/verify_*` use Playwright. They resolve `playwright/test` from the project by default. If Playwright is installed in a separate location, set `SPANDY_PLAYWRIGHT_MODULE` to the module entry path before running one of those scripts. No developer-specific absolute path is stored in the repository.

These scripts are local verification harnesses and are not the regular test command. `pnpm test` runs the checked-in unit suite; GitHub Actions runs that suite and the production build on Windows.

