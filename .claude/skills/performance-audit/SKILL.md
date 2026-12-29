---
name: performance-audit
description: Measure Dusk Player startup, remote focus latency and time to moving video across throttled desktop Chrome profiles. Identify regressions against project budgets.
---

From the root run `npm run tv:audit` for all profiles or `npm run tv:audit -- legacy-hd` for a focused diagnostic. Read .tv-artifacts/audit.json and tools/tv/budgets.json.

- Report startup samples, navigation p95, first moving frame proxy, script bytes, Chrome version, viewport and CPU slowdown. Compare changes on the same host with matching settings. Treat 4K as a layout stress profile.
- For a startup regression inspect synchronous parsing, oversized images and accidental network requests. For slow focus inspect layout reads, repaint-heavy styles and duplicate handlers. For playback inspect source assignment, codec and teardown. Validate a fix with the same command.
- Record a failed run even if a repeat passes. Never loosen a budget silently. Flag missing or invalid measurements. Distinguish simulated frame timing from TV latency, and refer to docs/performance.md for device measurements. Keep reports local unless requested.
