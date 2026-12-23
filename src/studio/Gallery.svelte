<script lang="ts">
  import { onMount } from 'svelte';
  import FilterGroup from './FilterGroup.svelte';
  import PreviewText from './PreviewText.svelte';
  import type { Preferences } from './preferences.svelte';
  import { Rail } from './rail';
  import { projectPath, type Camera, type Cover, type Mode, type Navigate } from './work';
  import './styles/gallery.css';

  interface Props {
    active: boolean;
    mode: Mode;
    covers: Cover[];
    selected: number;
    prefs: Preferences;
    camera: Camera;
    select: (index: number) => void;
    navigate: Navigate;
  }

  let { active, mode, covers, selected, prefs, camera, select, navigate }: Props = $props();

  const unique = (list: string[]) => ['All', ...Array.from(new Set(list)).sort((a, b) => a.localeCompare(b))];

  let root: HTMLElement;
  let rail: Rail | null = null;
  let explored = $state(false);
  let category = $state('All');
  let tool = $state('All');

  const portfolio = $derived(mode === 'portfolio');
  const showFilters = $derived(!portfolio && selected < 0 && explored);
  const categories = $derived(unique(covers.flatMap((item) => item.categories)));
  const filtered = $derived(
    covers.flatMap((item, i) => (category === 'All' || item.categories.includes(category) ? [i] : [])),
  );
  const skills = $derived(unique(filtered.flatMap((i) => covers[i].skills)));
  const visible = $derived(filtered.filter((i) => tool === 'All' || covers[i].skills.includes(tool)));

  function switchMode(next: Mode) {
    navigate(`#${next}`, true);
  }

  function currentOptions() {
    return {
      active,
      mode,
      selected,
      prefs: {
        theme: prefs.theme,
        fullColor: prefs.fullColor,
        consoleOpen: prefs.consoleOpen,
      },
      covers,
      visible,
      select,
      switchMode,
    };
  }

  onMount(() => {
    const animator = new Rail(root, camera, currentOptions());
    rail = animator;
    return () => {
      animator.destroy();
      rail = null;
    };
  });

  $effect(() => {
    const opts = currentOptions();
    rail?.configure(opts);
  });

  $effect(() => {
    if (selected < 0 || !document.activeElement?.matches('.plate, .index-tick')) return;
    const link = root?.querySelectorAll<HTMLAnchorElement>('.plate')[selected];
    link?.focus({ preventScroll: true });
  });

  $effect(() => {
    if (!active) return;
    const isPortfolio = portfolio;
    const currentSelected = selected;
    const excluded = (target: EventTarget | null) =>
      target instanceof Element && !!target.closest('.telemetry, input, textarea, select');

    function move(delta: number, key = false) {
      if (!delta) return;
      explored = true;
      rail?.scroll(delta, key);
    }

    function wheel(e: WheelEvent) {
      if (e.ctrlKey || excluded(e.target)) return;
      e.preventDefault();
      const amount = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      move(amount * (e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? window.innerHeight * 0.85 : 1));
    }

    function keyDown(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey || excluded(e.target)) return;
      const control = e.target instanceof Element && e.target.closest('a, button');
      if (e.key === 'Escape') {
        if (currentSelected >= 0) select(-1);
        else if (isPortfolio) switchMode('gallery');
        else {
          category = 'All';
          tool = 'All';
        }
        return;
      }
      if (e.key === 'Enter' && !control && !isPortfolio) {
        if (currentSelected < 0) select(rail?.center ?? 0);
        else root?.querySelectorAll<HTMLAnchorElement>('.plate')[currentSelected]?.click();
        return;
      }
      if (e.key === ' ' && control && !control.matches('.plate')) return;
      const positive = ['ArrowRight', 'ArrowDown', ' '].includes(e.key);
      const negative = ['ArrowLeft', 'ArrowUp'].includes(e.key);
      if (positive || negative) {
        e.preventDefault();
        if (!isPortfolio && currentSelected < 0 && control instanceof HTMLElement && control.matches('.plate,.index-tick')) {
          control.blur();
        }
        move(positive ? 215 : -215, true);
      }
    }

    let drag: { x: number; y: number; id: number } | null = null;
    let moved = false;

    function down(e: PointerEvent) {
      moved = false;
      if (e.button || !e.isPrimary || excluded(e.target)) return;
      if (e.target instanceof Element && e.target.closest('nav,.filters,.project-index,.site-link,.scroll-hint')) return;
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    }

    function pointerMove(e: PointerEvent) {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = drag.x - e.clientX;
      const dy = drag.y - e.clientY;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;
      const amount = isPortfolio || Math.abs(dy) > 1.5 * Math.abs(dx) ? dy : dx;
      move(amount * (isPortfolio ? 1.7 : e.pointerType === 'touch' ? 4 : 2.5));
      drag.x = e.clientX;
      drag.y = e.clientY;
    }

    function end() {
      drag = null;
    }

    function cancelDragClick(e: MouseEvent) {
      if (moved && e.detail > 0) {
        e.stopPropagation();
        e.preventDefault();
      }
      moved = false;
    }

    window.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', keyDown);
    window.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
    window.addEventListener('click', cancelDragClick, true);
    return () => {
      window.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', pointerMove);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      window.removeEventListener('click', cancelDragClick, true);
    };
  });
</script>

<main
  bind:this={root}
  class="gallery fixed inset-0 select-none"
  class:in-portfolio={portfolio}
  hidden={!active}
  aria-label={portfolio ? 'Portfolio' : 'Project gallery'}
  aria-describedby="gallery-instructions"
>
  <p class="sr-only" id="gallery-instructions">
    {#if portfolio}
      Choose a project to open it, or press Escape for the gallery.
    {:else}
      Use the arrow keys to browse. Press Enter to enlarge a cover and again to open its project page. Escape closes a preview.
    {/if}
  </p>

  {#if selected >= 0}
    <button class="absolute inset-0 cursor-pointer" aria-label="Close preview" onclick={() => select(-1)}></button>
  {/if}

  <div class="project-index" inert={portfolio} aria-label="Gallery position">
    {#each covers as frame, i (frame.slug)}
      <button
        class="index-tick"
        tabindex={-1}
        disabled={!visible.includes(i)}
        title={frame.title}
        aria-label={`Go to ${frame.title}`}
        aria-pressed={selected === i}
        style:animation-delay={`${(i * 263 + 49) % 560}ms`}
        onclick={() => (selected >= 0 ? select(i) : rail?.seek(i))}
      ></button>
    {/each}
  </div>

  <div class="rail">
    {#each covers as frame, i (frame.slug)}
      {@const available = portfolio || visible.includes(i)}
      {@const current = selected === i}
      {@const preview = !portfolio && !current}
      <a
        class="plate"
        inert={!available}
        draggable="false"
        href={projectPath(frame)}
        aria-label={`${preview ? 'Preview' : 'Open'} ${frame.title}`}
        onpointerenter={(e) => {
          if (e.pointerType !== 'touch') rail?.point(i);
        }}
        onpointerleave={() => rail?.point(-1)}
        onfocus={(e) => {
          if (e.currentTarget.matches(':focus-visible')) {
            rail?.seek(i);
            rail?.point(i);
          }
        }}
        onblur={() => rail?.point(-1)}
        onclick={(e) => {
          if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          if (preview) select(i);
          else navigate(projectPath(frame));
        }}
      >
        <div class="plate-reveal" style:animation-delay={`${(i * 157 + 89) % 330}ms`}>
          <div class="plate-art">
            <img
              src={frame.image}
              alt={frame.title}
              draggable="false"
              loading={active ? 'eager' : 'lazy'}
              decoding="async"
            />
          </div>
          <div class="plate-caption" aria-hidden="true">
            <strong>{frame.title}</strong>
            <span>{frame.category}</span>
          </div>
        </div>
      </a>
    {/each}
  </div>

  <div class="portfolio-headings" aria-hidden={!portfolio}>
    <h2 class="section-marker">{covers[0]?.experimental ? 'Lab' : 'Selected Work'}</h2>
  </div>

  <PreviewText {selected} {covers} />

  <button
    class="scroll-hint"
    class:visible={!portfolio && selected < 0 && !explored}
    disabled={portfolio || selected >= 0 || explored}
    tabindex={-1}
    onclick={() => {
      explored = true;
      rail?.scroll(520);
    }}
  >
    <span>Scroll to explore</span>
  </button>

  <div class="bottom-panel filters" class:shown={showFilters} inert={!showFilters}>
    <FilterGroup
      label="Category"
      options={categories}
      value={category}
      onSelect={(option) => {
        category = option;
        if (!covers.some((f) => (option === 'All' || f.categories.includes(option)) && f.skills.includes(tool))) {
          tool = 'All';
        }
      }}
    />
    <span class="panel-rule"></span>
    <FilterGroup
      label="Tool"
      options={skills}
      value={tool}
      onSelect={(option) => {
        tool = option;
      }}
    />
  </div>
</main>
