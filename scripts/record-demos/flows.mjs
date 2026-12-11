/**
 * Click paths for each app demo. Each flow:
 *   slug       file name + key in src/data/demos.json (matches the project slug on v1su4.com)
 *   url        where recording starts
 *   needsLogin true → sign in once with `bun run record-demos --login`
 *   prepare    runs BEFORE recording starts (loading demo media, dismissing banners)
 *   run        the take itself; keep it ~20–30 s
 *
 * Steps wrapped in act.optional() are skipped with a warning if an app's UI changes,
 * so one renamed button never ruins a whole take. Nothing here creates, edits,
 * rates, approves or deletes anything in the apps.
 */
export const flows = [
  {
    slug: 'review-room',
    url: 'https://review.v1su4.dev/',
    needsLogin: true,
    isSignedOut: (page) => page.url().includes('sign-in'),
    async run(act, page) {
      const role = (r, o) => page.getByRole(r, o);
      await act.wait(800);
      await act.optional('hover-scrub a thumbnail', () => act.sweep(role('button', { name: /^Open / }).nth(1), 1800));
      await act.click(role('button', { name: /^Open / }).first(), { after: 1200 });
      await act.optional('play', () => act.click(role('region', { name: 'Media viewer' }).getByRole('button', { name: 'Play' }), { after: 2600 }));
      await act.optional('scrub timeline', () => act.scrub(role('slider', { name: 'Video timeline' }), 0.05, 0.62, 1600, { after: 2200 }));
      await act.optional('table view', () => act.click(role('button', { name: 'Table view' }), { after: 1700 }));
      await act.optional('list view', () => act.click(role('button', { name: 'List view' }), { after: 1400 }));
      await act.optional('grid view', () => act.click(role('button', { name: 'Grid view' }), { after: 1000 }));
      await act.optional('next asset', () => act.click(role('button', { name: 'Next asset' }), { after: 1200 }));
      await act.optional('play next', () => act.click(role('region', { name: 'Media viewer' }).getByRole('button', { name: 'Play' }), { after: 3000 }));
      await act.optional('open a collection', () => act.click(role('navigation', { name: 'Projects' }).getByRole('button', { name: /connected to/ }).first(), { after: 1800 }));
      await act.optional('scroll media', () => act.scroll(500, 1400));
    },
  },
  {
    slug: 'pindeck',
    url: 'https://www.pindeck.dev/',
    needsLogin: true,
    isSignedOut: async (page) => (await page.getByRole('heading', { name: 'Welcome back' }).count()) > 0,
    async run(act, page) {
      const tile = page.locator('[role="button"].group');
      await act.key('g', 1200);
      await act.optional('hover tiles', async () => { await act.hover(tile.nth(0)); await act.hover(tile.nth(2)); await act.hover(tile.nth(4)); });
      await act.optional('scroll gallery', () => act.scroll(700, 1600));
      await act.optional('open image', () => act.click(tile.nth(3), { after: 2200 }));
      await act.key('Escape', 600);
      await act.key('b', 1300);
      await act.optional('open board', () => act.dblclick(page.locator('[role="button"][title^="Double-click to open"]').first(), { after: 2200 }));
      await act.key('d', 1300);
      await act.optional('open deck', () => act.click(page.getByRole('button', { name: /deck|untitled/i }).first(), { after: 2200 }));
      await act.optional('present', async () => {
        await act.click(page.getByRole('button', { name: /^Present$|Present Live/ }).first(), { after: 1800 });
        for (let i = 0; i < 4; i++) await act.key('ArrowRight', 1500);
        await act.key('Escape', 900);
      });
    },
  },
  {
    slug: 'beatsmaxxer-pro',
    url: 'https://www.beatsmaxxing.com/',
    async prepare(act, page) {
      // Load the public Redline demo (song, ten clips, finished arrangement) before the take starts.
      await act.optional('close access gate', () => page.getByRole('button', { name: 'BACK TO DEMO' }).click({ timeout: 2000 }));
      await page.getByRole('button', { name: /^WORKFLOW/ }).click();
      await page.getByRole('button', { name: /COMPLETE PERFORM DEMO/ }).click({ timeout: 20000 });
      await page.getByRole('button', { name: /^LOADING/ }).waitFor({ timeout: 5000 }).catch(() => {});
      await page.getByRole('button', { name: /^LOADING/ }).waitFor({ state: 'detached', timeout: 180000 });
      await act.wait(4000); // clips settle into GPU memory
    },
    async run(act, page) {
      const role = (r, o) => page.getByRole(r, o);
      await act.click(role('button', { name: 'PLAY' }), { after: 4000 });
      for (const n of [3, 6, 7, 10, 1]) {
        await act.optional(`PGM source ${n}`, () => act.click(role('button', { name: new RegExp(`^PGM source ${n}:`) }), { after: 1800 }));
      }
      await act.optional('timing view', () => act.click(role('button', { name: 'TIMING' }), { after: 3200 }));
      await act.optional('arrange view', () => act.click(role('button', { name: 'ARRANGE' }), { after: 3500 }));
      await act.optional('perform view', () => act.click(role('button', { name: 'PERFORM' }), { after: 3500 }));
    },
  },
  {
    slug: 'trailer-feed',
    url: 'https://trailerfeed.video/',
    async run(act, page) {
      const btn = (name) => page.getByRole('button', { name });
      await act.wait(900);
      await act.optional('hover tiles', async () => { await act.hover(btn('Specimen')); await act.hover(btn('Neon Afterlife')); });
      await act.click(btn('Delivery'), { after: 3200 });
      await act.optional('take 1', () => act.click(page.getByRole('region', { name: 'Takes' }).getByRole('button', { name: 'Take 1' }), { after: 2600 }));
      await act.optional('scrub', () => act.scrub(page.getByRole('slider', { name: 'Seek' }), 0.1, 0.55, 1500, { after: 2200 }));
      await act.optional('next take', () => act.click(btn('Next take'), { after: 2400 }));
      await act.optional('another trailer', () => act.click(btn('Cold Chain'), { after: 3200 }));
      await act.optional('filter', () => act.click(page.getByRole('link', { name: 'Music videos' }), { after: 2200 }));
      await act.optional('all', () => act.click(page.getByRole('link', { name: 'All', exact: true }), { after: 1600 }));
    },
  },
  {
    slug: 'video-haven',
    url: 'https://www.videohaven.stream/',
    async run(act, page) {
      await act.wait(1500);
      await act.optional('enter collection', () => act.click(page.getByRole('link', { name: 'Enter the collection' }), { after: 1800 }));
      await act.optional('browse shelf', () => act.scrub(page.getByRole('region', { name: /^DVD shelf/ }), 0.7, 0.3, 1400, { after: 1200 }));
      await act.click(page.getByRole('button', { name: /^Inspect Closing Shift/ }), { after: 1800 });
      await act.optional('rotate', () => act.click(page.getByRole('button', { name: 'Rotate right' }), { after: 1300 }));
      await act.optional('open case', () => act.click(page.getByRole('button', { name: 'Open case' }), { after: 1600 }));
      await act.optional('play disc', () => act.click(page.getByRole('button', { name: /^Play .* from the disc/ }), { after: 6500 }));
      await act.optional('close', () => act.click(page.getByRole('button', { name: 'Close player' }), { after: 1200 }));
    },
  },
];
