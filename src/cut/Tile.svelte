<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import Icon from '../studio/Icon.svelte';
  import { connectionsFor, type Item } from './collection';

  let { item, expanded, related, highlight, toggle }: {
    related: (slug: string) => void;
    item: Item;
    expanded: boolean;
    highlight: (image: HTMLImageElement) => void;
    toggle: () => void;
  } = $props();

  const connections = $derived(connectionsFor(item));
  let preview = $state(0);
  let selected = $state(0);
  const frame = $derived(expanded ? selected : preview);
  let hovered = $state(false);
  let image: HTMLImageElement;
  let touchX = 0;
  let swiped = false;
  const count = $derived(item.stills.length);

  function enter(e: PointerEvent) {
    if (expanded || e.pointerType === 'touch') return;
    hovered = true;
    highlight(image);
  }

  function leave() {
    hovered = false;
    preview = 0;
  }

  $effect(() => {
    if (!hovered || expanded || prefersReducedMotion.current || count < 2) return;
    const timer = setInterval(() => preview = (preview + 1) % count, 2150);
    return () => clearInterval(timer);
  });
</script>

<button class="tile" aria-expanded={expanded} aria-label={`${expanded ? 'Collapse' : 'Expand'} ${item.name}`}
  onpointerenter={enter} onpointerleave={leave}
  ontouchstart={e => { touchX = e.touches[0].clientX; swiped = false; }}
  ontouchend={e => {
    const dx = touchX - e.changedTouches[0].clientX;
    if (expanded && Math.abs(dx) > 45) {
      swiped = true;
      selected = (selected + Math.sign(dx) + count) % count;
    }
  }}
  onclick={() => {
    if (!swiped) {
      // The transition can fire pointerleave before the expanded layout renders.
      if (!expanded) selected = preview;
      else leave();
      toggle();
    }
    swiped = false;
  }}>
  <span class="image">
    <img class="poster" bind:this={image} src={item.stills[0]} alt="" draggable="false" />
    {#if expanded || hovered || frame !== 0}
      {#each item.stills.slice(1) as url, i (url)}
        <img class="scrub" class:visible={frame === i + 1} src={url} alt="" draggable="false" />
      {/each}
      {#if !expanded}
        <span class="segments" aria-hidden="true">
          <span>{item.labels[frame]}</span>
          {#each item.stills as url, i (url)}<i class:current={i === frame}></i>{/each}
        </span>
      {/if}
      <span class="corner"><Icon name={expanded ? 'minimize' : 'maximize'} size={14}/></span>
    {/if}
  </span>
  <span class="title">{item.title}</span>
</button>

{#if expanded}
  <div class="steps" role="group" aria-label="Project stills">
    {#each item.labels as label, i (label)}
      <button aria-pressed={frame === i} onclick={() => selected = i}>{label}</button>
    {/each}
  </div>
  <div class="facts">
    <dl>
      {#each [['Year',item.year], ['Category',item.category], ['Status',item.status]] as field (field[0])}
        <dt>{field[0]}</dt><dd>{field[1]}</dd>
      {/each}
    </dl>
    <div>
      <p>{item.line}</p>
      {#if item.link}
        <a href={item.link} target="_blank" rel="noopener">{item.linkLabel ?? 'Open site'} <Icon name="arrow-up-right" size={14}/></a>
      {:else}
        <span class="role">{item.role}</span>
      {/if}
    </div>
  </div>
  {#if connections.length}
    <div class="connections">
      {#each connections as link (link.slug)}
        <button onclick={() => related(link.slug)}>{link.label} <strong>{link.name}</strong></button>
      {/each}
    </div>
  {/if}
{:else}
  <p class="summary">{item.line}</p>
  {#if item.link}
    <a class="direct" href={item.link} target="_blank" rel="noopener"
      title={item.linkLabel ?? 'Open site'} aria-label={`${item.name} — ${item.linkLabel ?? 'Open site'}`}>
      <Icon name="arrow-up-right" size={15}/>
    </a>
  {/if}
{/if}
