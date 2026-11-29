# Submission form answers

## Project title

Spandy Shows — Exploring Code, One Step at a Time

## Track

[Track 1] Test Something Real

## Demo video

Required: add your YouTube or Loom link after recording (public or unlisted, under three minutes). No video has been created or uploaded by the agent.

## GitHub repository

https://github.com/spandandey961-max/spandy-shows/tree/hackathon/flagsmith-experiment

## Live demo or deployment

Leave blank. The full app executes locally; setup and source are available in the public repository. A public hosted compiler has not been deployed.

## What did you build, and what problem does it solve?

Spandy Shows helps programming learners see how Python, Java and C programs execute. It runs real code and records reversible execution traces, showing variables, output, stack frames and objects or memory. Learners can move through execution using buttons, keyboard shortcuts and a timeline, and provide input when the program requests it.

For this hackathon, we preserved the original visualization and investigated a small onboarding change: whether a short prompt helps learners discover and use manual trace exploration. Flagsmith serves the existing experience or the same experience with an exploration prompt, splits opted-in eligible participants equally, and links their exposure to an early engagement event. The full app retains local execution and playback when the optional Cloud experiment is unavailable.

## Which parts of Flagsmith did you use?

Select: Feature flags; Experimentation (A/B tests); Flagsmith CLI; Flagsmith API; Flagsmith Cloud.

Do not select Segments, Flagsmith MCP server or Self-hosted Flagsmith. Do not claim a separate remote configuration use case.

## [Track 1] Walk us through your experiment

We tested the hypothesis that a short prompt increases manual exploration of execution traces. The multivariate flag `trace_exploration_prompt` serves `control` (the original Spandy Shows visualization) or `guided_prompt` (the same visualization with instructions to use Next step or arrow keys). Flagsmith enrolls eligible opted-in identities with 100% rollout and a 50/50 split.

The primary occurrence metric uses the exact event `trace_explored`. Success requires manually navigating to three distinct destinations in a trace containing at least four steps. The automatic initial step, autoplay, repeated visits to the same step, speed changes and unrelated clicks do not qualify. Exposures are recorded when an eligible trace is shown, and conversions use the same anonymous participant identity.

We ran 400 explicitly simulated identities in a separate Hackathon Simulation environment. The same scripted scenarios were applied independently of assigned variant. Flagsmith accepted 500 events: 400 exposures and 100 conversions. Control had 57/208 conversions (27.40%); the prompt had 43/192 (22.40%). Flagsmith reported −18.27% relative lift, a 95% interval from −46.45% to +9.90%, and 10.18% chance to beat control. The result is inconclusive. Because the traffic is synthetic, these numbers validate the event pipeline and analysis; they do not prove an effect on learners. We retain the original experience and would next collect real-user evidence in the separate Development experiment.

The public repository contains the source, simulation method, per-identity synthetic ledger, raw Flagsmith results, configurations, setup instructions and verification record. Production behavior was not changed.

## Feedback

The CLI and Experimentation API let us configure a flag, keyed variation, occurrence metric and separate simulation environment. A useful improvement would be clearer feedback when an environment already has its managed warehouse, and consistent propagation of failure exit codes through the npm CLI launcher on Windows.

## Remaining action

Add the video link and review the form before submitting. The project has not been submitted automatically because the required video is still missing.

## Additional synthetic scenario disclosure

A later, separately isolated 350-UUID scenario uses explicitly prescribed 35%/55% conversion probabilities. It produced control 71/178 (39.89%) and prompt 89/172 (51.74%); all 510 events arrived. Flagsmith reports 97.37% chance to beat control, relative lift 29.72%, and a 95% interval from -0.32% to +59.77%. This is an instrumentation demonstration with artificial rates, not human engagement evidence. It does not replace the earlier inconclusive study. See the additional scenario in the experiment README and use a clearly labeled SIMULATED screenshot.
