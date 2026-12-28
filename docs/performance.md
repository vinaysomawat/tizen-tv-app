# Samsung TV performance and review checklist

## What we can verify locally

The six-tile home screen loads from disk. Run `npm test` with Chrome installed. Tests intercept network traffic, validate thumbnails and compare browser resource counters after 5 and 25 playback cycles. After forced garbage collection the test allows up to two extra listeners and ten extra nodes for browser bookkeeping. This catches steady per-visit growth. It cannot measure a TV’s native decoder or GPU memory.

### Legacy TV measurements

The minimum target remains [Tizen 4.0, Chromium M56](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html). The following measurements are from desktop Chrome at 1920 × 1080 with the same local MP4 and test harness. The baseline is d6186e4.

| Metric | Baseline | Optimized |
| --- | ---: | ---: |
| Six JPEGs on disk | 626,408 bytes | 561,386 bytes |
| Full-resolution decoded pixels at four bytes each | 7.91 MiB | 5.27 MiB |
| Timeline mutations for 100 hidden timeupdate events | 201 | 0 |
| JavaScript event listeners after 35 visits | 33 | 23 |
| DOM nodes after 35 visits | 331 | 331 |

The poster estimate excludes browser caches, alignment and GPU copies. Each thumbnail is limited to 640 × 360 and the six-tile home screen to 1,382,400 pixels. If the library grows, bound the visible window before raising that budget. See [Samsung’s memory guide](https://developer.samsung.com/smarttv/develop/guides/web-app-memory-optimization-guide.html).

To repeat the longer profile, open the offline clip, wait for the controls to hide, count timeline mutations with MutationObserver during 100 synthetic timeupdate events and return to the grid. Repeat OK and Back 35 times, waiting for playback to advance and the video to reach HAVE_NOTHING on return. At cycles 5, 15, 25 and 35, wait 250 ms, collect garbage with Chrome DevTools and sample DOM counters and used JS heap. The optimized run held at 331 nodes and 23 listeners. Used heap settled at 1,398,888 bytes for both final samples. The baseline also stabilized, so this test did not demonstrate an existing growing JS leak.

### Playback lifecycle

The player pauses, removes the source and calls load() on Back, error or a switch away. On [visibility changes](https://developer.samsung.com/smarttv/develop/guides/fundamentals/multitasking.html) it keeps the position and play intent in memory, then reloads on return. A paused clip stays paused. Restoring a stream may need another network request and a seekable server. TVs that terminate the app instead of suspending it start fresh. Validate interruptions with physical hardware.

### Keep the first interaction responsive

- Render visible titles and local artwork first. Start streaming on selection. For a longer catalog, load only visible and nearby artwork, reuse tiles and keep focus stable when recycling rows. Six items do not justify a virtualization dependency.
- Map keys once, keep the directional path synchronous and update only affected elements. Prefer transform and opacity for focus animation. Measure before adding shadows or larger artwork. Evaluate batch registration of optional media keys with per-key fallback on the oldest device. See [Samsung remote input](https://developer.samsung.com/smarttv/develop/guides/user-interaction/remote-control.html).
- Keep a single video element, handle rejected play promises and release the source on Back. Use the [HTML video API](https://developer.samsung.com/smarttv/develop/guides/multimedia/media-playback/using-video-elements.html) for the current MP4s. Revisit media APIs and codec support if streaming requirements change.

## Device validation before release

Use a signed build on the oldest supported model available and one current model. Record commit, model, firmware, resolution, connection and clip. Compare base and candidate under identical conditions. The sample counts below are project proposals, not Samsung certification limits.

| Probe | Procedure | Evidence to put in the PR |
| --- | --- | --- |
| Cold launch | Fully close and relaunch five times offline. Measure launch to a visible, responsive first tile. | Median and slowest in milliseconds, plus a screenshot of initial focus |
| Remote latency | Navigate 30 times including row boundaries. Record input to visible focus change using high-frame-rate video or instrumentation. | Median and p95, lost keys and unexpected wrapping |
| Playback | Start the local clip five times, then a stream. Measure OK to first moving frame. Press physical Play, Pause and Back. | Local and network times separately, visible pause, resume and restored focus |
| Memory | Repeat play, Back and background/foreground 20 times. Compare settled memory, DOM nodes and listeners after warm-up and at the end. | Trend and retained objects. Investigate steady growth before release |
| Recovery | Disconnect the network before choosing a stream. Retry, return and choose the offline clip. | Visible recovery action and successful offline playback |

Use [Samsung’s TV debugging instructions](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html) for Web Inspector. Repeat timing measurements without the inspector attached. Block release on broken navigation, stalled offline playback or persistent resource growth. Establish device-specific timing budgets from a measured baseline.

## AI review practice

Start from a reproducible request with pass and failure cases. Give the agent repository conventions and a bounded scope. Keep review instructions close to the affected code. Require tests that observe user-visible behavior and inspect the latest review before sign-off. Recheck changes to agent instructions, workflows and permission boundaries manually. See [GitHub’s task guidance](https://docs.github.com/en/copilot/tutorials/cloud-agent/get-the-best-results) and [Codex review instructions](https://developers.openai.com/codex/integrations/github/).
