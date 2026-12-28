# Reduce memory pressure on legacy TVs

## Requirement
Keep the six-title grid usable on low-memory TVs and bound resources across playback, navigation, backgrounding and retry. Keep the Tizen 4.0 minimum, current catalog, controls and privileges. No new category or telemetry.

## Acceptance criteria
- Each local thumbnail fits within 640 × 360. Opening the library issues no HTTP requests.
- Hidden playback controls skip timeline updates. Revealing them immediately restores the current time.
- Back and suspension stop playback and release the source. Resume restores position for seekable MP4s, respects a user pause and handles load errors. Back during a reload must not restart a clip.
- Repeated visits reuse a single player. Compare DOM nodes, listeners and JavaScript heap after warm-up. Exercise a real clip and simulate key events and visibility changes in Chrome.

## Architecture
Compatible with TV1–TV5 and CI1. Keep app/player.js responsible for lifecycle, app/remote.js for keys and all instrumentation outside the widget. Reloading a remote source on return can increase startup time and network traffic. Device-specific decoder memory and media seek behavior require hardware checks.

## Plan
1. Profile the existing catalog and repeated playback. Add regression checks for lifecycle and DOM work before changing the runtime.
2. Regenerate the oversized poster from the bundled MP4, simplify CSS focus painting and skip redundant control updates.
3. Centralize release and restore behavior. Run the browser suite and repeat the profile. Document the limits and physical TV checks.

## Verification
The original app failed the new poster, hidden timeline and suspension tests. All 11 checks passed locally after the changes. The MDN stream played after a simulated background/foreground cycle in Chrome and released its source on Back. Visual review confirmed the focused poster and grid.

[Before and after measurements](../performance.md) show 33% fewer decoded poster pixels, zero hidden timeline mutations and stable listener and node counts during 35 visits. This measures browser behavior. Native memory, startup, frame timing and interruption behavior on physical TVs remain unverified.

## Rollback
Revert the performance commit to restore the previous poster, player, styles and tests. No persisted user state changes.
