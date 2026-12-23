import { reducedMotion, type Preferences } from './preferences.svelte';
import type { Camera, Cover, Mode } from './work';

type Pose = {
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
  tilt: number;
  gray: number;
  light: number;
  opacity: number;
};

export interface RailOptions {
  mode: Mode;
  active: boolean;
  selected: number;
  visible: number[];
  prefs: Preferences;
  covers: Cover[];
  select: (index: number) => void;
  switchMode: (mode: Mode) => void;
}

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const ease = (t: number) => (1 - Math.cos(Math.PI * clamp(t, 0, 1))) / 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const px = (n: number) => `${n.toFixed(2)}px`;
const hidden = { z: 0, tilt: 0, gray: 1, light: 0.3, opacity: 0 };
const poseKeys: (keyof Pose)[] = ['x', 'y', 'w', 'h', 'z', 'tilt', 'gray', 'light', 'opacity'];

function sameList(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function layout(width: number, height: number, count: number) {
  const mobile = width <= 1024;
  const margin = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pad')) || 60;
  const available = width - 2 * margin;
  const gap = clamp(width * 0.012, 10, 22);
  const columns = width < 680 ? 1 : 2;
  const w = (available - gap * (columns - 1)) / columns;
  const h = (w * 9) / 16;
  const top = margin + 68;
  const grid = Array.from({ length: count }, (_, i) => ({
    x: margin + (i % columns) * (w + gap) + w / 2,
    y: top + Math.floor(i / columns) * (h + gap) + h / 2,
    w,
    h,
  }));
  const maxY = Math.max(0, top + Math.ceil(count / columns) * (h + gap) + margin + 72 - height);

  // Fit the eight covers between the navigation margins on wide screens.
  // On phones, keep each one large enough to recognize and swipe between.
  const minStrip = width >= 960 ? 0 : Math.min(146, width * 0.36, height * 0.32);
  const strip = Math.max((available + gap) / count - gap, minStrip);
  const step = strip + gap;
  const start = clamp((available - strip) / (2 * step), 0, (count - 1) / 2);
  const stripH = Math.min(strip * 3.3, height * (width < 680 ? 0.38 : 0.46));
  const reserve = height <= 545 ? 92 : mobile ? (height <= 660 && width >= 480 ? 150 : margin + 192) : margin + 128;
  const previewH = Math.max(1, Math.min(height * 0.65, height - margin - 38 - reserve, width * 0.525));
  const previewY = Math.min(height / 2, height - reserve - previewH / 2);
  return { width, height, strip, stripH, step, start, previewH, previewY, grid, maxY };
}

// The same DOM images move between all three arrangements. Keeping the spring
// state outside component reactivity avoids re-rendering on every animation frame.
export class Rail {
  private readonly items: { element: HTMLElement; art: HTMLElement; image: HTMLImageElement; tick: HTMLElement }[];
  private readonly scene: HTMLElement;
  private readonly headings: HTMLElement;
  private readonly camera: Camera;
  private readonly reduced = reducedMotion();
  private options: RailOptions;
  private size!: ReturnType<typeof layout>;
  private poses: Pose[] = [];
  private transition?: { at: number; from: Pose[]; duration: number };
  private request = 0;
  private previousTime = 0;
  private lastGesture = 0;
  private lastMode = -1000;
  private lastSelect = -1000;
  private hover = -1;
  private position = 0;
  private target = 0;
  private velocity = 0;
  private curve = 0;
  private tilt = 0;
  private scrollY = 0;
  private targetY = 0;
  private velocityY = 0;
  private pressure = 0;

  constructor(root: HTMLElement, camera: Camera, options: RailOptions) {
    this.scene = root.querySelector('.rail')!;
    this.headings = root.querySelector('.portfolio-headings')!;
    const ticks = root.querySelectorAll<HTMLElement>('.index-tick');
    this.items = Array.from(root.querySelectorAll<HTMLElement>('.plate'), (element, i) => ({
      element,
      art: element.querySelector('.plate-art')!,
      image: element.querySelector('img')!,
      tick: ticks[i],
    }));
    this.camera = camera;
    this.options = { ...options, mode: 'gallery' };
    this.resize();
    this.configure(options, true);
    window.addEventListener('resize', this.resize);
  }

  destroy() {
    window.removeEventListener('resize', this.resize);
    cancelAnimationFrame(this.request);
  }

  get center() {
    const list = this.options.visible;
    return list[clamp(Math.round(this.position), 0, list.length - 1)];
  }

  private get bounds() {
    return { min: 0, max: Math.max(0, this.options.visible.length - 1) };
  }

  private resize = () => {
    const size = layout(window.innerWidth, window.innerHeight, this.items.length);
    if (!this.size || Math.abs(this.position - this.size.start) < 0.01) {
      this.position = this.target = Math.min(size.start, this.bounds.max / 2);
    }
    this.size = size;
    this.scene.style.perspective = px(size.strip * 10.64);
    this.scene.parentElement!.style.setProperty('--preview-bottom', px(size.previewY + size.previewH / 2));
    this.targetY = this.scrollY = clamp(this.scrollY, 0, size.maxY);
    this.transition = undefined;
    this.poses = this.items.map((_, i) => this.pose(i));
    this.render(1, true);
  };

  configure(options: RailOptions, initial = false) {
    const old = this.options;
    this.options = options;
    const now = performance.now();
    if (options.mode !== old.mode) {
      this.lastMode = now;
      this.velocity = this.velocityY = this.pressure = 0;
      this.curve = this.tilt = 0;
      this.hover = -1;
      this.scrollY = this.targetY = 0;
      this.transition = {
        at: now,
        from: this.poses.map((p) => ({ ...p })),
        duration: initial ? 1700 : 750,
      };
    }
    if (!sameList(options.visible, old.visible)) {
      this.velocity = 0;
      this.target = Math.min(this.size.start, this.bounds.max / 2);
      this.position = this.target;
    }
    if (options.selected !== old.selected) {
      this.velocity = 0;
      if (options.selected >= 0) {
        this.curve = this.tilt = 0;
        // Keep the browsing position while a cover is open. When advancing
        // across the strip on mobile, bring an offscreen neighbor into view.
        const rank = options.visible.indexOf(options.selected);
        const reach = (this.size.width - this.size.strip) / (2 * this.size.step);
        if (Math.abs(rank - this.target) > reach + 0.01) this.target = rank;
      }
    }
    if (!options.active) {
      this.velocity = this.velocityY = 0;
      this.hover = -1;
      this.transition = undefined;
      return;
    }
    this.wake();
  }

  point(index: number) {
    if (index === this.hover) return;
    this.hover = index;
    this.wake();
  }

  seek(index: number) {
    if (this.options.selected >= 0) return;
    if (this.options.mode === 'portfolio') {
      const target = this.size.grid[index];
      if (
        target &&
        (target.y - target.h / 2 < this.scrollY + 90 || target.y + target.h / 2 > this.scrollY + this.size.height - 80)
      ) {
        this.targetY = clamp(target.y - this.size.height / 2, 0, this.size.maxY);
        this.velocityY = 0;
      }
    } else {
      const { min, max } = this.bounds;
      this.target = clamp(this.options.visible.indexOf(index), min, max);
      this.velocity = 0;
    }
    this.wake();
  }

  scroll(delta: number, key = false) {
    if (!delta) return;
    const { mode, selected, visible, select } = this.options;
    const now = performance.now();
    if (mode === 'portfolio') {
      if (now - this.lastMode < 500) return;
      const top = delta < 0 && this.targetY <= 0;
      const bottom = delta > 0 && this.targetY >= this.size.maxY;
      if (top || bottom) {
        this.pressure += Math.abs(delta);
        this.velocityY = 0;
        if (this.pressure >= 550) {
          const { min, max } = this.bounds;
          this.position = this.target = top ? max : min;
          this.options.switchMode('gallery');
        }
      } else {
        this.pressure = 0;
        this.velocityY = clamp(this.velocityY + delta * 0.24, -1200, 1200);
      }
    } else if (selected >= 0) {
      if (!key && (Math.abs(delta) < 10 || now - this.lastSelect < 550)) return;
      this.lastSelect = now;
      const next = visible[visible.indexOf(selected) + Math.sign(delta)];
      if (next !== undefined) select(next);
    } else if (key) {
      const next = delta > 0 ? Math.floor(this.target) + 1 : Math.ceil(this.target) - 1;
      if (next < 0 || next >= visible.length) this.options.switchMode('portfolio');
      else this.seek(visible[next]);
    } else {
      this.velocity = clamp(this.velocity + delta / 7400, -0.5, 0.5);
    }
    this.wake();
  }

  private wake() {
    this.lastGesture = performance.now();
    if (!this.request && this.options.active) {
      this.previousTime = this.lastGesture;
      this.request = requestAnimationFrame(this.tick);
    }
  }

  private tick = (now: number) => {
    this.request = 0;
    if (!this.options.active) return;
    const dt = clamp((now - this.previousTime) * 0.06, 0.1, 5);
    this.previousTime = now;
    this.advance(dt, now);
    this.render(dt, this.reduced);
    const running = Math.abs(this.velocity) > 0.0004 || Math.abs(this.velocityY) > 0.1 || this.transition;
    if (running || now - this.lastGesture < 2350) this.request = requestAnimationFrame(this.tick);
  };

  private advance(dt: number, now: number) {
    const { min, max } = this.bounds;
    const { mode, selected, visible } = this.options;
    if (mode === 'portfolio') {
      const falloff = 0.84 ** dt;
      this.pressure *= 0.96 ** dt;
      this.targetY = clamp(this.targetY + this.velocityY * 5.25 * (1 - falloff), 0, this.size.maxY);
      this.velocityY *= falloff;
      this.scrollY = this.reduced ? this.targetY : mix(this.scrollY, this.targetY, 1 - 0.9 ** dt);
      this.camera.scroll = this.scrollY;
      return;
    }

    // Integrate wheel impulses in strip widths so a trackpad and a mouse have
    // the same travel on both high-refresh displays and slower phones.
    const drag = 0.95 ** dt;
    this.target += this.velocity * 19 * (1 - drag);
    this.velocity *= drag;
    if (Math.abs(this.velocity) < 0.0004) this.velocity = 0;
    const edge = clamp(this.target, min, max);
    const overrun = this.target - edge;
    if (Math.abs(overrun) > 0.55 && now - this.lastMode > 450 && this.velocity) {
      this.velocity = 0;
      this.target = edge;
      this.options.switchMode('portfolio');
      return;
    }
    this.target = edge + overrun * 0.922 ** dt;
    const before = this.position;
    this.position = mix(before, edge + overrun * 0.28, 1 - 0.508 ** dt);
    const shift = this.position - before;
    const speed = selected < 0 && !this.reduced ? shift / dt : 0;
    if (Math.abs(speed) > 0.006) {
      this.curve = mix(this.curve, Math.min(1, 3 * Math.abs(speed)), 1 - 0.92 ** dt);
      this.tilt = mix(this.tilt, clamp(speed * 2.55, -1, 1), 1 - 0.945 ** dt);
    } else {
      this.curve *= 0.93 ** dt;
      this.tilt *= 0.967 ** dt;
    }
    if (!this.transition && selected < 0) {
      for (const p of this.poses) p.x -= shift * this.size.step;
    }
    const rank = selected < 0 ? this.position - min : visible.indexOf(selected);
    const span = selected < 0 ? max - min : visible.length - 1;
    this.camera.progress = span ? clamp((2 * rank) / span - 1, -1, 1) : 0;
  }

  private pose(index: number): Pose {
    const { mode, visible, selected } = this.options;
    const { width, height, strip, stripH, step, grid, previewH, previewY } = this.size;
    const rank = visible.indexOf(index);
    const hovered = this.hover === index;
    const y = height / 2;
    const distance = rank - this.position;
    const x = width / 2 + distance * step;
    if (mode === 'portfolio') {
      const cell = grid[index];
      return {
        ...cell,
        y: cell.y - this.scrollY,
        z: 0,
        tilt: 0,
        gray: hovered ? 1 : 0,
        light: hovered ? 0.32 : 1,
        opacity: 1,
      };
    }
    if (rank < 0) {
      return { ...hidden, x: this.poses[index]?.x ?? x, y, w: strip * 0.82, h: stripH * 0.82 };
    }
    if (selected >= 0) {
      const aspect = 16 / 9;
      const w = Math.min(width * 0.84, previewH * aspect);
      const h = w / aspect;
      const offset = rank - visible.indexOf(selected);
      if (!offset) return { x: width / 2, y: previewY, w, h, z: 0, tilt: 0, gray: 0, light: 1, opacity: 1 };
      const margin = width * 0.04;
      const dx = (w - h) / 2 + Math.abs(offset) * (h + margin);
      return {
        x: width / 2 + Math.sign(offset) * dx,
        y: previewY,
        w: h,
        h,
        z: 0,
        tilt: 0,
        gray: hovered ? 0.275 : 0.55,
        light: hovered ? 0.79 : 0.58,
        opacity: hovered ? 0.71 : 0.42,
      };
    }

    const r = distance / 2.5;
    const strength = Math.exp(-r * r);
    const glow = hovered ? 1 : (strength * this.curve) ** 0.8;
    const tilt = Math.abs(this.tilt) * 102 * r * Math.abs(r) * strength - 20 * this.tilt;
    const z = strip * 3.2 * this.curve * strength;
    return {
      x,
      y,
      w: strip,
      h: stripH,
      z: z < 0.5 ? 0 : z,
      tilt: Math.abs(tilt) < 0.5 ? 0 : tilt,
      gray: 1 - glow,
      light: 0.8 + 0.2 * glow,
      opacity: 1,
    };
  }

  private render(dt: number, instant: boolean) {
    const { prefs, mode, selected, visible } = this.options;
    const grid = mode === 'portfolio';
    const progress = this.transition ? ease((performance.now() - this.transition.at) / this.transition.duration) : 1;
    const drift = 1 - 0.91 ** dt;
    const change = 1 - 0.895 ** dt;
    const wash = prefs.theme === 'light' ? 0.35 : 0.05;
    this.items.forEach(({ element, art, tick }, i) => {
      const target = this.pose(i);
      const p = this.poses[i];
      const start = this.transition?.from[i];
      for (const field of poseKeys) {
        if (start && !instant) p[field] = mix(start[field], target[field], progress);
        else if (instant || field === 'z' || field === 'tilt') p[field] = target[field];
        else {
          const shape = field === 'x' || field === 'y' || field === 'w' || field === 'h';
          const factor = grid && shape ? 1 : shape ? drift : change;
          const result = mix(p[field], target[field], factor);
          p[field] = Math.abs(result - target[field]) < (shape ? 0.04 : 0.001) ? target[field] : result;
        }
      }
      const current = selected === i;
      const active = grid || visible.includes(i);
      element.style.opacity = (prefs.fullColor && active && !grid ? 1 : p.opacity).toFixed(3);
      if (p.opacity > 0) {
        const tx = p.x - p.w / 2;
        const ty = p.y - p.h / 2;
        element.style.width = px(p.w);
        element.style.height = px(p.h);
        element.style.transform = `translate3d(${px(tx)},${px(ty)},${px(p.z)}) rotateY(${p.tilt.toFixed(2)}deg)`;
        element.style.zIndex = String(current ? 101 : active ? 80 - Math.round(Math.abs(i - this.center)) : 0);
        const bright = p.light + 2 * wash * (1 - p.light);
        const invert = (wash * (1 - p.light)) / bright;
        art.style.filter =
          (prefs.fullColor && !grid) || (p.gray === 0 && p.light === 1)
            ? 'none'
            : `grayscale(${p.gray.toFixed(3)}) invert(${invert.toFixed(3)}) brightness(${bright.toFixed(3)})`;
        art.style.setProperty('--crop', `${(this.options.covers[i].focalX * 100 + p.tilt * 0.13).toFixed(2)}%`);
      }
      const range = (visible.indexOf(i) - this.position) / 1.8;
      const near = Math.exp(-range * range);
      const alpha = selected >= 0 ? (current ? 1 : 0.1) : 0.19 + 0.43 * near;
      tick.style.opacity = (active && !grid ? alpha : 0).toFixed(3);
      tick.style.setProperty('--bar', px(16 + 10 * (selected < 0 ? this.curve * near : current ? 1 : 0)));
    });
    if (instant || progress === 1) this.transition = undefined;
    this.headings.style.transform = `translateY(${px(-this.scrollY)})`;
  }
}
