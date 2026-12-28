# Contributing to Dusk Player

Start with a viewer outcome. A useful request says who will use the feature, what they will see, which keys they will press, how failure should behave and what is out of scope. Use the [requirement form](.github/ISSUE_TEMPLATE/requirement.yml) or give the same information to Codex or Claude Code. A maintainer explicitly assigns the work. Opening an issue alone cannot run code.

## From request to feature spec

1. Read [the architecture](docs/architecture.md), [performance guidance](docs/performance.md) and the affected code. Check the working tree. Preserve other people's edits.
2. Fetch the base and create one branch per request. Use `codex/<short-name>` for Codex, `claude/<short-name>` for Claude Code, or `feature/<short-name>`, `fix/<short-name>`, or `docs/<short-name>` for human work. Use lowercase words separated by single hyphens. Never push to master.
3. Copy [the spec template](docs/change-template.md) to `docs/changes/<short-name>.md`. Keep its six headings. Replace every prompt. Include an observable pass condition for each outcome, a failure path, affected rule IDs and a rollback. Link a public issue when available. Keep private conversation details out.
4. Present the plan before coding. Continue on compatible work. Ask the owner about conflicting constraints, new permissions, data collection or costs. Record the decision in the spec. A plan-only request ends here.

For a new request from a clean checkout, use the prefix for your tool. The example below uses Claude Code. When handing off a change, continue the existing branch and PR.

```sh
git fetch origin master
git switch -c claude/resume-playback origin/master
cp docs/change-template.md docs/changes/resume-playback.md
```

## Style and scope

- Use two spaces, single quotes and semicolons in JavaScript. Use camelCase for functions and variables, PascalCase for classes, and kebab-case for new filenames, CSS classes and IDs. Keep standard files such as AGENTS.md and CLAUDE.md in their conventional case.
- Keep the TV app in app/ as plain HTML, CSS and classic JavaScript. Keep Node, tooling and tests outside the widget. Use local assets, textContent for labels and the narrowest manifest permissions.
- Keep key mapping in remote.js, catalog metadata in clips.js and focus and playback in player.js. Reuse the video element. Avoid registering handlers on each visit.
- Keep commits focused. Use imperative subjects such as “Restore focus after playback”. Exclude signing files, machine configuration, generated packages and recordings.

## Prove the behavior

Install Node 22 and Chrome. Set CHROME_PATH if Chrome is outside the standard location. For a UI change, add a failing browser test first. Assert visible content and the effect of remote input. For playback, check that the media clock advances and pauses. A play icon alone cannot prove playback.

```sh
npm ci --ignore-scripts
npm test
git diff --check
```

Record the results and remaining hardware checks in the spec. Inspect the staged diff, commit the intended files, then run the same committed-spec check as CI.

```sh
node tests/check-plan.cjs "$(git rev-parse origin/master)"
git diff --check origin/master...HEAD
```

## Review and release

Push your branch and open a PR against master with the [PR template](.github/pull_request_template.md). Link the feature spec. Follow the [review process](docs/delivery.md) for the latest commit. Do not give PR jobs write access or credentials.

The maintainer checks the latest Codex findings and CI evidence, approves the human-review environment, and merges manually. This job installs nothing. Device signing, installation, rollback and any release are separate human decisions. Test the merged revision on the target TV before distributing it.
