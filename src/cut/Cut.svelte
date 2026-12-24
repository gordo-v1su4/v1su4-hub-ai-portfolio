<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { fade } from 'svelte/transition';
  import { prefersReducedMotion } from 'svelte/motion';
  import { site as bio } from '../data/projects';
  import Icon from '../studio/Icon.svelte';
  import { work, socials } from './collection';
  import { createSignal } from './signal';
  import Tile from './Tile.svelte';

  let route = $state(location.hash.slice(1));
  const info = $derived(route === 'archives' || route === 'about');
  const project = $derived(work.find(item => item.slug === route));
  let grid = $state<HTMLElement>();
  let canvas: HTMLCanvasElement;
  let signal: ReturnType<typeof createSignal>;
  let width = $state(window.innerWidth);
  let glow = $state((work.find(item => item.slug === location.hash.slice(1)) ?? work[0]).stills[0]);
  const cols = $derived(width > 1060 ? 4 : width > 740 ? 3 : 2);
  const duration = $derived(prefersReducedMotion.current ? 0 : 230);

  function reveal() {
    const el = grid?.querySelector('.expanded');
    if (el) el.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  }

  onMount(() => {
    reveal();
    if (prefersReducedMotion.current) return;
    signal = createSignal(canvas);
    const posters = Array.from(grid?.querySelectorAll<HTMLImageElement>('.poster') ?? []);
    let cancelled = false;
    Promise.allSettled(posters.map(p => p.decode())).then(() => {
      if (!cancelled && !project && !info) signal?.play(posters);
    });
    return () => { cancelled = true; signal?.destroy(); };
  });

  function navigate(next: string, fromHash = false) {
    signal?.stop();
    async function draw() {
      route = next;
      if (!fromHash) {
        history.replaceState(null, '', location.pathname + location.search + (route ? '#' + route : ''));
      }
      glow = (project ?? work[0]).stills[0];
      await tick();
      if (fromHash) window.scrollTo(0, 0);
      reveal();
    }
    if (duration && document.startViewTransition) document.startViewTransition(draw);
    else void draw();
  }
</script>

<svelte:window bind:innerWidth={width}
  onhashchange={() => navigate(location.hash.slice(1), true)}
  onkeydown={e => {
    if (e.key !== 'Escape') return;
    if (info) location.hash = 'work';
    else if (project) navigate('');
  }} />
<svelte:head>
  <title>V1SU4 — {route === 'archives' ? 'Archives' : route === 'about' ? 'About Gordo' : project?.name ?? 'Gordo Spaniolo'}</title>
</svelte:head>
<canvas class="signal" hidden bind:this={canvas} aria-hidden="true"></canvas>

<div class="ambient" aria-hidden="true">
  {#key glow}
    <img src={glow} alt="" transition:fade={{duration}} />
  {/key}
</div>

<main style:--cols={cols}>
  <header>
    <a class="brand" href="#work" aria-label="V1SU4 home">V1SU4<span>.</span></a>
    <a class="archives-link" href="#archives" aria-current={route === 'archives' ? 'page' : undefined}>Archives</a>
    <a class="about-link" href="#about" aria-current={route === 'about' ? 'page' : undefined}>
      <img width="22" height="22" src="/gordo.png" alt="" />About
    </a>
    <a href={bio.contactUrl} target="_blank" rel="noopener">Contact <Icon name="arrow-up-right" size={15} /></a>
  </header>

  {#if info}
    <section class="info" aria-labelledby="page-heading">
      <a class="back" href="#work"><Icon name="chevron-left" size={14}/> All work</a>
      {#if route === 'about'}
        <div class="identity">
          <img class="avatar" src="/gordo.png" width="54" height="54" alt="" />
          <div><h1 id="page-heading">Gordo</h1><span>{bio.role}</span></div>
        </div>
        <p>I build creative tools and make visual effects for film, television and immersive shows. My work has taken me to ILM, DNEG, MPC and The Mill.</p>
        <p>I work with AI and build custom tools to develop original series and create immersive experiences, with Houdini still central to my work.</p>
        <p>Before VFX, I spent two and a half years performing on Broadway. My experience as a performer still shapes how I approach movement and pacing on screen.</p>
      {:else}
        <h1 id="page-heading">Archives</h1>
        <p>{bio.archives}</p>
      {/if}
      <div class="profiles">
        <a href={socials['VFX REEL']} target="_blank" rel="noopener">VFX reel <Icon name="arrow-up-right" size={14}/></a>
        <a href={socials.IMDB} target="_blank" rel="noopener">IMDb <Icon name="arrow-up-right" size={14}/></a>
        {#if route === 'about'}
          {#each ['github','linkedin','instagram'] as icon (icon)}
            <a href={socials[icon.toUpperCase()]} target="_blank" rel="noopener" aria-label={icon} title={icon}>
              <Icon name={icon as 'github' | 'linkedin' | 'instagram'} size={17}/>
            </a>
          {/each}
        {/if}
      </div>
    </section>
  {:else}
    <section class="index" aria-label="Projects" bind:this={grid}>
      {#each work as item, i (item.slug)}
        {@const open = route === item.slug}
        <article class:expanded={open}
          style:--ink={item.ink} style:--paper={item.paper}
          style:view-transition-name={'project-' + item.slug}
          style:grid-column={open ? Math.min(i % cols + 1, cols - 1) + ' / span 2' : undefined}
          style:grid-row={open ? Math.floor(i / cols) + 1 + ' / span 2' : undefined}>
          <Tile {item} related={navigate} expanded={open} toggle={() => navigate(open ? '' : item.slug)}
            highlight={image => {
              glow = item.stills[0];
              signal?.play([image]);
            }} />
        </article>
      {/each}
    </section>
  {/if}
</main>
