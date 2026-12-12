# Handoff: real app demo videos for v1su4.com

For a Claude Code session on Gonzalez's PC, run from the root of this repo
(`gordo-v1su4/v1su4-hub-ai-portfolio`). Written Dec 11 2026.

## Paste this into Claude Code

> Read `docs/HANDOFF-demo-videos.md` and do it. Record the real app demos with
> `scripts/record-demos`, check every video, fix any click path that misfires, then
> push to main. After that, use /brag on the recorded footage for a launch video.

---

## Goal

When a visitor scrolls through the projects on the v1su4.com home page, each project
should play a video of its app **really being used**: a cursor clicking around,
videos playing, the scrubber moving, views switching. The videos play on their own,
with no controls and no visible scroll bar.

### What Gonzalez does not want

- **No zooming or panning slideshows of screenshots.** An earlier version did this and
  he hated it: "the cheapest thing", low-res and blurry. Every frame has to come from
  the live app in a real browser.
- Nothing blurry or low-res. The target is 1920×1200, 60 fps.
- Nothing slow. Latency matters to him everywhere, so keep the files lean and leave
  the lazy-loading in `DemoVideo.svelte` as it is.

## What already exists (pushed to main)

- `scripts/record-demos/`: the recorder. It opens real Chrome with Playwright in a
  separate profile (`.demo-profile/`, git-ignored), injects a visible cursor, follows a
  scripted click path per app, captures every frame with CDP screencast, and encodes
  H.264 with ffmpeg. See its `README.md`.
  - `record.mjs`: the CLI (`--login`, `--list`, `--check`, slug filters)
  - `flows.mjs`: one click path per app
  - `cursor.mjs`: the visible cursor overlay
- `src/data/demos.json`: slug → `/video/demos/<slug>.mp4`. The recorder writes it.
  It is empty now (`{}`).
- `src/variations/editorial/DemoVideo.svelte`: muted, looping, plays only while its
  project is selected and on screen; poster image until it plays.
- Wired into `ProjectIndex.svelte` (desktop preview and mobile cards),
  `ProjectDetail.svelte` (project page) and `src/redesign/core/data.ts`.
- Until a recording exists, each project shows its still image, which is the live state now.

Apps with click paths: `review-room`, `pindeck`, `beatsmaxxer-pro`, `trailer-feed`,
`video-haven`. Gods and Gatekeepers is on hold, so leave it out.

## Steps

1. **Setup.** Needs Google Chrome, Node 20+ or Bun, and ffmpeg on PATH
   (`winget install ffmpeg` on Windows). Run `bun install`.
2. **Sign in, done by Gonzalez himself.** Run `bun run record-demos --login`. A Chrome
   window opens with Review Room and Pindeck. **Gonzalez types his own sign-ins**; the
   agent never types or fetches a password, and never pulls one from a password store.
   He closes the window when he's done.
3. **Dry run.** Run `bun run record-demos --check`. Watch the console for steps skipped
   with a warning (`optional … skipped`) and for "signed out" errors.
4. **Record.** Run `bun run record-demos`, or one app at a time, such as
   `bun run record-demos review-room`. Leave the Chrome window alone while it records.
   Beatsmaxxer loads its full Redline demo before recording starts, which can take a
   minute or two, and it needs the GPU (WebGPU).
5. **Check every video** in `public/video/demos/` before pushing. Pull a few frames with
   ffmpeg and look at them:
   ```sh
   ffmpeg -i public/video/demos/review-room.mp4 -vf fps=1 -q:v 3 .demo-frames/rr-%02d.jpg
   ```
   Each video should show real use from start to finish, be sharp, and show no sign-in
   page, error, loading spinner or empty screen. In Beatsmaxxer, clips should actually be
   playing and switching.
6. **Fix click paths** in `flows.mjs` when a step misses, such as a button label that
   changed. Use the app's real UI and keep each take to about 20 to 30 seconds. Re-record
   just that app.
7. **Push.** Commit `public/video/demos/*.mp4` and `src/data/demos.json` and push straight
   to `main` (Gonzalez works on main, with no PRs). Vercel deploys production from main.
   Then open https://www.v1su4.com and check that each project plays its demo when you
   scroll or hover to it.

## Then: /brag launch video (optional, after the demos are live)

The `brag` plugin is installed in Claude Code on this PC (Oct 2026, at
`~/.claude/plugins/cache/brag/brag/<version>/skills/`). `/brag` uses Hyperframes;
`/brag-slim` is the lighter route. Gonzalez found brag-slim weak before, so prefer
`/brag --full` if Hyperframes is available (`npx hyperframes doctor`).

- Build it from the **real recordings** in `public/video/demos/` as its footage. No
  screenshot slideshows and no fake UI mock-ups.
- Write output to a fresh `brag-output-<timestamp>/` folder outside `public/`, and
  don't commit it unless Gonzalez asks.
- Don't replace the site demos with the brag video. Show it to Gonzalez first.
- Only claim what the footage shows. Leave out any performance numbers that weren't measured.

## Rules for the agent

- The flows only browse: never upload, create, rate, approve, share or delete anything
  in his apps. Uploading would put real files into his library, so ask him first.
- Gonzalez enters all sign-ins himself.
- Pindeck: its latest fixes go live only after Gonzalez publishes them to Hostinger by
  hand. If the live site still shows the old version, record the other apps and leave
  Pindeck for later (`bun run record-demos pindeck`).
- Push to main, no PRs. Don't touch Gods and Gatekeepers.
- Open question for him: the small row of position dots under the home page's preview
  frame may be the "scroll bar" he saw. Ask before removing it.
