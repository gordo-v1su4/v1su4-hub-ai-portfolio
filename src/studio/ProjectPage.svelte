<script lang="ts">
  import Icon from './Icon.svelte';
  import Lightbox from './Lightbox.svelte';
  import { reducedMotion } from './preferences.svelte';
  import Reel from './Reel.svelte';
  import { projectPath, projects, projectTags, type Navigate, type StudioProject } from './work';
  import './styles/project.css';

  interface Props {
    project: StudioProject;
    navigate: Navigate;
    back: () => void;
  }

  let { project, navigate, back }: Props = $props();

  const films: Partial<Record<string, { src: string; title: string; poster: string }>> = {
    'video-haven': { src: '/motion/blood-rush.mp4', title: 'Blood Rush', poster: 'video-haven' },
    'gods-gatekeepers': { src: '/motion/jaguars.mp4', title: 'Twin Jaguars', poster: 'waterfall' },
    'beatsmaxxer-pro': { src: '/motion/dotted.mp4', title: 'Redline', poster: 'beatsmaxxer-pro' },
    'frame-lab': { src: '/motion/straight.mp4', title: 'Redline', poster: 'frame-lab' },
  };

  const caseStudyImages: Record<string, string[]> = {
    'video-haven': ['rooftop-run', 'auditions', 'floor-plan', 'store', 'portland', 'shelf', 'first-look'],
    'gods-gatekeepers': ['twin-jaguars', 'waterfall', 'revelations', 'guardians'],
    'trailer-feed': ['delivery', 'kick', 'compare'],
    'review-room': ['dailies', 'review'],
    'beatsmaxxer-pro': ['shader-rack', 'timeline'],
    'frame-lab': ['redline'],
    pindeck: ['storyboards', 'image-board'],
  };

  let lightbox = $state(-1);
  let reading = $state(false);
  let activeSection = $state(0);
  let copyStatus = $state<'copy' | 'copied' | 'manual'>('copy');

  let articleEl: HTMLElement;
  let shellEl: HTMLElement;
  let progressEl: HTMLSpanElement;

  const isArchive = $derived(project.slug === 'vfx-reel');
  const film = $derived(films[project.slug]);
  const videoLead = $derived(project.slug === 'video-haven');
  const linkedImages = $derived((caseStudyImages[project.slug] ?? []).map((name) => `/frames/${name}.webp`));
  const lead = $derived(project.leadImage ?? project.image);
  const photos = $derived([...new Set([lead, project.image, ...project.media, ...linkedImages])]);
  const cover = $derived(`/frames/${project.slug}.webp`);
  const additional = $derived(isArchive ? [] : photos.filter((photo) => videoLead || (photo !== lead && photo !== project.image)));
  const galleryPhotos = $derived(
    additional.filter((src) => !project.worlds || !project.media.includes(src)),
  );
  const tags = $derived(projectTags(project));
  const index = $derived(projects.findIndex((p) => p.slug === project.slug));
  const prev = $derived(projects[(index + projects.length - 1) % projects.length]);
  const next = $derived(projects[(index + 1) % projects.length]);
  const related = $derived(
    projects
      .filter((p) => p.slug !== project.slug && p.slug !== 'vfx-reel')
      .slice(0, 4),
  );
  const sections = $derived([
    'Overview',
    ...(project.worlds ? ['Worlds'] : []),
    ...(project.flow.length ? ['Workflow'] : []),
    ...(film && !videoLead ? [film.title] : []),
    ...(additional.length ? ['Gallery'] : []),
    ...(!isArchive ? ['Tools'] : []),
  ]);

  const shareHref = $derived(window.location.href);

  $effect(() => {
    if (copyStatus !== 'copied') return;
    const timeout = window.setTimeout(() => {
      copyStatus = 'copy';
    }, 2300);
    return () => window.clearTimeout(timeout);
  });

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareHref);
      copyStatus = 'copied';
    } catch {
      copyStatus = 'manual';
    }
  }

  $effect(() => {
    if (lightbox >= 0) return;
    const isReading = reading;
    const prevProject = prev;
    const nextProject = next;
    function keyboard(e: KeyboardEvent) {
      if (e.target instanceof Element && e.target.closest('input,textarea,video,.telemetry')) return;
      if (e.key === 'Escape') {
        if (isReading) reading = false;
        else back();
      }
      if (e.key === 'ArrowLeft') navigate(projectPath(prevProject), true);
      if (e.key === 'ArrowRight') navigate(projectPath(nextProject), true);
    }
    window.addEventListener('keydown', keyboard);
    return () => window.removeEventListener('keydown', keyboard);
  });

  $effect(() => {
    // Re-bind/re-measure when reading mode toggles.
    reading;
    const panel = articleEl;
    const outer = shellEl;
    if (!panel || !outer) return;

    function resize() {
      if (window.innerWidth <= 1024) reading = false;
      update();
    }

    function update() {
      const scroller = outer.scrollHeight > outer.clientHeight ? outer : panel;
      const total = scroller.scrollHeight - scroller.clientHeight;
      const fraction = total > 0 ? scroller.scrollTop / total : 0;
      if (progressEl) progressEl.style.transform = `scaleX(${fraction})`;
      let active = 0;
      const markers = panel.querySelectorAll('section');
      markers.forEach((marker, i) => {
        if (marker.getBoundingClientRect().top < outer.getBoundingClientRect().top + 94) active = i;
      });
      activeSection = fraction > 0.995 ? Math.max(0, markers.length - 1) : active;
    }

    update();
    panel.addEventListener('scroll', update);
    outer.addEventListener('scroll', update);
    window.addEventListener('resize', resize);
    return () => {
      panel.removeEventListener('scroll', update);
      outer.removeEventListener('scroll', update);
      window.removeEventListener('resize', resize);
    };
  });

  function scrollToSection(i: number) {
    const el = articleEl?.querySelectorAll('section')[i];
    el?.scrollIntoView({ block: 'start', behavior: reducedMotion() ? 'instant' : 'smooth' });
  }
</script>

{#snippet linkOut()}
  {#if project.link}
    <a class="project-link" target="_blank" rel="noopener noreferrer" href={project.link}>
      {project.linkLabel ?? 'Open project'} <Icon name="arrow-up-right" />
    </a>
  {/if}
{/snippet}

{#snippet articleVideo()}
  {#if film}
    {@const portrait = film.poster === 'waterfall'}
    <!-- svelte-ignore a11y_media_has_caption -->
    <video
      class="article-video"
      class:vertical={portrait}
      controls
      playsinline
      preload="metadata"
      aria-label={film.title}
      poster={`/frames/${film.poster}.webp`}
      src={film.src}
    ></video>
  {/if}
{/snippet}

{#snippet photoButton(src: string, title: string)}
  <button class="article-photo" onclick={() => (lightbox = photos.indexOf(src))} aria-label={`Enlarge ${title}`}>
    <img {src} alt={title} loading={src === lead ? 'eager' : 'lazy'} />
  </button>
{/snippet}

<main bind:this={shellEl} class="sheet project-page" class:reading>
  <div class="project-left slide-in">
    <span bind:this={progressEl} class="reading-progress" aria-hidden="true"></span>
    <button
      class="reading-toggle"
      aria-label={reading ? 'Show sidebar' : 'Expand article'}
      onclick={() => (reading = !reading)}
    >
      <Icon name={reading ? 'minimize' : 'maximize'} />
    </button>

    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <article bind:this={articleEl} tabindex="0" class="article-body" aria-label={`${project.title} project details`}>
      <section class="lead-section">
        <div class="article-lead">
          {#if isArchive}
            <Reel />
          {:else if videoLead}
            {@render articleVideo()}
          {:else}
            {@render photoButton(lead, project.title)}
          {/if}
        </div>
        <div class="lead-copy">
          <h2>{project.category}</h2>
          <p>{project.summary}</p>
          <blockquote>{project.rationale}</blockquote>
          {@render linkOut()}
        </div>
      </section>

      {#if project.worlds}
        <section>
          <h2>Worlds</h2>
          {#each project.worlds as world, i (world.title)}
            <div>
              <h3>{world.title}</h3>
              <p>{world.description}</p>
              {#if project.media[i]}
                {@render photoButton(project.media[i], world.title)}
              {/if}
            </div>
          {/each}
        </section>
      {/if}

      {#if project.flow.length > 0}
        <section>
          <h2>Workflow</h2>
          <dl class="workflow">
            {#each project.flow as step (step.label)}
              <div>
                <dt>{step.label}</dt>
                <dd>{step.sub}</dd>
              </div>
            {/each}
          </dl>
        </section>
      {/if}

      {#if film && !videoLead}
        <section>
          <h2>{film.title}</h2>
          {@render articleVideo()}
        </section>
      {/if}

      {#if additional.length > 0}
        <section>
          <h2>Gallery</h2>
          <div class="article-gallery">
            {#each galleryPhotos as src, i (src)}
              <div>{@render photoButton(src, `${project.title}, still ${i + 1}`)}</div>
            {/each}
          </div>
        </section>
      {/if}

      {#if !isArchive}
        <section>
          <h2>Tools</h2>
          {#if project.stackGroups}
            {#each project.stackGroups as group (group.title)}
              <div>
                <h3>{group.title}</h3>
                <p>{group.items.join(', ')}</p>
              </div>
            {/each}
          {:else}
            <p>{project.stack.join(', ')}</p>
          {/if}
        </section>
      {/if}

      <footer class="flex items-center justify-between gap-4">
        <button class="chip" onclick={back}>Back</button>
        <button class="caption-link" onclick={() => navigate(projectPath(next), true)}>
          {next.title} <Icon name="chevron-right" />
        </button>
      </footer>
    </article>
  </div>

  <button
    class="post-arrow prev"
    title={prev.title}
    aria-label="Previous project"
    onclick={() => navigate(projectPath(prev), true)}
  >
    <Icon name="chevron-left" />
  </button>
  <button
    class="post-arrow next"
    title={next.title}
    aria-label="Next project"
    onclick={() => navigate(projectPath(next), true)}
  >
    <Icon name="chevron-right" />
  </button>

  <aside class="project-aside" aria-label="Project summary" inert={reading}>
    <div class="info-block slide-in">
      <img class="summary-cover" src={cover} alt="" />
      <div class="summary-copy">
        <h1>{project.title}</h1>
        <p>{project.line}</p>
        <dl class="project-facts">
          <div><dt>Role</dt><dd>{project.role}</dd></div>
          <div><dt>Year</dt><dd>{project.year}</dd></div>
          <div>
            <dt>Status</dt>
            <dd>{project.status}{project.statusNote ? ` / ${project.statusNote}` : ''}</dd>
          </div>
        </dl>
        <div class="summary-actions">
          {@render linkOut()}
          <button class="copy-link-btn" onclick={copyShareLink} aria-label="Copy link" aria-live="polite">
            {#if copyStatus === 'copied'}
              <Icon name="check" /> Copied
            {:else}
              <Icon name="copy" /> Copy link
            {/if}
          </button>
        </div>
        {#if copyStatus === 'manual'}
          <!-- svelte-ignore a11y_autofocus -->
          <input
            class="mt-2 w-full"
            aria-label="Share link"
            autofocus
            onfocus={(e) => e.currentTarget.select()}
            value={shareHref}
            readonly
          />
        {/if}
      </div>
    </div>

    <div class="info-block project-index-panel slide-in">
      {#if sections.length > 1}
        <h2>Contents</h2>
        <div class="toc">
          {#each sections as section, i (section)}
            <button
              aria-current={activeSection === i ? 'location' : undefined}
              onclick={() => scrollToSection(i)}
            >
              {i + 1} {section}
            </button>
          {/each}
        </div>
      {/if}
      <h2>Categories</h2>
      <p>{tags.categories.join(' / ')}</p>
      <h2>Tools</h2>
      <p>{tags.skills.join(' / ')}</p>
    </div>

    <div class="info-block more-work-panel slide-in">
      <h2>More Work</h2>
      <div class="more-work-list">
        {#each related as item (item.slug)}
          <a
            class="more-work-item"
            href={projectPath(item)}
            onclick={(e) => {
              if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              navigate(projectPath(item));
            }}
          >
            <img src={`/frames/${item.slug}.webp`} alt="" loading="lazy" />
            <div>
              <span>{item.category}</span>
              <strong>{item.title}</strong>
            </div>
          </a>
        {/each}
      </div>
    </div>
  </aside>

  {#if lightbox >= 0}
    <Lightbox title={project.title} initial={lightbox} images={photos} close={() => (lightbox = -1)} />
  {/if}
</main>
