# Samsung TV performance and review checklist

## What we can verify locally

The six-tile home screen loads from disk. The Chrome suite blocks HTTP and HTTPS, checks for unexpected startup requests, plays the bundled MP4, and exercises Pause, Play, seek, loop, Back and failed streaming. Repeating playback three times checks that one video element remains and its source is released. It cannot prove that the TV decoder returned its memory.

### Budget images by pixels

The six JPEGs currently occupy 626,408 bytes. Five are 640 × 360 and one is 1280 × 720. If all decode at full resolution to four bytes per pixel, their pixel data totals 8,294,400 bytes (7.91 MiB). This is an estimate. GPU copies, video buffers and browser overhead are separate.

First optimization to evaluate on hardware: export the sunset poster at 640 × 360 and compare focus sharpness and peak memory. That would cut the estimated pixel footprint by 2,764,800 bytes (2.64 MiB). Check cropped artwork on the target resolution before replacing assets. [Samsung’s memory guide](https://developer.samsung.com/smarttv/develop/guides/web-app-memory-optimization-guide.html) explains decoded image size, bounded lists and media cleanup.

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
