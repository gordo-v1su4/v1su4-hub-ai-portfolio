<script lang="ts">
  /**
   * Muted, looping screen-capture demo of an app.
   * - `active` (optional): a parent decides when this demo should play (e.g. the selected project).
   * - It also only plays while it is on screen, and never autoplays with reduced motion.
   * The poster stays visible until the first frame is ready, so there is never a black flash.
   */
  import { onDestroy } from 'svelte';
  let {
    src,
    poster,
    active = true,
    restart = true,
    fit = 'cover',
    label = 'Live demo',
    minRatio = 0.35,
    class: className = '',
  }: {
    src: string;
    poster?: string;
    active?: boolean;
    /** Start from the top each time the demo becomes active. */
    restart?: boolean;
    fit?: 'cover' | 'contain';
    label?: string;
    /** How much of the demo must be on screen before it plays. */
    minRatio?: number;
    class?: string;
  } = $props();

  let video = $state<HTMLVideoElement>();
  let host = $state<HTMLDivElement>();
  let inView = $state(false);
  let ready = $state(false);
  let progress = $state(0);
  let wasActive = false;
  let raf = 0;
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  $effect(() => {
    if (!host) return;
    const io = new IntersectionObserver(([entry]) => { inView = entry.isIntersecting && entry.intersectionRatio >= minRatio; }, { threshold: [0, 0.2, 0.35, 0.5, 0.6, 0.75, 1] });
    io.observe(host);
    return () => io.disconnect();
  });

  $effect(() => {
    const v = video;
    if (!v) return;
    const shouldPlay = active && inView && !reducedMotion;
    if (shouldPlay) {
      if (v.preload !== 'auto') v.preload = 'auto';
      if (restart && !wasActive) { try { v.currentTime = 0; } catch { /* not seekable yet */ } }
      wasActive = true;
      const attempt = v.play();
      if (attempt) attempt.catch(() => { /* autoplay refused: poster stays */ });
      tick();
    } else {
      v.pause();
      if (!active) wasActive = false;
      cancelAnimationFrame(raf);
    }
  });

  function tick() {
    cancelAnimationFrame(raf);
    const loop = () => {
      if (video && video.duration) progress = video.currentTime / video.duration;
      if (video && !video.paused) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
  }

  onDestroy(() => cancelAnimationFrame(raf));
</script>

<div bind:this={host} class={['demo-video absolute inset-0', className]}>
  <video
    bind:this={video}
    {poster}
    muted
    loop
    playsinline
    disablepictureinpicture
    preload="metadata"
    aria-hidden="true"
    tabindex="-1"
    onplaying={() => (ready = true)}
    class="absolute inset-0 h-full w-full select-none"
    class:ready
    style:object-fit={fit}
  >
    <source {src} type="video/mp4" />
  </video>
  {#if active && !reducedMotion}
    <div aria-hidden="true" class="demo-chrome pointer-events-none absolute inset-x-0 bottom-0" class:ready>
      <span class="label demo-badge"><span class="demo-dot"></span>{label}</span>
      <span class="demo-track"><span class="demo-fill" style:transform={`scaleX(${progress})`}></span></span>
    </div>
  {/if}
</div>

<style>
  video { opacity: 0; transition: opacity 420ms ease-out; background: transparent; }
  video.ready { opacity: 1; }
  .demo-chrome { opacity: 0; transition: opacity 300ms ease-out; padding: 0 12px 10px; display: flex; flex-direction: column; align-items: flex-end; gap: 8px; background: linear-gradient(to top, rgba(8, 8, 9, 0.55), transparent); padding-top: 32px; }
  .demo-chrome.ready { opacity: 1; }
  .demo-badge { display: inline-flex; align-items: center; gap: 6px; color: rgb(212 212 216); border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(10, 10, 11, 0.72); padding: 3px 8px; backdrop-filter: blur(6px); }
  .demo-dot { width: 6px; height: 6px; border-radius: 999px; background: var(--color-accent, #e0302e); animation: pulse 1.6s ease-in-out infinite; }
  .demo-track { display: block; width: 100%; height: 2px; background: rgba(255, 255, 255, 0.12); overflow: hidden; }
  .demo-fill { display: block; height: 100%; width: 100%; background: var(--color-accent-2, #e0302e); transform-origin: left center; }
  @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
  @media (prefers-reduced-motion: reduce) { video { transition: none; } .demo-dot { animation: none; } }
</style>
