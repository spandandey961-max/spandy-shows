# Push and merge commands

The local hackathon branch includes the current remote hackathon snapshot and current origin/main. Merge conflicts were resolved locally; remote main and Production were not modified. Run from this checkout. No force push is required.

```powershell
Set-Location 'C:/Users/spand/Documents/Codex/2026-10-10/name-the-website-spandy-shows-use/work/github-preview7-publish'
git switch hackathon/flagsmith-experiment
git fetch origin
git push -u origin hackathon/flagsmith-experiment
```

When ready to publish the merge to main:

```powershell
git switch main
git pull --ff-only origin main
git merge --ff-only hackathon/flagsmith-experiment
git push origin main
git switch hackathon/flagsmith-experiment
```

If main advances independently after this audit, fast-forward merge may stop. Merge the updated main into the experiment branch, resolve/review and verify first. Do not force push or reset away changes. Existing untracked Smart Focus files were preserved and must not be added with git add . . A GitHub sign-in prompt may need your existing account authentication.
