# Top Videos

## Requirement
Show a curated Top Videos section in the existing library. Use only packaged catalog entries. Exclude popularity tracking, new streams and changes to playback or permissions.

## Acceptance criteria
- Start offline on Flower in Bloom. Show Passing Traffic, Neon Horizon and City Walk under Top Videos, each once.
- Down then Right selects Neon Horizon. OK advances the local video clock. Pause stops it, Play resumes it and Back restores that tile. Up returns to City Road.
- Existing row edges, seek, loop, interruption recovery and unavailable stream retry still work.
- With no picks, hide the heading and keep the library navigable. With no catalog, ignore OK and allow Back.

## Architecture
Compatible. TV1 keeps the classic widget and Tizen 4 baseline. TV2 keeps curation in clips.js and reuses six local posters without startup requests. TV3 preserves the three columns and key mapping by grouping existing rows in place. TV4 reuses the single player and its cleanup. TV5 adds no privileges or data collection. CI1 leaves tooling outside the widget and merge with humans.

## Plan
Add failing browser coverage in tests/player.test.cjs. Group tiles in app/index.html and app/player.js from app/clips.js selections. Fit the heading in app/player.css. Check row boundaries, absent picks and empty catalog, run npm test and tv:verify and inspect captures for clipping and focus.

## Verification
Node 22.13.1 and desktop Chrome 159.0.8154.113. Installed locked dependencies with `npm ci --ignore-scripts`. Before implementation the heading assertion failed and empty startup and selection raised errors. After implementation `npm test` passed 17/17 and `npm run tv:verify` passed with unchanged budgets.

- Browser tests verified the visible heading between rows, titles, initial focus, boundaries, Down → Right → OK, moving offline media, pause, resume, seek, loop, Back focus, background recovery and retry. Injected catalog fixtures verified hidden empty picks with working offline selection and empty startup with inert selection and functioning Back.
- An additional intercepted Chrome run verified Passing Traffic and City Walk requested their respective 15s and 30s URLs twice each with retry and restored focus on return. No live stream playback was tested.
- Inspected 32 gallery captures across the profiles below. The heading, titles and focus ring fit, including after return. Loading and failure are simulated. The empty gallery frame removes the grid contents and is separate from the browser fixture tests.
- Legacy HD memory check passed 25 cycles and 10 suspensions. From cycles 5 to 25, nodes stayed at 343, listeners at 36 and JS heap grew 33,164 bytes. One player, six posters at the 5,529,600-byte decoded budget, 8,287 script bytes and zero startup HTTP requests.

Desktop timings in ms, rounded to one decimal. Focus uses 100 horizontal inputs and playback measures the first advancing local media clock with video width.

| Profile and slowdown | Five starts | Focus p95 | Playback |
| --- | --- | ---: | ---: |
| 1280×720 6× | 271.4, 81.7, 65.0, 63.5, 83.2 | 34.1 | 124.2 |
| 1920×1080 4× | 179.2, 65.1, 66.7, 65.0, 65.3 | 34.3 | 64.2 |
| 1920×1080 1× | 104.5, 48.9, 48.3, 47.9, 48.8 | 34.2 | 134.8 |
| 3840×2160 1× layout stress | 145.8, 47.9, 48.2, 47.7, 47.9 | 34.1 | 189.1 |

Before release, check safe margins, remote latency and Back, offline launch, live playback and retry, suspend/resume and decoder memory on the oldest supported TV and a current model. Signing and installation remain with the maintainer.

## Rollback
Revert the feature commit. No persisted state or migration.
