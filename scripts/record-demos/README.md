# Demo recorder

Records real, in-app demo videos for v1su4.com: your own Chrome, a visible cursor clicking through
each app on a set path, every rendered frame captured, and no slides or zooms. The output is a sharp
1920×1200, 60 fps H.264 file per app.

## One-time setup (on your PC)

1. Install Google Chrome, Node 20+ (or Bun), and ffmpeg (`winget install ffmpeg` on Windows, `brew install ffmpeg` on a Mac).
2. From the repo root, run `bun install`.
3. Run `bun run record-demos --login`. A Chrome window opens with Review Room and Pindeck. Sign in to both, then close the window.
   This is a separate Chrome profile in `.demo-profile/`, which git ignores, so your normal Chrome is untouched.

## Record

```sh
bun run record-demos                 # every app
bun run record-demos review-room     # just one (see --list for names)
bun run record-demos --check         # dry run: clicks through without recording
```

Keep the Chrome window alone while it records. Each take lasts about 20–30 seconds.
Files land in `public/video/demos/<slug>.mp4` and are registered in `src/data/demos.json`.
The site picks them up automatically. Commit and push to main and they go live.

## Compact previews

After replacing a recording or its cover still, run `bun scripts/record-demos/previews.ts` to refresh the 960 × 600 WebP posters and H.264 previews. The main index switches to the full recording when its rendered width exceeds 960 physical pixels. Cut uses the compact clip on hover and the full clip when expanded. Both layouts use native video when WebGPU is unavailable and stay on the poster with reduced motion enabled.

## Changing a take

Click paths are in `flows.mjs`, one block per app. Steps wrapped in `act.optional()` are skipped
with a warning if an app's UI changes. Flows never create, rate, approve or delete anything.
To drop a demo from the site, delete its line in `src/data/demos.json`.
