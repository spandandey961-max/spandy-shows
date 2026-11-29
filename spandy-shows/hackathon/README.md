# Spandy Shows — an experiment in trace exploration

Track 1: Test Something Real · Toggle Wars, November 2026

The submission demonstration is the [350-visitor synthetic scenario](#submission-demonstration--350-synthetic-uuid-visitors), with screenshot and raw results linked from the main README. The earlier 400-visitor run below remains as separate evidence. Neither run measures human behavior.

Spandy Shows executes Python, Java and C and lets learners inspect a recorded execution step by step. This submission preserves the original visualizer, branding, editor, input and memory views. It tests one small onboarding prompt; Smart Focus is not part of the submitted experience.

## Experiment design

- **Question:** Does a short exploration prompt encourage more manual trace exploration?
- **Hypothesis:** The prompt increases the proportion of enrolled participants who explore three distinct execution steps, compared with the existing experience. The planned real-user study is exploratory; no minimum detectable effect or power calculation is claimed.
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

## Earlier validation run — 400 synthetic identities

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

Use the [prepared form answers](SUBMISSION.md). The [2:49 demo video](https://youtu.be/zJAuWfZhu_U) is published, and the solo Track 01 entry was submitted on November 29, 2026, at 7:32 PM IST. Public hosting and a paid domain are optional; the full compiler is demonstrated locally. The trusted local execution backend is not exposed publicly.

## Submission demonstration — 350 synthetic UUID visitors

This separate scenario was added at the user's request after the original study. It does not replace, pool with or erase the earlier inconclusive 400-identity result. The 35% control and 55% treatment probabilities were specified before this batch; each random UUID's SHA-256 draw determines conversion. The rates describe an artificial scenario, not measured human behavior. Both variants use the same three-distinct-step conversion code.

| Variant | Exposures | Conversions | Rate | Probability of beating the other arm |
|---|---:|---:|---:|---:|
| `control` | 178 | 71 | 39.89% | 2.63% |
| `guided_prompt` | 172 | 89 | 51.74% | 97.37% |

Treatment win probability is directly from Flagsmith; control is its two-arm complement. Relative lift: 29.72%; 95% interval: -0.32% to 59.77%. The interval crosses zero; no rollout decision or real-user winner is claimed. Results timestamp: 2026-11-29T11:40:28.671899Z.

[Open this synthetic experiment](https://app.flagsmith.com/project/56011/environment/LTGfm9SZwbqKowYKif6PPm/experiments/2958). Warehouse 14084 counted all 510 events (350 exposures plus 160 conversions); API status remains `created`, without a status error. Development warehouse 11921 is `connected`. Development experiment 2877 remains running with metric 552, occurrence/up, `trace_explored`, and 50/50 allocation. Production was not modified.

Evidence: [configuration](synthetic-350-config.json), [full synthetic UUID ledger](synthetic-350-traffic.json), [raw results](synthetic-350-results.json). All UUIDs in this ledger were created by the script; none represent real visitors.

```sh
node scripts/check-experiment.mjs LAfGMmBsNLLw6J94dhjg95 2877
node scripts/check-experiment.mjs LTGfm9SZwbqKowYKif6PPm 2958
node scripts/simulate-traffic.mjs
node scripts/results-summary.mjs
```

The traffic command deliberately refuses to resend an existing batch. Do not delete its ledger to get a more favorable result. A future study needs a fresh isolated experiment. To refresh results use the summary command with `--refresh` at most once every five minutes; it sends no exposures or conversions.

### Video demo identity and delivery

Each browser creates a local UUID before enrollment; it is transmitted only after joining. `await identify(visitorId)` completes before the experiment flag is requested. The returned experiment value selects the displayed prompt at the eligible trace. Conversion uses the same SDK identity. **New Visitor** flushes/closes the previous client, renews the UUID, clears exploration progress, and reloads flags. Reload retains the renewed UUID. This button intentionally changes the participant denominator, so use the Simulation environment for repeated video demonstrations.

Exposure and conversion are immediately flushed. Visibility/pagehide also flush, event requests use browser `keepalive`, and cleanup drains the SDK with a two-second limit. A browser or network shutdown can still interrupt delivery; offline events are not a durable queue. Local execution remains available when Cloud fails.
