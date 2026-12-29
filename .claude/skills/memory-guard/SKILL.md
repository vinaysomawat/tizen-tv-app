---
name: memory-guard
description: Check Dusk Player for retained DOM nodes, event listeners, timers, video sources, JavaScript heap growth and oversized posters after repeated remote navigation and playback.
---

Run `npm run tv:memory` at the repository root. Read .tv-artifacts/memory.json and tools/tv/budgets.json. Use the existing npm tests for retry, paused resume and interruption races.

1. Check the initial thumbnail and script budgets, HTTP count and single-player invariant before stressing playback.
2. Compare post-GC samples against warm-up. Inspect listener and node counts, JS heap bytes, timer cleanup, focus, and source release on Back and suspension. Stop the run on the first hard violation. Do not retry repeatedly or increase limits to obtain a pass.
3. For growth, reproduce with the same branch, Chrome build and profile. Inspect timer owners, detached elements, closures, listeners, async callbacks and media teardown. Add a failing regression test before the smallest fix and rerun.
4. Return measured deltas, failure cycle and report path. A desktop pass cannot certify native decoder memory, GPU allocations or low-memory termination. Require a separate monitored hardware run before release. Do not stress a physical TV automatically.
