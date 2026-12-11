<script lang="ts">
  import { all, work, lab, href, type Entry } from './data';
  import { reveal, press } from './motion';
  import Frame from './Frame.svelte';
  import ImageViewer from './ImageViewer.svelte';
  import GodsCreativeProcess from './GodsCreativeProcess.svelte';
  import ProjectStackFlow from './ProjectStackFlow.svelte';
  import ProjectStackBuild from './ProjectStackBuild.svelte';
  import AppWorkflow from './AppWorkflow.svelte';
  import IsometricStack from './IsometricStack.svelte';
  import { architectureToStackLayers } from './stackLayers';
  import StatusPill from './StatusPill.svelte';
  import DemoVideo from './DemoVideo.svelte';
  import { caseStudies } from './caseStudies';
  let { slug }: {slug: string} = $props();
  const p = $derived(all.find(p=>p.slug === slug));
  const accents: Record<string, string> = {
    'review-room': '#7dd9c8', 'video-haven': '#e82a44',
    'trailer-feed': '#eabf45', 'pindeck': '#3a7bff',
    'creative-studio-pro': '#99f6e4', 'music-video-agent': '#a78bfa',
    'beatsmaxxer-pro': '#4ade80',
    'frame-lab': '#d4d4d4', 'gods-gatekeepers': '#f3263e',
  };
  const next = $derived.by(() => { if (!p) return undefined; const list = p.experimental ? lab : work; return list[(list.indexOf(p)+1)%list.length]; });
</script>
<div use:reveal={true} style:--project-accent={accents[slug] ?? '#e05c00'} class="project-detail page-width pt-20 lg:pt-20" class:stack-project={p?.slug === 'project-stack-structure'} class:gods-project={p?.slug === 'gods-gatekeepers'}>
{#if p}
  <a href={p.experimental ? '#/lab' : '#/'} data-scroll-reveal onpointerdown={press} class="label inline-flex min-h-8 items-center gap-2 text-zinc-500 hover:text-zinc-100">← {p.experimental ? 'Lab' : 'Portfolio'} index</a>
  <header class="mt-4">
    <p data-scroll-reveal class="kicker">{p.category}</p>
    <h1 data-scroll-reveal class="display-title mt-3 text-[clamp(1.6rem,6vw,4.5rem)] text-zinc-50">{p.title}</h1>
    {#if p.format}<p data-scroll-reveal class="mt-3 font-mono text-[13px] tracking-[0.04em] text-zinc-500 sm:text-[14px]">{p.format}</p>{/if}
    <p data-scroll-reveal class={`max-w-2xl font-mono text-[14px] leading-relaxed text-zinc-400 sm:text-[15px] ${p.format ? 'mt-3' : ''}`}>{p.line}</p>
    <div class="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16">
      <p data-scroll-reveal class="max-w-2xl font-mono text-[14px] leading-relaxed text-zinc-300 sm:text-[15px]">{p.summary}</p>
      <div data-scroll-reveal class="space-y-4"><div class="flex flex-wrap items-center gap-3"><StatusPill status={p.status} statusNote={p.statusNote} /><span class="label text-zinc-600">{p.year}</span></div>
        {#if p.experimental}<p class="font-mono text-[12.5px] leading-relaxed text-zinc-500">Experimental project in development. Features and workflows may change.</p>{/if}
        <div class="flex flex-wrap gap-3">{#if p.link}<a href={p.link} target="_blank" rel="noopener noreferrer" onpointerdown={press} class="button-solid">{p.linkLabel ?? 'Open app'} ↗</a>{/if}<a href={p.experimental ? '#/lab' : '#/'} onpointerdown={press} class="button-outline">All projects ←</a></div>
        {#if !p.link}<p class="max-w-md border border-dashed border-white/12 p-3 font-mono text-[12px] leading-relaxed text-zinc-500">{p.experimental ? 'A public demo is not available yet. Follow this page for the project overview.' : 'No public application is available yet.'}</p>{/if}
      </div>
    </div>
  </header>
  {#if p.demo}
    <figure data-scroll-reveal class="mt-6">
      <div class="relative aspect-[16/10] overflow-hidden bg-ink-2 ring-1 ring-white/10">
        <img src={p.previewImage ?? p.image} alt="" aria-hidden="true" class="absolute inset-0 h-full w-full select-none" style:object-fit={p.imageFit ?? 'cover'} />
        <DemoVideo src={p.demo} poster={p.previewImage ?? p.image} fit={p.imageFit ?? 'cover'} label="Walkthrough" />
        <span aria-hidden="true" class="pointer-events-none absolute -bottom-px -right-px h-3 w-3 border-b border-r border-accent"></span>
      </div>
      <figcaption class="label mt-3 text-zinc-500">{p.title} — app walkthrough, captured from the live build</figcaption>
    </figure>
  {/if}
  <div data-scroll-reveal class="mt-6">
    {#if p.slug === 'frame-lab' || p.media.length >= 2}
      <ImageViewer
        images={[p.image, ...p.media]}
        title={p.title}
        monochromeSlides={p.slug === 'frame-lab'}
        coverHero={p.slug === 'gods-gatekeepers' && p.imageFit !== 'contain'}
        standardFrame={p.imageFit === 'contain'}
      />
    {:else}
      <Frame src={p.image} alt={p.title + ' workspace'} eager natural />
      <p class="label mt-3 text-zinc-500">{p.title} — {p.year}</p>
    {/if}
  </div>
  <section class="mt-8 grid gap-5 border-t border-white/8 pt-8 lg:grid-cols-[minmax(0,0.42fr)_minmax(0,1fr)] lg:gap-10"><h2 data-scroll-reveal class="font-narrow text-[26px] font-semibold text-zinc-100 sm:text-[32px]">Why it exists</h2><div data-scroll-reveal><p class="max-w-2xl font-mono text-[14px] leading-relaxed text-zinc-300 sm:text-[15px]">{p.rationale}</p><dl class="mt-6 grid grid-cols-2 gap-6"><div><dt class="label text-zinc-600">Role</dt><dd class="mt-2 font-narrow text-[17px] text-zinc-100">{p.role}</dd></div><div><dt class="label text-zinc-600">Status</dt><dd class="mt-2 font-narrow text-[17px] text-zinc-100">{p.status}{#if p.statusNote}<span class="mt-1 block font-mono text-[12px] text-zinc-500">{p.statusNote}</span>{/if}</dd></div></dl></div></section>

  {#if p.worlds?.length}<section class={`mt-12 pt-8 lg:mt-16 lg:pt-10 ${p.slug === 'gods-gatekeepers' ? '' : 'border-t border-white/8'}`}><h2 data-scroll-reveal class="font-narrow text-[26px] font-semibold text-zinc-100 sm:text-[32px]">Visual worlds</h2><ol class="mt-6 grid gap-6 md:grid-cols-3">{#each p.worlds as world (world.title)}<li data-scroll-reveal class={p.slug === 'gods-gatekeepers' ? 'py-2' : 'border border-white/8 bg-white/[0.015] p-5'}><h3 class="font-narrow text-[19px] font-semibold text-zinc-100">{world.title}</h3><p class="mt-3 font-mono text-[13px] leading-relaxed text-zinc-400">{world.description}</p></li>{/each}</ol></section>{/if}
  {#if p.slug === 'gods-gatekeepers'}
    <GodsCreativeProcess />
    <section class="mt-10 lg:mt-12" aria-labelledby="gods-software-title">
      <h2 id="gods-software-title" class="font-narrow text-[26px] text-zinc-100 sm:text-[32px]">Software &amp; tools</h2>
      <ul class="mt-4 flex flex-wrap gap-x-8 gap-y-3 font-mono text-[13px] text-zinc-400">
        {#each p.stack as tool (tool)}<li>{tool}</li>{/each}
      </ul>
    </section>
  {/if}
  {#if p.flow.length && p.slug !== 'gods-gatekeepers'}
    <section class="case-section">
      <h2 data-scroll-reveal>How it works</h2>
      {#if p.slug === 'project-stack-structure'}
        <div data-scroll-reveal class="technical-figure"><span class="side-label">Workflow</span><div><ProjectStackFlow steps={p.flow} /></div></div>
      {:else if caseStudies[p.slug]}
        <div data-scroll-reveal><AppWorkflow study={caseStudies[p.slug]} slug={p.slug} /></div>
      {/if}
    </section>
  {/if}
  {#if p.stack.length && p.slug !== 'gods-gatekeepers'}
    <section class="case-section">
      <h2 data-scroll-reveal>Stack &amp; build</h2>
      {#if p.slug === 'project-stack-structure'}
        <div data-scroll-reveal class="technical-figure"><span class="side-label">Stack &amp; production</span><div><ProjectStackBuild /></div></div>
      {:else if caseStudies[p.slug]}
        {@const arch = caseStudies[p.slug].architecture}
        <div data-scroll-reveal>
          <IsometricStack
            stackId={`${p.slug}-stack`}
            title={arch.label}
            description={arch.intro}
            layers={architectureToStackLayers(arch.nodes)}
            connections={arch.connections}
          />
        </div>
      {/if}
    </section>
  {/if}
  {#if next}<section class="mt-64 lg:mt-80"><p data-scroll-reveal class="label text-zinc-600">Next {p.experimental ? 'experiment' : 'project'}</p><a href={href(next)} data-scroll-reveal onpointerdown={press} class="group mt-4 flex items-end justify-between gap-4 pb-2"><span class="display-title text-[clamp(2.6rem,9vw,7rem)] text-zinc-500 group-hover:text-zinc-50">{next.title}</span><span aria-hidden="true" class="text-accent">→</span></a></section>{/if}
{:else}
  <h1 class="display-title text-7xl text-zinc-100">Project not found</h1><a href="#/" class="button-outline mt-8">Back to index</a>
{/if}
</div>

<style>
  .case-section { margin-top: 64px; padding-top: 32px; border-top: .5px solid #ffffff0d; }
  .project-detail :global(h2) { font-family: var(--font-narrow); font-size: 26px; font-weight: 600; line-height: 1.5; letter-spacing: normal; text-transform: none; color: var(--color-zinc-100); }
  .technical-figure { display: grid; grid-template-columns: 24px minmax(0, 1fr); gap: 14px; }
  .technical-figure > div { min-width: 0; }
  .side-label { writing-mode: vertical-rl; transform: rotate(180deg); align-self: center; justify-self: start; font-family: var(--font-mono); font-size: 9px; letter-spacing: .14em; text-transform: uppercase; color: var(--color-zinc-500); }
  @media (min-width: 640px) { .project-detail :global(h2) { font-size: 32px; } }
  @media (min-width: 1024px) { .case-section { margin-top: 80px; padding-top: 40px; } }
  @media (max-width: 760px) { .technical-figure { grid-template-columns: 16px minmax(0, 1fr); gap: 8px; } }

  .project-detail > section { border-top-width: .5px; border-color: #ffffff0d; }

  .gods-project :global(.image-viewer.standard-frame),
  .gods-project :global(.image-stage figure) { aspect-ratio: 16 / 9; }
  .gods-project :global(img[alt="GODS & GATEKEEPERS — image 1"]) { object-fit: cover; object-position: center top; }
  .gods-project :global(dl > div:first-child dd) {
    max-width: 58ch;
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 400;
    line-height: 1.8;
    letter-spacing: 0.025em;
    text-transform: none;
    color: #a1a1aa;
  }
</style>
