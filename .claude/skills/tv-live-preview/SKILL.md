---
name: tv-live-preview
description: Inspect Dusk Player on simulated HD, Full HD and 4K TV screens. Drive the live remote and verify screenshots, clipping, focus, playback and recovery.
---

Run from the repository root with Node 22 and Chrome. See docs/tv-skills.md for profiles and evidence paths.

- For interactive inspection run `npm run tv:live` and open the printed loopback URL. Switch resolutions, try the remote buttons and keyboard, and reload the widget after edits. Stop only servers you started unless the user wants the preview left open.
- For repeatable evidence run `npm run tv:preview` or `npm run tv:preview -- legacy-hd`. Inspect the generated gallery under .tv-artifacts/preview/. Review home, focused tile, loading, active playback, pause, return and simulated network error. Empty catalog is a diagnostic fixture. Report unsupported states honestly.
- Check safe margins, legibility from a distance, title truncation, overlay overlap, visible selection and restored focus. Automated geometry checks cannot judge contrast or visual hierarchy. Look at the images before calling the layout verified.
- Report the profile dimensions and evidence files. CPU slowdown applies to automated capture only. Use docs/performance.md for the separate real-TV procedure. Never install on a TV from this skill.
