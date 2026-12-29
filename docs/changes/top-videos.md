# Top Videos

## Requirement
Show a curated Top Videos section in the existing library. Use only packaged catalog entries. Exclude popularity tracking, new streams and changes to playback or permissions.

## Acceptance criteria
- Start offline on Flower in Bloom. Show Passing Traffic, Neon Horizon and City Walk under Top Videos, each once.
- Down then Right selects Neon Horizon. OK advances the local video clock. Pause stops it, Play resumes it and Back restores that tile. Up returns to City Road.
- Existing row edges, seek, loop, interruption recovery and unavailable stream retry still work.
- With no picks, hide the heading and retain all six tiles, including playable offline Neon Horizon. With no catalog, ignore OK and allow Back.
- On a two-tile row, Right stops at the second tile. Vertical movement targets the same column or the last available tile. Reordered tiles play and restore focus by catalog identity.

## Architecture
Compatible. TV1 keeps the classic widget and Tizen 4 baseline. TV2 keeps curation in clips.js and reuses six local posters without startup requests. TV3 preserves the three columns and key mapping by grouping existing rows in place. TV4 reuses the single player and its cleanup. TV5 adds no privileges or data collection. CI1 leaves tooling outside the widget and merge with humans.

## Plan
Add failing browser coverage in tests/player.test.cjs. Group tiles in app/index.html and app/player.js from app/clips.js selections. Fit the heading in app/player.css. Check row boundaries, absent picks and empty catalog, run npm test and tv:verify and inspect captures for clipping and focus.

For the review fixes, test empty curation at initialization and uneven rows before separating catalog membership from picks in app/clips.js. In app/player.js build navigation rows per section and preserve catalog indices for playback and Back. Repeat the full local checks and review the diff.

## Verification
Node 22.13.1 and desktop Chrome 159.0.8154.113. Installed locked dependencies with `npm ci --ignore-scripts`. Before implementation the heading assertion failed and empty startup and selection raised errors. After implementation `npm test` passed 20/20 and `npm run tv:verify` passed with unchanged budgets.

- On 92dbcc3 the new startup fixture produced only three tiles, and Down in a reordered layout stayed on Passing Traffic. The fixed tests set picks to empty at declaration, verify all six tiles and play Neon Horizon. A separate empty catalog verifies inert selection and Back.
- Two tiles above three now stop Right at the edge. Tests cover both catalog order and reordered rows, Up from column three to column two, and selection and Back on City Road after a blocked request. Two additional 720p captures confirmed visible focus after offline playback with no picks and with uneven reordered rows.
- Browser tests verified the visible heading between rows, titles, initial focus, boundaries, Down → Right → OK, moving offline media, pause, resume, seek, loop, Back focus, background recovery and retry.
- An additional intercepted Chrome run verified Passing Traffic and City Walk requested their respective 15s and 30s URLs twice each with retry and restored focus on return. No live stream playback was tested.
- Inspected 32 gallery captures across the profiles below. The heading, titles and focus ring fit, including after return. Loading and failure are simulated. The empty gallery frame removes the grid contents and is separate from the browser fixture tests.
- Legacy HD memory check passed 25 cycles and 10 suspensions. From cycles 5 to 25, nodes stayed at 343, listeners at 36 and JS heap grew 33,128 bytes. One player, six posters at the 5,529,600-byte decoded budget, 8,873 script bytes and zero startup HTTP requests.

Desktop timings in ms, rounded to one decimal. Focus uses 100 horizontal inputs and playback measures the first advancing local media clock with video width.

| Profile and slowdown | Five starts | Focus p95 | Playback |
| --- | --- | ---: | ---: |
| 1280×720 6× | 855.8, 142.3, 329.6, 319.1, 224.1 | 34.3 | 416.7 |
| 1920×1080 4× | 315.9, 81.1, 81.0, 82.1, 98.3 | 34.7 | 252.7 |
| 1920×1080 1× | 130.8, 49.0, 47.7, 48.5, 48.5 | 34.0 | 30.2 |
| 3840×2160 1× layout stress | 90.3, 47.4, 48.8, 49.0, 48.6 | 33.5 | 42.0 |

The 6× HD slowest startup and playback rose from 271.4 and 124.2 ms on 92dbcc3 to 855.8 and 416.7 ms. Both remain below the 3,000 ms limits. These individual desktop runs do not establish the cause or predict device timing.

Before release, check safe margins, remote latency and Back, offline launch, live playback and retry, suspend/resume and decoder memory on the oldest supported TV and a current model. Signing and installation remain with the maintainer.

## Rollback
Revert the review fix first, then the original feature commit. No persisted state or migration.
