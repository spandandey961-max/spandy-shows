Live Comparison preview 1.4.5-preview.2

The comparison card uses the values in the current recorded snapshot in Python, Java, C and C++. Its four cells show two values and their source expressions. True uses a soft green surface and False uses a soft red surface. Text and check/cross symbols accompany the colors.

Curved dotted arrows connect the operands to ports on the card boundary. Solid curved arrows connect index variables to the selected array cells. Compared rows and array cells receive the existing warm accent. The card disappears on other steps and completion. Canvas uses the existing card dragging, snapping, keyboard movement, reset and replay behavior. Classic uses an inline card in the memory area. Both themes are supported.

The feature adds no backend events, compiler calls, dependencies, tracking or synthetic steps. Student expressions are never executed again. No model training or datasets are involved.

Supported examples include scalar relations, if/else-if/elif/while conditions, boolean assignments, returns and simple conditional expressions, array and matrix subscripts, observed pointer dereferences, captured fields, bounded arithmetic, Python membership and comparison chains, Java array lengths and known standard C++ vector sizes.

The result describes the pre-line captured values. It is not an additional observation from the language runtime. Source calls, custom operators, missing or truncated values, uncertain native arithmetic, large integers whose exact value is lost by JavaScript and Java boxed/String reference identity do not receive a card. The existing compiler still executes these programs.

C-style for headers with an initializer or update are omitted. Real GDB traces confirmed that their line stops can occur before the update or initialization. Reporting a condition result at those stops can mislead the student. Explicit conditions inside those loops and pure for (; condition ;) headers remain supported.

Implementation files

- src/comparison.ts parses bounded pure expressions and reads captured operands.
- src/ComparisonCard.tsx renders the temporary card.
- src/Diagram.tsx integrates connections, highlights, dragging and hover.
- src/canvasLayout.ts prioritizes ordinary memory cards before placing Compare.
- src/App.tsx supplies the recorded source.
- src/memoryAccess.ts recognizes closing-brace else-if and elif conditions.
- src/styles.css supplies card colors, spacing and highlights.
- tests/comparison.test.ts checks semantics and regression cases.
- tests/verify_comparison_runtime.py and tests/verify_comparison_traces.mjs exercise real compilers and captured traces.
- tests/verify_comparison_ui.mjs checks the actual desktop application.
- scripts/build_comparison_preview.py stages the separate Windows preview using an existing complete runtime bundle.

The preview builder changes the staged desktop shell's data folder and disables automatic shortcut replacement. The installed Store application, existing saved programs and GitHub remain untouched.

Preview 2 corrects stale compiled support files in packaging. Historical classes/object files in a source checkout are excluded. The builder verifies helper source fingerprints and regenerates support binaries once during packaging when required. This avoids repeated support compilation during ordinary execution. The language worker and tracer source files are unchanged.

Each comparison row now has its own external arrow ports. Routes enter the requested edge without crossing the card's contents. Backward replay also clears positions left by a compound condition before displaying a simple condition. Compound cards use more compact spacing.

Performance remains dependent on compilation, debugger/JVM startup and the device. A cached result reuses only compiled code. Every program still executes again. Cold native runs can still take several seconds.
