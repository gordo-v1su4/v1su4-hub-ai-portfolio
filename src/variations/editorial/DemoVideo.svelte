<script lang="ts">
  /**
   * Muted, looping screen-capture demo of an app.
   * - `active` (optional): a parent decides when this demo should play (e.g. the selected project).
   * - It also only plays while it is on screen, and never autoplays with reduced motion.
   * The poster stays visible until the first frame is ready, so there is never a black flash.
   */
  let {
    src,
    poster,
    active = true,
    restart = true,
    fit = 'cover',
    minRatio = 0.35,
    class: className = '',
  }: {
    src: string;
    poster?: string;
    active?: boolean;
    /** Start from the top each time the demo becomes active. */
    restart?: boolean;
    fit?: 'cover' | 'contain';
    /** How much of the demo must be on screen before it plays. */
    minRatio?: number;
    class?: string;
  } = $props();

  let video = $state<HTMLVideoElement>();
  let host = $state<HTMLDivElement>();
  let inView = $state(false);
  let ready = $state(false);
  let wasActive = false;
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
    } else {
      v.pause();
      if (!active) wasActive = false;
    }
  });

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
</div>

<style>
  video { opacity: 0; transition: opacity 420ms ease-out; background: transparent; }
  video.ready { opacity: 1; }
  @media (prefers-reduced-motion: reduce) { video { transition: none; } }
</style>
