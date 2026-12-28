# Phase 1 · Make the delivery workflow reproducible

## Requirement
A contributor or coding agent should be able to start from a written request, check the TV architecture, propose a feature spec, implement and demonstrate it locally, then hand a reviewed PR to the maintainer. Keep the existing six-video player. Defer new categories and device deployment.

## Acceptance criteria
- A contributor can find the branch, code style, feature spec, test and PR conventions from the README.
- The same validation command works locally and in CI. Missing sections, unchanged prompts and unknown architecture references fail.
- Starting from the grid, the browser must play an actual bundled clip. Dedicated Pause must stop its clock, Play must restart it and Back must restore focus and release the source.
- A maintainer can distinguish local evidence, GitHub approval and the separate physical TV checklist.

## Architecture
Compatible with TV1, TV2, TV3, TV4, TV5 and CI1. Changes are confined to documentation and development checks. Preserve the offline package, media permissions and manual ownership of sign-off, merge and deployment.

## Plan
1. Document the contributor contract, link it from AGENTS.md, and define a repeatable local and device performance protocol.
2. Use docs/changes as the feature spec directory. Check real sections against the template and rule IDs against docs/architecture.md. Add failure tests.
3. Strengthen tests/player.test.cjs for media keys and repeated teardown. Run the checks and record a local demonstration.

## Verification
- README links the contributor guide, agent rules, example spec and performance checklist.
- Local npm test passed all eight tests, including rejection of missing sections, template prompts and unknown rule references.
- Chrome exercised playback, dedicated media key events and three return cycles. No TV hardware was involved.
- The performance checklist separates browser evidence from the proposed on-device measurements. Physical remote and deployment checks remain with the maintainer.

## Rollback
Revert this change to restore the previous guide and validation. The widget and GitHub protection settings are unaffected.
