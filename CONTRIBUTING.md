# Contributing

Thanks for helping improve Spandy Shows. Please open an issue before a large or cross-cutting change so the expected behavior can be agreed on first.

## Local setup

Use Node.js 24+, pnpm 11.25.0, and Python 3.12 on Windows. Follow the [build instructions](./spandy-shows/README.md#build-from-source) for toolchain setup.

## Before opening a pull request

- Keep changes focused and preserve the existing Electron architecture and four-language behavior.
- Add or update the relevant automated tests when changing runtime, editor, or Canvas behavior.
- Run `pnpm test` and `pnpm run build` from `spandy-shows`.
- For backend changes, run the relevant Python tests described in the developer README.
- Never commit secrets, local databases, generated binaries, personal filesystem paths, or machine-specific test dependencies.
- Describe the user-visible change, how it was checked, and any known limitation.

## Reporting issues

Use the Bug Report or Feature Request templates. Include the app version, Windows version, selected language, minimal reproduction steps, and expected versus actual behavior. Remove private code and credentials before attaching logs.

