# Requirements to reviewed PR

## Requirement
Preserve the existing TV app and establish a repeatable delivery process for requests given to Codex. Keep final merge under human control.

## Acceptance criteria
A requirement produces a plan against the documented architecture before coding. PRs include test evidence and request Codex review. The agent stops for a human to merge. The app opens offline.

## Architecture
Compatible with TV1 through TV5 and CI1. No TV runtime dependencies change. Browser tooling runs only in development and CI. GitHub settings are separate from repository files.

## Plan
Capture the app baseline separately. Add agent instructions, architecture rules, change records, GitHub templates, read-only CI and offline browser tests. Exercise playback and validate missing-plan failures.

## Verification
Local Chrome checks passed for offline startup, manifest, remote focus, playback, seeking, looping, retry and exit. GitHub verification passed on the initial PR. Codex identified that a skipped job could satisfy a required check. Require the protected human-review deployment directly in the master ruleset as well as the job. Verify that the new commit has its own pending deployment before manual approval. Hardware and signing remain untested.

## Rollback
Revert the workflow commit to keep the player baseline. If a required check is retired, a repository admin must update the corresponding branch rule.
