<script lang="ts">
  import { onMount } from 'svelte';
  import { reducedMotion } from './preferences.svelte';
  import type { Camera, Scene } from './work';

  interface Props {
    scene: Scene;
    camera: Camera;
    loading: boolean;
  }

  let { scene, camera, loading }: Props = $props();
  let canvas: HTMLCanvasElement;

  // Project the four walls and the back plane toward the same vanishing point.
  function drawRoom(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    vpX: number,
    vpY: number,
    depth: number,
    warp: number,
    time: number,
  ) {
    const cols = Math.max(2, Math.round((7 * width) / height));
    const rows = 7;
    const vanX = ((1 + vpX) * width) / 2;
    const vanY = ((1 - vpY) * height) / 2;
    const backX = vanX * depth;
    const backY = vanY * depth;
    const backW = width * (1 - depth);
    const backH = height * (1 - depth);
    ctx.clearRect(0, 0, width, height);

    function line(x: number, y: number, ex: number, ey: number) {
      ctx.moveTo(x, y);
      if (warp < 0.1) {
        ctx.lineTo(ex, ey);
        return;
      }
      const steps = Math.ceil(Math.hypot(x - ex, y - ey) / 7);
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const a = x + (ex - x) * t;
        const b = y + (ey - y) * t;
        const dx = Math.cos(a * 0.016 + b * 0.033 + time) + 0.36 * Math.sin(b * 0.09 - time);
        const dy = Math.sin(a * 0.021 + b * 0.012 - time) + 0.3 * Math.cos(a * 0.076 + time);
        const px = a + dx * warp;
        const py = b + dy * warp * 0.65;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    }

    function wall(x: number, y: number, ex: number, ey: number, count: number) {
      const x2 = backX + x * (1 - depth);
      const y2 = backY + y * (1 - depth);
      const tint = ctx.createLinearGradient(x, y, x2, y2);
      tint.addColorStop(0, '#ccc');
      tint.addColorStop(1, '#696969');
      ctx.strokeStyle = tint;
      ctx.beginPath();
      for (let i = 0; i <= count; i++) {
        const fx = x + ((ex - x) * i) / count;
        const fy = y + ((ey - y) * i) / count;
        line(fx, fy, backX + fx * (1 - depth), backY + fy * (1 - depth));
      }
      ctx.stroke();
    }

    if (depth > 0.001) {
      wall(0, 0, width, 0, cols);
      wall(0, height, width, height, cols);
      wall(0, 0, 0, height, rows);
      wall(width, 0, width, height, rows);
      for (let i = 1; i < rows; i++) {
        const z = i / rows;
        const amount = (depth * z) / (1 - depth + depth * z);
        const x = vanX * amount;
        const y = vanY * amount;
        const right = x + width * (1 - amount);
        const bottom = y + height * (1 - amount);
        const value = Math.round(204 - 99 * z);
        ctx.strokeStyle = `rgb(${value},${value},${value})`;
        ctx.beginPath();
        line(x, y, right, y);
        line(x, bottom, right, bottom);
        line(x, y, x, bottom);
        line(right, y, right, bottom);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = '#696969';
    ctx.beginPath();
    for (let i = 0; i <= cols; i++) {
      const x = backX + (backW * i) / cols;
      line(x, backY, x, backY + backH);
    }
    for (let i = 0; i <= rows; i++) {
      const y = backY + (backH * i) / rows;
      line(backX, y, backX + backW, y);
    }
    ctx.stroke();
  }

  onMount(() => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width = 0;
    let height = 0;
    let request = 0;
    let dirty = true;
    let last = performance.now();
    let lastDraw = 0;
    let x = 0;
    let y = 0;
    let shift = 0;
    let depth = 0.4;
    let warp = 0;
    let fromDepth = depth;
    let fromWarp = warp;
    let fromShift = shift;
    let changedAt = last;
    let previousScene: Scene | undefined;
    const reduced = reducedMotion();

    function resize() {
      const ratio = Math.min(1.5, window.devicePixelRatio || 1);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx!.lineWidth = 2.6 / Math.sqrt(ratio);
      dirty = true;
    }

    function tick(now: number) {
      request = requestAnimationFrame(tick);
      const seconds = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (scene !== previousScene) {
        previousScene = scene;
        fromDepth = depth;
        fromWarp = warp;
        fromShift = shift;
        changedAt = now;
        dirty = true;
      }
      // Articles animate a pre-rendered displacement of the grid instead of
      // re-evaluating a full-screen noise filter on every scroll or video frame.
      if (scene === 'post') return;
      const age = reduced ? 12000 : now - changedAt;
      const ease = (ms: number) => (1 - Math.cos(Math.PI * Math.min(1, age / ms))) / 2;
      const close = scene === 'focus';
      const orbit = scene === 'portfolio';
      const lens = close ? 0.741 : scene === 'about' ? 0 : 0.4;
      const duration = close ? 10000 : scene === 'about' ? 4000 : 2000;
      const newDepth = lens + (fromDepth - lens) * Math.pow(1 - Math.min(1, age / duration), 3);
      const newWarp = fromWarp + ((close ? 3.2 : 0) - fromWarp) * ease(close ? 5000 : 600);
      const pan = fromShift + ((orbit ? 1.8 : 0) - fromShift) * ease(1500);
      const follow = reduced ? 1 : 1 - Math.exp(-3.45 * seconds);
      const newX = x + ((loading ? 0 : camera.progress * 0.85) - x) * follow;
      const newY = y + ((orbit ? camera.scroll / 3000 : 0) - y) * follow;
      const drift = Math.abs(newX - x) + Math.abs(newY - y) + Math.abs(depth - newDepth) + Math.abs(shift - pan);
      if (
        !dirty &&
        drift < 0.00001 &&
        Math.abs(warp - newWarp) < 0.01 &&
        (reduced || warp < 0.1 || now - lastDraw < 60)
      ) {
        return;
      }
      x = newX;
      y = newY;
      depth = newDepth;
      shift = pan;
      warp = newWarp;
      lastDraw = now;
      dirty = false;
      drawRoom(ctx!, width, height, x + shift, y, depth, warp, reduced ? 0 : now / 5500);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    tick(last);
    return () => {
      cancelAnimationFrame(request);
      observer.disconnect();
    };
  });
</script>

<div class="room pointer-events-none fixed inset-0" aria-hidden="true">
  <canvas bind:this={canvas} class="w-full h-full"></canvas>
</div>
