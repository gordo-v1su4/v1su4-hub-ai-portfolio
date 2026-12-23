<script lang="ts">
  import { reducedMotion } from './preferences.svelte';

  interface Props {
    label: string;
    options: string[];
    value: string;
    onSelect: (value: string) => void;
  }

  let { label, options, value, onSelect }: Props = $props();
  let listEl: HTMLDivElement;
  let oldLayout = new Map<string, DOMRect>();

  $effect(() => {
    // Re-run whenever the option list changes to FLIP-animate chips cleanly.
    options;
    if (!listEl) return;
    const positions = new Map<string, DOMRect>();
    listEl.querySelectorAll('button').forEach((button) => {
      const before = oldLayout.get(button.innerText);
      const rect = button.getBoundingClientRect();
      if (before && !reducedMotion()) {
        const dx = before.left - rect.left;
        const dy = before.top - rect.top;
        if (dx || dy) {
          button.animate(
            [{ translate: `${dx}px ${dy}px` }, { translate: '0px 0px' }],
            { duration: 400, easing: 'ease-in-out' },
          );
        }
      }
      positions.set(button.innerText, rect);
    });
    oldLayout = positions;
  });
</script>

<div class="filter-group" role="group" aria-label={label}>
  <span class="filter-title">{label}</span>
  <div bind:this={listEl} class="filter-list flex flex-wrap gap-[5px]">
    {#each options as option, i (option)}
      <button
        type="button"
        class="chip"
        aria-pressed={value === option}
        style:animation-delay={`${Math.floor(i / 5) * 65 + 30}ms`}
        onclick={() => onSelect(value === option ? 'All' : option)}
      >
        {option}
      </button>
    {/each}
  </div>
</div>
