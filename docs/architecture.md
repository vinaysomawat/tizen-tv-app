# Dusk Player architecture

The TV loads app/index.html from a signed widget. Local scripts populate a three-column library. Selecting a tile assigns a URL to the single video element. Back releases it and restores grid focus. The optional preview server and test runner live outside the package.

| Rule | Boundary | How to verify |
| --- | --- | --- |
| TV1 | Ship only app/. Use vanilla HTML, CSS and classic JavaScript compatible with the declared Tizen 4.0 baseline. Preserve DuskPlay01.Player and the tv-samsung profile. | Open index.html directly and inspect config.xml. Confirm changes to platform APIs on a target TV. |
| TV2 | app/clips.js owns titles, durations, sources and thumbnails. No network requests on library startup. Bundle thumbnails and a playable offline video. Remote MP4s use HTTPS and explicit matching origins in config.xml. | Compare manifest origins with the catalog. Test with network requests blocked. |
| TV3 | app/remote.js maps input. app/player.js handles screen behavior. Keep grid columns and CSS synchronized. Preserve four-way navigation, OK, media keys, Back and browser controls. | Test row edges, playback, return focus and TV exit. |
| TV4 | One video element. Release the media source on Back, backgrounding and errors. Restore position on return when seekable, resume only if previously playing and allow retry. | Exercise seek, loop, background, retry and teardown. |
| TV5 | Current privileges are internet and tv.inputdevice. No credentials, analytics, account data or signing material in the widget or repository. | Review permissions, file list and new data flows. |
| CI1 | Development tools stay outside app/. PR checks run without secrets or write permissions. Agents may propose changes and request review. Humans control merge. | Inspect workflows, branch rules and PR review evidence. |

Chrome tests simulate remote events. They cannot certify hardware codecs, TV firmware, DUID signing or installation. Record these separately when relevant.
