# Local development skills for Dusk Player

## Requirement
Give Claude Code and Codex the same four project skills for Tizen code generation, live TV preview, memory checks and performance audits. Keep work local. Exclude publication, real-device deployment and new viewer features.

## Acceptance criteria
- Both agents discover each skill by its own name and share one definition per skill.
- Generate runnable, tested JavaScript in an isolated draft without overwriting app files.
- Drive the actual widget with remote-style input, inspect HD, Full HD and 4K layouts, and save local screenshots.
- Check resource budgets and repeated playback for growth. Stop early on regression. Measure startup, navigation and playback in desktop Chrome with documented thresholds.
- Produce local evidence, test failing cases and keep the widget free of agent tooling.

## Architecture
Compatible with TV1, TV2, TV3, TV4, TV5 and CI1. Keep profiles, Playwright and output outside app/. Block online media in automated runs. Browser metrics are proxies for low-memory TVs. No credentials or permission changes.

## Plan
1. Add four project skills with shared definitions and document their triggers in AGENTS.md.
2. Add development commands for a draft generator, live and automated previews, a memory guard and a performance audit.
3. Validate discovery, generated code, failure gates and screenshots. Run the existing regression suite and check that app/ is unchanged.

## Verification
- Codex and Claude Code listed the four shared skills locally. Skill metadata validation passed. Claude Code was signed out, so model-driven Claude sessions were not exercised.
- Generated status-hint and verified safe text updates and repeat disposal in Chrome. All 15 npm tests passed, including invalid budgets, duplicate drafts, local remote input, profile switching and focus restoration.
- npm run tv:verify passed in Chrome 159. On legacy-hd, cycle 25 compared with cycle five showed zero extra nodes, zero extra listeners and 29,156 additional JS heap bytes. Ten simulated suspensions passed. Peak estimated poster bytes equal the 5,529,600-byte budget for the six cards.
- Across the four profiles the slowest startup was 279.3 ms, highest navigation p95 was 67.6 ms and longest offline playback startup was 140.6 ms. Inspected 32 screenshots including the simulated empty layout. No visible overlap or clipping observed.
- No changes under app/. No physical TV, native memory, real remote, firmware or online streaming checks. Follow docs/performance.md before deployment.

## Rollback
Revert the development tooling change. Local reports and drafts can be discarded independently. No widget migration is required.
