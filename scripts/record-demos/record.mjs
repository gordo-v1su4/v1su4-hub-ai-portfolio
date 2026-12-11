#!/usr/bin/env node
/**
 * Records real, in-app demo videos for v1su4.com.
 *
 * It drives your installed Google Chrome (headed, so WebGPU and video decode use your GPU),
 * shows a visible cursor, clicks through each app along a scripted path (flows.mjs), and
 * captures every rendered frame through Chrome's screencast. ffmpeg then turns the frames
 * into a sharp, constant-60 fps H.264 file in public/video/demos/<slug>.mp4 and registers it
 * in src/data/demos.json, which the site reads. Commit + push and the demo is live.
 *
 * Usage (from the repo root):
 *   bun run record-demos --login            open the recording profile so you can sign in once
 *   bun run record-demos                    record every flow
 *   bun run record-demos review-room pindeck  record only these
 *   bun run record-demos --list             list flows
 *   bun run record-demos --check            run the flows without recording (selector dry run)
 *
 * Needs: Node 20+ (or Bun), Google Chrome, ffmpeg on PATH.
 */
import { chromium } from 'playwright-core';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flows } from './flows.mjs';
import { CURSOR_SCRIPT } from './cursor.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PROFILE = join(ROOT, '.demo-profile');
const FRAMES = join(ROOT, '.demo-frames');
const OUT_DIR = join(ROOT, 'public', 'video', 'demos');
const MANIFEST = join(ROOT, 'src', 'data', 'demos.json');

const W = 1920, H = 1200, FPS = 60;
const MAX_SECONDS = 32;

const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const wanted = args.filter((a) => !a.startsWith('--'));

if (flag('--list')) {
  for (const f of flows) console.log(`${f.slug.padEnd(26)} ${f.url}${f.needsLogin ? '   (needs --login once)' : ''}`);
  process.exit(0);
}

if (!flag('--check') && !flag('--login')) {
  const ff = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
  if (ff.status !== 0) { console.error('ffmpeg was not found on PATH. Install it (winget install ffmpeg / brew install ffmpeg) and run again.'); process.exit(1); }
}

const context = await chromium.launchPersistentContext(PROFILE, {
  channel: 'chrome',
  headless: false,
  viewport: { width: W, height: H },
  deviceScaleFactor: 1,
  colorScheme: 'dark',
  args: ['--autoplay-policy=no-user-gesture-required', '--hide-scrollbars', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--disable-features=Translate'],
  ignoreDefaultArgs: ['--mute-audio'],
});

if (flag('--login')) {
  const page = context.pages()[0] ?? await context.newPage();
  const logins = flows.filter((f) => f.needsLogin);
  for (const [i, f] of logins.entries()) {
    const tab = i === 0 ? page : await context.newPage();
    await tab.goto(f.url).catch(() => {});
  }
  console.log('\nSign in to each tab that asks (Review Room, Pindeck). This is a separate Chrome profile kept in .demo-profile/ (git-ignored).');
  console.log('Close the Chrome window when you are done.\n');
  await new Promise((r) => context.on('close', r));
  process.exit(0);
}

await context.addInitScript(CURSOR_SCRIPT);

const selected = wanted.length ? flows.filter((f) => wanted.includes(f.slug)) : flows;
if (!selected.length) { console.error(`No flow named ${wanted.join(', ')}. Try --list.`); process.exit(1); }

const manifest = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : {};
mkdirSync(OUT_DIR, { recursive: true });
const results = [];

for (const flow of selected) {
  console.log(`\n▶ ${flow.slug}`);
  const page = await context.newPage();
  const dir = join(FRAMES, flow.slug);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const act = makeActions(page);
  let rec = null;
  try {
    await page.goto(flow.url, { waitUntil: 'domcontentloaded' });
    await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
    if (flow.needsLogin && (await flow.isSignedOut?.(page))) throw new Error('signed out — run `bun run record-demos --login` and sign in first');
    if (flow.prepare) await flow.prepare(act, page);
    await act.wait(600);
    if (!flag('--check')) rec = await startScreencast(page, dir);
    await flow.run(act, page);
    await act.wait(400);
    if (rec) {
      const frames = await rec.stop();
      const out = join(OUT_DIR, `${flow.slug}.mp4`);
      encode(frames, dir, out);
      manifest[flow.slug] = `/video/demos/${flow.slug}.mp4`;
      results.push(`${flow.slug}: ${(statSync(out).size / 1e6).toFixed(1)} MB, ${frames.length} frames`);
    } else results.push(`${flow.slug}: ok (check only)`);
  } catch (err) {
    if (rec) await rec.stop().catch(() => {});
    results.push(`${flow.slug}: FAILED — ${err.message.split('\n')[0]}`);
  } finally {
    await page.close().catch(() => {});
  }
}

if (!flag('--check')) writeFileSync(MANIFEST, JSON.stringify(Object.fromEntries(Object.entries(manifest).sort()), null, 2) + '\n');
await context.close();
rmSync(FRAMES, { recursive: true, force: true });
console.log('\n' + results.join('\n'));
if (!flag('--check')) console.log('\nDone. Check the files in public/video/demos/, then commit and push to main.');

// ---------------------------------------------------------------------------

async function startScreencast(page, dir) {
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  let n = 0;
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    const file = `f${String(n++).padStart(6, '0')}.jpg`;
    writeFileSync(join(dir, file), Buffer.from(data, 'base64'));
    frames.push({ file, t: metadata.timestamp });
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 94, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  return {
    async stop() {
      await cdp.send('Page.stopScreencast').catch(() => {});
      await new Promise((r) => setTimeout(r, 300));
      await cdp.detach().catch(() => {});
      return frames;
    },
  };
}

/** Frames arrive only when the screen changes; hold each one until the next so timing stays real. */
function encode(frames, dir, out) {
  if (frames.length < 2) throw new Error('no frames were captured');
  const t0 = frames[0].t;
  const kept = frames.filter((f) => f.t - t0 <= MAX_SECONDS);
  const lines = ['ffconcat version 1.0'];
  kept.forEach((f, i) => {
    const next = kept[i + 1];
    const d = next ? Math.max(1 / FPS, next.t - f.t) : 0.5;
    lines.push(`file '${f.file}'`, `duration ${d.toFixed(4)}`);
  });
  lines.push(`file '${kept[kept.length - 1].file}'`);
  const list = join(dir, 'list.ffconcat');
  writeFileSync(list, lines.join('\n'));
  const r = spawnSync('ffmpeg', [
    '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', list,
    '-vf', `scale=${W}:${H}:flags=lanczos:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2:color=0x0a0a0b,fps=${FPS}`,
    '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '22', '-tune', 'animation',
    '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-movflags', '+faststart', out,
  ], { stdio: 'inherit' });
  if (r.status !== 0) throw new Error('ffmpeg failed');
}

/** Human-paced actions with a visible, eased cursor. */
function makeActions(page) {
  let pos = { x: W * 0.55, y: H * 0.5 };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  async function moveTo(x, y, ms) {
    const from = { ...pos };
    const dist = Math.hypot(x - from.x, y - from.y);
    const dur = ms ?? Math.min(900, 260 + dist * 0.45);
    const steps = Math.max(8, Math.round(dur / 16));
    for (let i = 1; i <= steps; i++) {
      const k = ease(i / steps);
      await page.mouse.move(from.x + (x - from.x) * k, from.y + (y - from.y) * k);
      await sleep(dur / steps);
    }
    pos = { x, y };
  }
  async function center(loc, opts = {}) {
    const l = loc.first();
    await l.waitFor({ state: 'visible', timeout: opts.timeout ?? 8000 });
    await l.scrollIntoViewIfNeeded().catch(() => {});
    const b = await l.boundingBox();
    if (!b) throw new Error('element has no box');
    return { x: b.x + b.width * (opts.fx ?? 0.5), y: b.y + b.height * (opts.fy ?? 0.5), b };
  }
  return {
    wait: sleep,
    async hover(loc, opts) { const c = await center(loc, opts); await moveTo(c.x, c.y); await sleep(opts?.after ?? 350); },
    async click(loc, opts = {}) {
      const c = await center(loc, opts);
      await moveTo(c.x, c.y);
      await sleep(120);
      await page.mouse.down(); await sleep(70); await page.mouse.up();
      if (opts.double) { await sleep(90); await page.mouse.down(); await sleep(60); await page.mouse.up(); }
      await sleep(opts.after ?? 900);
    },
    async dblclick(loc, opts = {}) { return this.click(loc, { ...opts, double: true }); },
    /** Drag horizontally across an element (scrubbers, sliders), from fraction `from` to `to` of its width. */
    async scrub(loc, from = 0.1, to = 0.7, ms = 1400, opts = {}) {
      const { b } = await center(loc, opts);
      const y = b.y + b.height / 2;
      await moveTo(b.x + b.width * from, y);
      await page.mouse.down();
      await moveTo(b.x + b.width * to, y, ms);
      await page.mouse.up();
      await sleep(opts.after ?? 700);
    },
    /** Glide over an element without clicking (hover-scrub thumbnails). */
    async sweep(loc, ms = 1600, opts = {}) {
      const { b } = await center(loc, opts);
      const y = b.y + b.height * 0.5;
      await moveTo(b.x + b.width * 0.12, y);
      await moveTo(b.x + b.width * 0.88, y, ms);
      await sleep(opts.after ?? 300);
    },
    async scroll(dy, ms = 1200) {
      const steps = Math.max(10, Math.round(ms / 16));
      let done = 0;
      for (let i = 1; i <= steps; i++) {
        const target = dy * ease(i / steps);
        await page.mouse.wheel(0, target - done);
        done = target;
        await sleep(ms / steps);
      }
      await sleep(300);
    },
    async key(k, after = 700) { await page.keyboard.press(k); await sleep(after); },
    async moveTo(x, y, ms) { return moveTo(x, y, ms); },
    /** Run a step but keep the take going if this app's UI changed. */
    async optional(label, fn) {
      try { await fn(); } catch (e) { console.warn(`  · skipped "${label}": ${e.message.split('\n')[0]}`); }
    },
  };
}
