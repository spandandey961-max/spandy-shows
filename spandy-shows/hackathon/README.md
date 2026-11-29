# Spandy Shows — an experiment in trace exploration

Track 1: Test Something Real · Toggle Wars, November 2026

Spandy Shows executes Python, Java and C and lets learners inspect a recorded execution step by step. This submission preserves the original visualizer, branding, editor, input and memory views. It tests one small onboarding prompt; Smart Focus is not part of the submitted experience.

## Experiment design

- **Question:** Does a short exploration prompt encourage more manual trace exploration?
- **Hypothesis:** The prompt increases the proportion of enrolled participants who explore three distinct execution steps, compared with the existing experience. The real-user study is exploratory; no minimum detectable effect or power calculation is claimed.
- **Flag:** `trace_exploration_prompt`.
- **Control:** `control` — existing visualization.
- **Treatment:** `guided_prompt` — existing visualization with “Explore what happens next” and instructions to use Next step or the arrow keys.
- **Allocation:** 100% of eligible, opted-in identities, split 50/50 by Flagsmith.
- **Eligibility/exposure:** A visible, non-stale visualization with at least four recorded steps, after flag loading and optional experiment opt-in. The SDK records exposure with `getExperimentFlag`.
- **Primary metric:** occurrence of `trace_explored`; higher is better.
- **Success:** Manually navigating to at least three distinct destinations within one trace containing at least four steps. The automatic initial display, autoplay, reruns, speed changes, memory clicks, unchanged destinations and repeated visits do not count. Revisiting three different steps does count, regardless of direction.
- **Unit of analysis:** anonymous browser/device identity. Occurrence counts an identity converting at least once; the app emits at most one conversion per run. It is not a measure of comprehension.

## Cloud configuration and separation

Organisation: Spandy Labs (41902). Project: Spandy Shows (56011).

| Environment | Purpose | Experiment |
| --- | --- | --- |
| Development | Real participants only; no scripted traffic sent | [Original vs trace exploration prompt, 2877](https://app.flagsmith.com/project/56011/environment/LAfGMmBsNLLw6J94dhjg95/experiments/2877) |
| Hackathon Simulation | Synthetic traffic only | [SIMULATED experiment, 2845](https://app.flagsmith.com/project/56011/environment/mKXmNpmmP3RRNTw5jZtsr9/experiments/2845) |

Dashboard links require the account's Flagsmith access. Public, reproducible evidence is included below. Production behavior was not changed. The new project-level flag was created disabled; only the Development and simulation experiment rollouts enable it. The earlier Smart Focus experiment is separate and is not used by this app.

## Results — simulated traffic only

Snapshot: 29 November 2026, 16:27 IST. All 500 SDK events received HTTP success and were counted by the Flagsmith warehouse. Flagsmith's results agree with the local traffic ledger.

| Variant | Exposed identities | Converted identities | Conversion rate |
| --- | ---: | ---: | ---: |
| Original (`control`) | 208 | 57 | 27.40% |
| Prompt (`guided_prompt`) | 192 | 43 | 22.40% |

Flagsmith reported relative lift **−18.27%**, a 95% interval of **−46.45% to +9.90%**, and **10.18% chance to beat control** for the prompt. The interval crosses zero: **inconclusive; no winner selected**.

These are synthetic scenarios, not human observations. The script applies the same four scenarios independently of variant assignment: three distinct visits, duplicate visits, a short trace, or no manual exploration. Only the first qualifies. Synthetic differences come from bucketing and scenario composition, not evidence that the prompt changes behavior. We have not established an effect on real learners or comprehension. We retain the original experience pending a real-user study.

Evidence:

- [Traffic ledger and method](simulation-traffic.json): 400 synthetic identities; 400 exposures + 100 conversions.
- [Raw Flagsmith analysis](flagsmith-results.json).
- [Simulation experiment configuration](simulation-experiment.json) and [Development configuration](development-experiment.json).
- [Runnable simulation](../scripts/simulate-experiment.mjs) and [repeatable resource check](../scripts/check-experiment.mjs).
- [Verification record](VERIFICATION.md).

## Run the app and join the experiment

Follow the main [README](../README.md) for Python, Node/pnpm and native toolchain setup. From `spandy-shows`:

1. Install dependencies and build as described in the README.
2. For the optional Cloud experiment, create ignored `.env.local` containing `VITE_FLAGSMITH_ENVIRONMENT_KEY=` followed by the **Development client-side** key from Flagsmith. Never use a personal/admin/server key in a Vite variable.
3. Run `pnpm run build` again, then launch the app with the documented local launcher.
4. Click **Join experiment**, visualize a supplied example with at least four steps, and navigate to three distinct steps using buttons, keyboard or timeline.
5. Look for exposure and `trace_explored` in the Development experiment. A real person may receive either version; persistent anonymous identity keeps assignment consistent.

With no experiment key, the original app runs without experiment controls. Offline or declined participation does not prevent local execution or playback. Cloud assignment/events require internet. Code, input and output are not included in the experiment payload. An optional anonymous ID and experiment event are sent only after opt-in. Leaving stops further experiment calls; events already delivered remain in Flagsmith.

## Reproduce and inspect the synthetic test

The submitted batch has already been run. Inspect its ledger and raw results first. Do not run it against Development. With authenticated Flagsmith CLI v2 and Node 24:

```sh
node scripts/check-experiment.mjs mKXmNpmmP3RRNTw5jZtsr9 2845
node --experimental-strip-types --test tests/experiment-session.test.ts
```

The check is read-only and can be repeated; it reuses the existing warehouse instead of trying to create another connection. `simulate-experiment.mjs` refuses to run when its report exists so accidental reruns cannot inflate results. A new synthetic study should use a separately named experiment and batch with its assumptions documented in advance.

## Submission

Use the [prepared form answers](SUBMISSION.md). The remaining required artifact is the user's under-three-minute demo video. Public hosting and a paid domain are optional; the full compiler is demonstrated locally. The trusted local execution backend is not exposed publicly.
