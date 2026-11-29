# Submission form answers

## Project title

Spandy Shows — Does a Small Prompt Help Learners Explore Code?

## Track

[Track 1] Test Something Real

## Demo video

https://youtu.be/zJAuWfZhu_U — unlisted, 2:49; uploaded by the participant. Synthetic male narration with authentic local app footage and Cloud results.

## GitHub repository

https://github.com/spandandey961-max/spandy-shows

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

We validated the pipeline with 350 scripted UUID visitors in the isolated Hackathon Synthetic 350 environment, separate from Development and Production. Flagsmith received 510 events: 350 exposures and 160 conversions. Control converted 71/178 (39.89%); guided_prompt converted 89/172 (51.74%). Flagsmith reported 97.37% probability of beating control, 29.72% relative lift, and a 95% interval from -0.32% to +59.77%.

The script deliberately prescribes 35% control and 55% prompt conversion probabilities. These are artificial behavior assumptions. The outcome validates bucketing, identity, exposure, conversion delivery and Bayesian analysis; it does not establish that real learners benefit. Track 01 expressly permits simulated traffic. The interval includes zero, and no real-user winner or Production rollout is claimed.

For completeness, an earlier separate 400-identity simulation applied the same scenarios independently of variant assignment. Its 500 events produced control 57/208 (27.40%) versus prompt 43/192 (22.40%), with 10.18% chance to beat control: inconclusive. Both runs and their methods remain published, without pooling or replacing results.

The public repository contains the source, setup instructions, screenshot, per-identity synthetic ledgers, raw Flagsmith results and verification record. The original experience remains available offline. The next study would recruit actual opted-in learners in Development, keep the metric and stopping plan fixed in advance, and assess engagement before considering rollout. Three distinct manual steps are an engagement proxy, not a comprehension score.

## Feedback

The CLI and Experimentation API let us configure a flag, keyed variation, occurrence metric and separate simulation environment. A useful improvement would be clearer feedback when an environment already has its managed warehouse, and consistent propagation of failure exit codes through the npm CLI launcher on Windows.

## Submission status

Submitted as a solo Track 01 entry on November 29, 2026, at 7:32 PM IST. The event receipt shows SUBMITTED, the demo and repository URLs, experiment answer, uploaded results image, selected Flagsmith capabilities and feedback.

## Demo preparation

Use [VIDEO-SCRIPT.md](VIDEO-SCRIPT.md) for a timed recording and final submission checklist. Record the current source build; the earlier preview installer is not verified to include this hackathon integration.
