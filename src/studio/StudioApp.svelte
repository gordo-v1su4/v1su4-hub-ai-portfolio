<script lang="ts">
  import { onMount } from 'svelte';
  import About from './About.svelte';
  import Console from './Console.svelte';
  import { createConsole } from './telemetry.svelte';
  import Gallery from './Gallery.svelte';
  import Navigation from './Navigation.svelte';
  import { createPreferences, reducedMotion } from './preferences.svelte';
  import ProjectPage from './ProjectPage.svelte';
  import Room from './Room.svelte';
  import {
    bio,
    labWork,
    projects,
    selectedWork,
    type Camera,
    type Mode,
    type Navigate,
    type Scene,
    type StudioProject,
  } from './work';

  interface StudioRoute {
    mode: Mode;
    project: StudioProject | undefined;
    about: boolean;
    lab: boolean;
    home: boolean;
  }

  function readRoute(): StudioRoute {
    const path = (location.hash.slice(1) || location.pathname).replace(/^\/+|\/+$/g, '').toLowerCase();
    const [section, slug] = path.split('/');
    const project =
      section === 'archives'
        ? projects.find((item) => item.slug === 'vfx-reel')
        : projects.find((item) => item.slug === slug);
    const about = section === 'about';
    const lab = section === 'lab' && !project;
    const home = !about && !project;
    const mode: Mode = home
      ? section === 'portfolio' || lab
        ? 'portfolio'
        : 'gallery'
      : (history.state?.mode ?? 'gallery');
    return { mode, project, about, lab, home };
  }

  const initialRoute = readRoute();
  let route = $state<StudioRoute>(initialRoute);
  const preferences = createPreferences();
  const prefs = preferences.state;
  const configure = preferences.configure;
  let selected = $state(-1);
  let reset = $state(0);
  let intro = $state<'loading' | 'revealing' | 'ready'>(
    initialRoute.home && !reducedMotion() ? 'loading' : 'ready',
  );

  // Plain mutable camera ref shared between Rail (writer) and Room (reader) at 60fps.
  const camera: Camera = { progress: 0, scroll: 0 };

  const covers = $derived(route.lab ? labWork : selectedWork);
  const preview = $derived(route.home ? covers[selected] : undefined);
  const scene = $derived<Scene>(
    route.about ? 'about' : route.project ? 'post' : preview ? 'focus' : route.mode,
  );

  const terminal = createConsole(configure);

  function updateRoute() {
    selected = -1;
    route = readRoute();
  }

  const navigate: Navigate = (hash, replace = false) => {
    const old = readRoute();
    const state = { mode: old.mode, fromApp: replace ? !!history.state?.fromApp : true };
    if (replace || location.hash === hash) history.replaceState(state, '', hash);
    else history.pushState(state, '', hash);
    updateRoute();
  };

  function back() {
    if (history.state?.fromApp) history.back();
    else navigate('#gallery', true);
  }

  function select(index: number) {
    selected = index;
  }

  function resetGallery() {
    reset += 1;
    navigate('#gallery', route.home);
  }

  onMount(() => {
    window.addEventListener('popstate', updateRoute);
    window.addEventListener('hashchange', updateRoute);
    return () => {
      window.removeEventListener('popstate', updateRoute);
      window.removeEventListener('hashchange', updateRoute);
    };
  });

  // Persist preference changes and track daytime shifts.
  $effect(() => {
    prefs.theme;
    prefs.fullColor;
    prefs.consoleOpen;
    return preferences.persistAndWatch();
  });

  // Sync theme to document root before paint.
  $effect.pre(() => {
    document.documentElement.dataset.theme = prefs.theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', prefs.theme === 'dark' ? '#0a0a0a' : '#fefefa');
  });

  // Log scene transitions to the telemetry console.
  $effect(() => {
    terminal.trackScene(scene);
  });

  // Sync document title with current view.
  $effect(() => {
    const title = route.project?.title ?? (route.about ? 'Terminal' : route.lab ? 'Lab' : '');
    document.title = `${title ? `${title} | ` : ''}${bio.label} | ${bio.shortName}`;
  });

  // Opening loader and reveal choreography.
  $effect(() => {
    const phase = intro;
    if (phase === 'ready') return;
    let disposed = false;
    const skip = () => {
      intro = 'ready';
    };
    const timers: number[] = [];

    if (phase === 'loading') {
      const firstImages = Array.from(document.querySelectorAll<HTMLImageElement>('.plate-art img'));
      const pause = new Promise<void>((resolve) => {
        timers.push(window.setTimeout(resolve, 480));
      });
      const reveal = () => {
        if (!disposed) intro = 'revealing';
      };
      Promise.allSettled([
        pause,
        document.fonts.ready,
        ...firstImages.map((img) => img.decode()),
      ]).then(reveal);
      timers.push(window.setTimeout(reveal, 2200));
    } else {
      timers.push(window.setTimeout(skip, 1330));
    }

    window.addEventListener('wheel', skip, { once: true });
    window.addEventListener('pointerdown', skip, { once: true });
    window.addEventListener('keydown', skip, { once: true });
    return () => {
      disposed = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      window.removeEventListener('wheel', skip);
      window.removeEventListener('pointerdown', skip);
      window.removeEventListener('keydown', skip);
    };
  });
</script>

<div
  class="studio {intro !== 'ready' ? 'opening' : ''} {intro}"
  data-scene={scene}
  style:--tone={preview ? preview.ink : undefined}
  style:--paper={preview ? preview.paper : undefined}
>
  <Room {camera} {scene} loading={intro === 'loading'} theme={prefs.theme} />
  <Navigation
    home={route.home}
    about={route.about}
    mode={route.mode}
    {prefs}
    {configure}
    {navigate}
    reset={resetGallery}
  />

  {#key route.lab ? 'lab' : reset}
    <Gallery
      active={route.home}
      mode={route.mode}
      {covers}
      {selected}
      {prefs}
      {camera}
      {select}
      {navigate}
    />
  {/key}

  {#if route.about}
    <About {terminal} {back} {navigate} />
  {/if}

  {#if route.project}
    {#key route.project.slug}
      <ProjectPage project={route.project} {navigate} {back} />
    {/key}
  {/if}

  {#if prefs.consoleOpen}
    <Console state={terminal} floating />
  {/if}
</div>
