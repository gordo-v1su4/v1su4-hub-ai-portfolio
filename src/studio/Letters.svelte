<script lang="ts">
  interface Props {
    text: string;
  }

  let { text }: Props = $props();
  const letters = $derived(Array.from(text));
</script>

{#each letters as letter, index (index)}
  <span class="letter-clip" aria-hidden="true">
    <span class="letter" style:animation-delay={`calc(var(--reveal, 0ms) + ${(index * 167 + 31) % 301}ms)`}>
      {letter}
    </span>
  </span>
{/each}
