# Spandy Shows 1.5.0.0 — Microsoft Store package verification

## Package details

- Package: `Spandy-Shows-1.5.0.0-Store-x64.msix` (not committed; 513,563,373 bytes / 489.77 MiB)
- App version: 1.5.0; MSIX version: 1.5.0.0; architecture: x64
- SHA-256: `6c92614feb87f3bd3910eb40e6d88f000f27ba08045c97e5c43547e3cc9532c9`
- Identity: `SpandanDey.SpandyShows`; publisher: `CN=F67A82FB-BD4D-49FF-AAAE-165B7B1A4C4E`
- Supported package target: Windows 10 version 2004 or later and Windows 11, x64 desktop family.
- Public Store product link: https://apps.microsoft.com/detail/9N4LS5PXGQKQ

## Source and verification

The package was built from the 1.5.0-preview.2 application source in this repository. The source ZIP is intentionally not checked into Git; GitHub's [main-branch ZIP](https://github.com/spandandey961-max/spandy-shows/archive/refs/heads/main.zip) contains the full source tree.

- MakeAppx creation and validation passed; all 13,217 MSIX entries passed archive CRC.
- All 13,210 staged payload files matched the package byte-for-byte; 67 additional current source/build files were matched.
- 165 frontend tests passed; 4 native compiler-cache tests passed. A focused backend retest passed 17 tests. The full 322-test backend run was not repeated after the final fixes; see [`CLEANUP-PREVIEW-2.md`](../spandy-shows/docs/CLEANUP-PREVIEW-2.md) for the complete qualification and limitations.
- Packaged Windows checks exercised Run and Visualize, editor stability and autocomplete, comparisons, Canvas interactions and arrows, input, and output scrolling across Python, Java, C and C++.
- Python, Java, C and C++ runtimes and the reserved Store identity were present in the package.

## Publication status

This is an **unsigned Microsoft Store package candidate**. The package exists locally and was prepared for Partner Center. The repository does not independently confirm that Microsoft has accepted, certified, signed or published the submission. The Store link above is the correct permanent listing URL, but customers only receive the version Microsoft currently publishes. WACK and a Store-signed clean-device install/upgrade test were not run.

## Video checklist notes

The repository has a substantive README, does not contain `node_modules` or `.env` secrets, and `.gitignore` excludes dependency folders, `.env` files and signing keys. Repository history is preserved. Pinned repositories, profile bio and avatar are GitHub account-profile settings, not repository source; they need to be reviewed on the owner's profile separately.


