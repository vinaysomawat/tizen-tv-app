---
name: tizen-code-generator
description: Implement or refactor a Dusk Player feature in legacy-compatible vanilla TV JavaScript, including its spec, remote controls, cleanup and regression tests.
---

Work from the repository root. Follow AGENTS.md, CONTRIBUTING.md and docs/architecture.md. Respect plan-only and local-only requests.

1. Translate the requirement into an observable remote sequence with initial focus, success, Back, interruption and failure outcomes. Identify TV1–TV5 and CI1 impacts. Present the plan and prepare the change record before implementation. Stop for incompatible requirements.
2. Write a failing test. Prefer extending existing code. For a new independent text component, run `npm run tv:generate -- playback-note` with a unique kebab-case name. This generates and exercises a disposable mount/update/dispose example in .tv-artifacts/drafts/. Adapt it to the actual requirement and integrate only the necessary code. A passing scaffold alone does not satisfy a feature.
3. Use classic Chromium 56-compatible scripts, textContent, bounded DOM and one video. Map optional keys once in app/remote.js. Preserve selected focus in app/player.js. Release resources on Back, errors and suspension. Guard stale callbacks, clear timers and unregister any per-view listeners. Keep thumbnails local. Never include credentials or development tooling in app/.
4. Run `npm test` and `npm run tv:verify` for runtime changes. Inspect the affected preview images. Address failures at the source and keep project budgets intact. Report the diff, evidence and remaining hardware checks. Follow the requested delivery scope. Leave merge and deployment to a human.
