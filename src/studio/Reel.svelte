<script lang="ts">
  import Player from '@vimeo/player';
  import Icon from './Icon.svelte';
  import { socials } from './work';

  let status = $state<'poster' | 'loading' | 'ready' | 'external'>('poster');
  let mountEl: HTMLDivElement;

  const requested = $derived(status === 'loading' || status === 'ready');

  $effect(() => {
    if (!requested || !mountEl) return;
    mountEl.innerHTML = '';
    const iframe = document.createElement('iframe');
    iframe.src = 'https://player.vimeo.com/video/328351564?autoplay=1&dnt=1';
    iframe.title = 'Robert Gordo Spaniolo: TV VFX Reel';
    iframe.allow = 'autoplay; fullscreen; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.className = 'absolute inset-0 size-full border-0';
    mountEl.append(iframe);
    const player = new Player(iframe);
    let cancelled = false;
    // Some browsers block the third-party frame without firing a load error.
    const timeout = window.setTimeout(() => {
      if (!cancelled) status = 'external';
    }, 6500);

    player
      .ready()
      .then(() => {
        if (!cancelled) status = 'ready';
      })
      .catch(() => {
        if (!cancelled) status = 'external';
      })
      .finally(() => window.clearTimeout(timeout));

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      void player.destroy();
    };
  });
</script>

<figure>
  <div class="reel-stage relative aspect-video bg-black">
    <div bind:this={mountEl} class="absolute inset-0"></div>
    {#if status === 'poster'}
      <button
        class="reel-play absolute inset-0 flex items-center justify-center"
        aria-label="Play VFX reel"
        onclick={() => (status = 'loading')}
      >
        <img class="absolute inset-0 size-full object-cover" src="/reel.jpg" alt="" />
        <span class="play-symbol"></span>
      </button>
    {/if}
    {#if status === 'loading' || status === 'external'}
      <div
        class="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black text-white font-display text-sm"
        role="status"
      >
        <img class="absolute inset-0 size-full object-cover opacity-30" src="/reel.jpg" alt="" />
        {#if status === 'loading'}
          <span class="relative animate-pulse">Loading reel...</span>
        {:else}
          <a
            class="relative flex items-center gap-1.5 border px-4 py-2"
            href={socials['VFX REEL']}
            target="_blank"
            rel="noopener noreferrer"
          >
            Watch on Vimeo <Icon name="arrow-up-right" />
          </a>
          <button class="relative underline underline-offset-2" onclick={() => (status = 'loading')}>
            Retry here
          </button>
        {/if}
      </div>
    {/if}
  </div>
  <figcaption class="flex items-center justify-between gap-2 mt-3">
    <a class="caption-link" href={socials['VFX REEL']} target="_blank" rel="noopener noreferrer">
      TV VFX Reel <Icon name="arrow-up-right" />
    </a>
    <a class="caption-link" href={socials.IMDB} target="_blank" rel="noopener noreferrer">
      IMDb Credits <Icon name="arrow-up-right" />
    </a>
  </figcaption>
</figure>
