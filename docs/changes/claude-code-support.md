# Share the Dusk Player workflow with Claude Code

## Requirement
Let a maintainer use either Claude Code or Codex to plan and deliver a requirement in this repository. Keep Codex as the configured GitHub reviewer and leave release decisions to the maintainer.

## Acceptance criteria
- Claude Code has a root instruction file that loads the same delivery rules as Codex.
- The contributor guide and the shared instructions agree on branch names, checks and approval boundaries. Switching tools on an existing branch preserves work.
- The local app and test suite work without an AI service or token. If GitHub access is missing, the implementing agent reports that the PR is pending.

## Architecture
Compatible with TV1, TV5 and CI1. Keep instructions and development tooling outside app/. Do not change the widget, credentials, repository permissions or review provider.

## Plan
1. Import the root agent policy from CLAUDE.md. Keep machine-specific overrides out of Git.
2. Document startup, plan-only use, branch selection and PR handoff in the existing guides.
3. Check the import and spec, run the same Chrome suite and verify the app tree is unchanged.

## Verification
Verified that the single import resolves to AGENTS.md and that both guides specify the same branch prefixes. Confirmed local overrides are ignored, the widget and workflows are unchanged from Phase 1, and all eight tests passed. Verified the import statically with Claude Code 2.1.331 installed. A live Claude session and publishing from that client remain untested.

## Rollback
Revert this commit. The Codex workflow, TV package and GitHub protection rules remain in place.
