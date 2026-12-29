# Local TV development skills

Open the repository root in Codex or Claude Code. Use Node 22, run `npm ci --ignore-scripts` and install desktop Chrome or set `CHROME_PATH` to its executable. Keep symlinks enabled at checkout. Codex reads .agents/skills/ links to the shared definitions in .claude/skills/. Restart the agent session after adding skills if necessary.

| Goal | Codex | Claude Code | Local command |
| --- | --- | --- | --- |
| Implement a requirement | `$tizen-code-generator` | `/tizen-code-generator` | `npm run tv:generate -- status-label` |
| Inspect layout and remote input | `$tv-live-preview` | `/tv-live-preview` | `npm run tv:live` or `npm run tv:preview` |
| Check resource cleanup | `$memory-guard` | `/memory-guard` | `npm run tv:memory` |
| Measure responsiveness | `$performance-audit` | `/performance-audit` | `npm run tv:audit` |

For example, ask `$tv-live-preview Check focus on Back at 720p and show me the screenshots. Keep everything local.` In Claude Code start with `/tv-live-preview` instead.

Give the generator skill a written requirement and acceptance criteria. The optional command creates a standalone text component in .tv-artifacts/drafts/ and tests mount, safe text updates and repeat disposal in Chrome. Choose a fresh kebab-case name each time. The agent adapts the draft, writes tests and integrates the feature under the repository workflow. The command alone never edits the widget.

## Interactive preview

Run `npm run tv:live`, open [the remote](http://127.0.0.1:5174/tv), select a screen size and press Down, Right and OK for the bundled Neon Horizon clip. Try Pause, Play and Back. Check the selection returns to Neon Horizon. Reload after edits and stop the server with Ctrl+C. The live view scales the real app to fit the browser. Online titles contact their usual hosts when selected.

## Repeatable checks

Run `npm test` and then `npm run tv:verify`. Verification stops at the first failing command. Automated checks block external HTTP requests. Inspect timestamps in .tv-artifacts/{memory,audit,preview}.json because later steps may still contain older output. A successful preview writes .tv-artifacts/preview/index.html with links to full-size screenshots. The loading and error views use a simulated network failure. The empty layout removes cards in the test page only.

| Profile | Viewport | Automated CPU slowdown |
| --- | --- | --- |
| legacy-hd | 1280 × 720 | 6× |
| legacy-fhd | 1920 × 1080 | 4× |
| modern-fhd | 1920 × 1080 | 1× |
| layout-4k | 3840 × 2160 | 1× |

Memory defaults to legacy-hd. Audit and preview run every profile. Append `-- legacy-fhd` to any individual check to select one profile. Each run replaces that command’s report. The interactive preview changes dimensions only.

- [Budgets](../tools/tv/budgets.json) are project regression thresholds. Memory checks script bytes, cards, summed decoded poster pixels at four bytes each, startup requests and a single player. It exercises 25 playback and Back cycles with ten simulated interruptions. Every fifth cycle it forces garbage collection and compares nodes, listeners and JS heap with cycle five. Back and suspension must release the video source and tracked timers.
- Audit measures five page loads in one browser through image decode and two animation frames. It checks the slowest load, the 95th percentile across 100 directional inputs through two animation frames, and time from OK until the bundled video clock advances with a known frame width. Compare results on the same host and browser version. Record failures before rerunning.
- Investigate failures before delivery. Desktop CPU throttling cannot reproduce the Tizen 4 engine, low physical RAM, GPU allocations, native media buffers or firmware behavior. Follow the [device checklist](performance.md) on the oldest supported hardware before release. Leave installation and deployment to the maintainer.
