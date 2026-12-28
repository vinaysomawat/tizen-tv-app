# Deliver a requirement

Give Codex or Claude Code a request in this checkout, for example “Let me filter the library to offline videos. Back should clear the filter before exiting.” Alternatively, file a requirement using the GitHub template and ask the agent to implement its issue number. Filing a public issue alone cannot start an agent.

1. The implementing agent checks [architecture](architecture.md), posts a plan and records it in docs/changes/. Ask for “plan only” to pause before coding. Conflicts need a decision.
2. The agent implements on a topic branch, verifies locally and opens a PR. The PR check validates a new change record and exercises the app offline. The check verifies structure. The human and AI reviewers assess the reasoning.
3. GitHub requests automatic Codex review for team PRs. The implementing agent checks the latest commit and posts `@codex review` if no review has started. It reports whether a review actually arrived. Review again after updates.
4. A designated human reads the latest review, diff and CI results. In GitHub Actions, choose **Review deployments**, approve **human-review** and return to the PR to merge manually. This approval job deploys nothing. Reject it if evidence is missing. A new push starts a new run.

## One-time GitHub configuration

An administrator must activate these controls. Committing the files alone does not change repository settings.

1. Enable [Codex code review](https://developers.openai.com/codex/integrations/github/) for this repository. Use the native GitHub integration. No model key belongs in this repository. If a request is unanswered, check the connected repository, review settings and usage limits. Keep human approval pending.
2. In [Environments](https://github.com/vinaysomawat/tizen-tv-app/settings/environments), configure **human-review**. Enable **Required reviewers** and select only trusted human accounts. For a solo maintainer, allow the person who initiated the run to review it. For independent review, enable **Prevent self-review** and add a second maintainer. Disable admin bypass and keep this environment free of secrets.
3. After saving protection, add the environment variable **HUMAN_REVIEW_CONFIGURED** with value **yes** under environment variables. The job fails if the marker is missing. The marker alone cannot enforce approval. Only the environment protection rule does that. Re-run the workflow if necessary and confirm the job actually waits for review.
4. Under [Rulesets](https://github.com/vinaysomawat/tizen-tv-app/settings/rules), import [master-rules.json](master-rules.json) using **New ruleset → Import a ruleset**. Verify the target, required GitHub Actions checks, required deployment to human-review, active enforcement and empty bypass list. GitHub checks the deployment on the PR commit independently of the job name. A skipped approval job cannot supply that deployment. The default uses environment approval so a solo author can sign off. For a team, also require one approving PR review and dismiss stale approvals. Keep auto-merge disabled.
5. Verify the setup on an open PR. Confirm direct updates are restricted and merge is blocked before approval. Check that the review covers the current commit. A human must still click Merge. If a check is missing, inspect the workflow instead of bypassing it.

AI review is an agent instruction and human checklist item. A bot comment is not proof of a completed review. Protect workflow changes carefully. Anyone with admin access can change these settings.

## Local checks

Use Node 22 and Chrome. Run `npm ci --ignore-scripts`, then `npm test`. Set CHROME_PATH if Chrome is in a nonstandard location. Tests intercept remote streams, so also check real playback when changing sources. Run `node tests/check-plan.cjs "$(git rev-parse origin/master)"` after committing a new change record. Use lowercase letters, digits and hyphens in its filename.
