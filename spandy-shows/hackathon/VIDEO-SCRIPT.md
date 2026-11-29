# Toggle Wars Track 01 — recording and submission

Target length: 2 minutes 40 seconds. Record the current source build, not an older preview installer. YouTube or Loom must be public or unlisted and playable while signed out. This is a recording script, not an existing video.

## Before recording

- Open the current app, a Python trace with at least four steps, the public repository, and the saved Flagsmith results screenshot.
- Use local QA fixtures to demonstrate both variants without sending Cloud traffic. If using live Cloud assignment, use a fresh, separately labelled demo experiment. Keep the completed 350-user evidence unchanged; New Visitor can repeat the same assignment.
- Show the existing 350-user screenshot and saved results as the historical synthetic run. Live demo identities would change that experiment's denominator.
- Keep credentials, unrelated tabs and private notifications out of frame. Rehearse once and check audio.

### Safe local fixture demonstration

With the existing isolated backend listening on 127.0.0.1:8175, run from `spandy-shows`:

```powershell
node tests/serve-experiment-qa.mjs
```

Open `http://127.0.0.1:8176/?qaVariant=control` and `http://127.0.0.1:8176/?qaVariant=guided_prompt`. Join the optional experiment, visualize a trace, and manually navigate. The visible Local QA events show identity, exposure and conversion. This fixture replaces the SDK locally and sends no Flagsmith events. Say this clearly in the video; use the authentic saved Cloud screenshot to demonstrate the completed Cloud run. For offline fallback use `?qaVariant=unavailable`.

## 0:00–0:20 — problem

Show the app and a recorded execution trace.

“Spandy Shows helps programming learners inspect how real Python, Java and C programs execute. A learner can run code successfully and still miss the step controls. For Toggle Wars, I tested one small change: a short prompt inviting manual trace exploration.”

## 0:20–0:55 — comparison

Show the original visualization, then the same visualization with the exploration prompt. Label any local fixture demonstration as local QA.

“The control keeps the original interface. The treatment adds this prompt. Flagsmith's trace_exploration_prompt flag assigns eligible opted-in identities equally between control and guided_prompt. I preserved the original visualization and offline execution.”

## 0:55–1:25 — measurement

Manually navigate to three distinct destinations; show variables or output changing. Explain the event rather than claiming an invisible event is visible in the UI.

“Success means manually visiting three distinct execution steps in a trace with at least four steps. Autoplay and repeated visits do not qualify. The app identifies a persistent anonymous UUID before exposure and sends trace_explored under that same identity, once per execution. The occurrence metric counts identities that convert at least once. This measures engagement, not comprehension.”

## 1:25–2:00 — Flagsmith evidence

Show the flag, 50/50 configuration, and authentic results screenshot. Clearly say “synthetic.”

“This separate synthetic scenario sent 350 visitor exposures and 160 conversion events. All 510 events arrived. Control converted 71 of 178, or 39.89 percent; the prompt converted 89 of 172, or 51.74 percent. Flagsmith reported 97.37 percent probability of beating control.”

## 2:00–2:25 — limitations

Keep the disclosure and interval readable.

“The script deliberately assumes 35 and 55 percent conversion probabilities. This validates the full experimentation pipeline; it does not prove a benefit for real learners. The 95 percent lift interval includes zero. An earlier independent synthetic run was inconclusive and remains published. I made no Production rollout.”

## 2:25–2:40 — conclusion and next step

Show the public README and evidence links.

“The repository includes setup, tests, scripts, ledgers and raw results. The next step is a real learner study with a fixed metric and stopping plan. Flagsmith lets me test that change while keeping the original experience available.”

## Final form checklist

1. Confirm every team member is registered; one project per team, one team per person, maximum four members.
2. Enter Track 01 and use the public main repository: https://github.com/spandandey961-max/spandy-shows
3. Paste the uploaded video link and verify playback while signed out; keep it under three minutes.
4. Copy the final answers from SUBMISSION.md. Select Feature flags, Experimentation, CLI, API and Cloud only.
5. The public live compiler URL is optional. Leave it blank rather than linking a localhost address or an unrelated older installer.
6. Review required feedback and submit before November 29, 2026, 8 PM IST. Save the confirmation page or receipt. A prepared draft is not a submitted project.

Official rules: https://www.wemakedevs.org/hackathons/flagsmith/rules

Submission: https://www.wemakedevs.org/hackathons/flagsmith/submit
