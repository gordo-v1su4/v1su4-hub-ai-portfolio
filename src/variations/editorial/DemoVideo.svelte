<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import { compactVideo } from '../../data/preview';
  import { presentTexture } from '../../lib/videoTexture';

  let { src, fit = 'cover', size = 'full', center = false }: {
    src: string;
    fit?: 'cover' | 'contain';
    size?: 'full' | 'adaptive' | 'compact';
    center?: boolean;
  } = $props();

  let host: HTMLSpanElement;
  let video: HTMLVideoElement;
  let canvas: HTMLCanvasElement;
  let visible = $state(false);
  let pageVisible = $state(true);
  let compact = $state(false);
  let renderer = $state<'poster' | 'native' | 'webgpu'>('poster');

  $effect(() => {
    // On a scrolling phone index only the tile around the center plays.
    function observe() {
      const inset = center ? Math.max(0, innerHeight / 2 - 38) : 0;
      const threshold = center ? 0 : 0.35;
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
      }, { rootMargin: `-${inset}px 0px`, threshold });
      observer.observe(host);
      return observer;
    }
    let observer = observe();
    function resize() {
      observer.disconnect();
      observer = observe();
    }
    const measure = new ResizeObserver(([entry]) => {
      compact = entry.contentRect.width * devicePixelRatio <= 960;
    });
    if (size === 'adaptive') measure.observe(host);
    const visibility = () => { pageVisible = !document.hidden; };
    visibility();
    if (center) window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', visibility);
    return () => {
      observer.disconnect();
      measure.disconnect();
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', visibility);
    };
  });

  $effect(() => {
    if (!visible || !pageVisible || prefersReducedMotion.current) return;
    const full = src;
    const candidate = size === 'compact' || (size === 'adaptive' && compact) ? compactVideo(full) : full;
    const player = video;
    let release: (() => void) | undefined;
    function start(url: string) {
      player.src = url;
      player.play().catch(() => { /* Keep the existing still if autoplay is unavailable. */ });
    }
    function playing() {
      renderer = 'native';
      release = presentTexture(player, canvas, mode => { renderer = mode; });
    }
    function retry() {
      release?.();
      renderer = 'poster';
      if (candidate !== full) start(full);
    }
    // Passing the pointer over a row shouldn't start a download.
    const timer = setTimeout(() => {
      player.addEventListener('playing', playing, { once: true });
      player.addEventListener('error', retry, { once: true });
      start(candidate);
    }, 160);
    return () => {
      clearTimeout(timer);
      player.removeEventListener('playing', playing);
      player.removeEventListener('error', retry);
      release?.();
      renderer = 'poster';
      player.pause();
      player.removeAttribute('src');
      player.load();
    };
  });
</script>

<span bind:this={host} data-renderer={renderer} class="demo-video" class:ready={renderer !== 'poster'} aria-hidden="true">
  <video bind:this={video} muted loop playsinline disablepictureinpicture preload="none" tabindex="-1"
    style:object-fit={fit} style:opacity={renderer === 'native' ? 1 : 0}></video>
  <canvas bind:this={canvas} style:object-fit={fit} style:opacity={renderer === 'webgpu' ? 1 : 0}></canvas>
</span>

<style>
  .demo-video, video, canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
  .demo-video { opacity: 0; background: #08080b; }
  .ready { opacity: 1; transition: opacity 240ms ease-out; }
</style>
