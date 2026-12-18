# Studio build and ship plan

1. Add honest job-duration and sampled worker-tree memory measurements; preserve schema compatibility.
2. Extend the existing Monaco editor with snippets, symbols, diagnostic navigation, file models, indentation formatting and Zen.
3. Add sequential run-mode test cases, offline error hints, and terminal-area input.
4. Move step explanations below code; add pan/zoom/recenter, inline local arrays, pointer presentation and depth-aware replay navigation.
5. Offer bounded, identity-preserving structure views and PNG export; graph interpretation requires explicit selection.
6. Run frontend and backend suites, actual runtime cases, browser QA, then package the desktop preview and Store MSIX if SDK tools are available.

Limits: sampled RSS is not exact program-only peak memory; indentation formatting is not a semantic language formatter; arbitrary graph intent cannot be inferred reliably. Store publication and package-flight certification require the actual Store pipeline. No WASM fallback in this release.
