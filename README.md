# Dusk Player

A vanilla JavaScript app for Samsung Tizen TVs with five online sample videos from MDN and [SampleLib](https://samplelib.com/sample-mp4.html). Choose Neon Horizon for offline playback. Each selection loops and plays muted.

## Contributor workflow

Start with [CONTRIBUTING.md](CONTRIBUTING.md) and [agent instructions](AGENTS.md). A written request becomes a [feature spec](docs/change-template.md), a tested branch and a reviewed PR. See the [Phase 1 example](docs/changes/phase-one-guide.md) and [Samsung TV performance checklist](docs/performance.md). Only the maintainer approves, merges and deploys.

### Use Claude Code

From the repository root, run `claude auth login` if signed out, then start `claude`. [CLAUDE.md](CLAUDE.md) imports [AGENTS.md](AGENTS.md) using [Claude Code’s project instructions](https://code.claude.com/docs/en/memory). Edit the shared rules in AGENTS.md. Use `/memory` to inspect loaded instructions.

Try this read-only first request.

> Plan only. Check the architecture and propose a test for restoring focus after pressing Back. Do not change files or open a PR.

To deliver a change, provide the requirement and ask for a PR. Use an authenticated GitHub integration or GitHub CLI for publishing. Both agents use the same tests, Codex review and human approval process.

## Preview

Use the [four shared Codex and Claude Code skills](docs/tv-skills.md) for feature development, TV preview, memory checks and performance audits. Run `npm run tv:live` for the [interactive remote](http://127.0.0.1:5174/tv) or `npm run tv:verify` for automated checks and a screenshot gallery.

Open [app/index.html](app/index.html) in Chrome. No build or server is required. Click a title or use the keyboard.

| TV remote | Desktop | Action |
| --- | --- | --- |
| Directional pad in library | Arrow keys | Select a title |
| OK in library | Enter or click | Start video |
| OK or Play/Pause | Enter, Space or click | Toggle playback |
| Left / Right | Left / Right | Seek five seconds |
| Up / Down | Up / Down | Show controls |
| Back | Escape or Backspace | Return to library, then exit on TV |

## Development

Edit the files under `app/` and refresh the browser. No package installation or JavaScript build is needed. For an optional HTTP preview, run `npm run dev` with Node.js 22 installed and open [the local server](http://127.0.0.1:5173/).

- [index.html](app/index.html) contains the library and player markup.
- [player.js](app/player.js) handles navigation, playback and controls.
- [remote.js](app/remote.js) maps keyboard and TV remote events.
- [player.css](app/player.css) styles both screens.

## Run on a Samsung TV

Use Tizen Studio with the Samsung TV extension, a signing profile for your target, and a connected TV in developer mode or a TV emulator. With the Tizen CLI on your PATH, run these commands from the repository root. Replace PROFILE and TARGET with your certificate profile and device name.

```sh
tizen build-web -- app
tizen package -t wgt -s PROFILE -- app/.buildResult
tizen install -n "Dusk Player.wgt" -t TARGET -- app/.buildResult
tizen run -p DuskPlay01.Player -t TARGET
```

Use the actual package filename printed by the packaging command if it differs.

## Change the videos

Edit the clips array in [app/clips.js](app/clips.js). Each tile uses a title, source label, duration, video URL or filename, and a local thumbnail in app/thumbs. The grid loads without contacting the video hosts. For a new host, add its HTTPS origin to [app/config.xml](app/config.xml) using an access element. Rebuild and reinstall to update the TV.

## Request a change

Describe the requirement to Codex or Claude Code in this repository. It will check the [architecture](docs/architecture.md), propose a plan, implement and test the change, open a PR and request Codex review. A human owns the merge. See [delivery and GitHub setup](docs/delivery.md) for activation, test commands and approval settings.
