<script lang="ts">
  import Icon from './Icon.svelte';
  import Letters from './Letters.svelte';
  import { reducedMotion } from './preferences.svelte';
  import type { Cover } from './work';

  interface Props {
    selected: number;
    covers: Cover[];
  }

  let { selected, covers }: Props = $props();
  let displayed = $state(-1);

  $effect(() => {
    const target = selected;
    if (target === displayed) return;
    const delay = reducedMotion() ? 0 : displayed < 0 ? 260 : 385;
    const timer = window.setTimeout(() => {
      displayed = target;
    }, delay);
    return () => window.clearTimeout(timer);
  });

  const frame = $derived(covers[displayed]);
  const fields = $derived(
    frame
      ? ([
          ['Year', frame.year],
          ['Category', frame.category],
          ['Status', frame.status],
        ] as const)
      : [],
  );
  const words = $derived(frame ? frame.title.split(' ') : []);
</script>

{#if frame}
  {#key displayed}
    <section
      class="preview-text pointer-events-none"
      class:leaving={displayed !== selected}
      aria-live="polite"
      style:color={frame.ink}
    >
      <h1 class="preview-title" aria-label={frame.title}>
        {#each words as word, i (i)}
          {#if i > 0}{' '}{/if}<span class="inline-block whitespace-nowrap"><Letters text={word} /></span>
        {/each}
      </h1>
      <div class="bottom-panel metadata">
        <dl>
          {#each fields as [key, value], i (key)}
            <div class="meta-row">
              <div style:animation-delay={`${70 + i * 65}ms`}>
                <dt>{key}</dt>
                <dd title={value}>{value}</dd>
              </div>
            </div>
          {/each}
        </dl>
        <span class="panel-rule"></span>
        <div class="meta-copy">
          <p>{frame.line}</p>
          {#if frame.link}
            <a
              class="site-link"
              href={frame.link}
              target="_blank"
              rel="noopener noreferrer"
              inert={displayed !== selected}
            >
              {frame.linkLabel || 'Open site'} <Icon name="arrow-up-right" />
            </a>
          {/if}
        </div>
      </div>
    </section>
  {/key}
{/if}
