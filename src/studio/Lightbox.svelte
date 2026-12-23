<script lang="ts">
  import { onMount } from 'svelte';
  import Icon from './Icon.svelte';

  interface Props {
    images: string[];
    title: string;
    initial: number;
    close: () => void;
  }

  let { images, title, initial, close }: Props = $props();
  let dialog: HTMLDialogElement;
  let touchX = 0;
  let index = $state(0);
  let zoom = $state(false);

  $effect.pre(() => {
    index = initial;
    zoom = false;
  });

  onMount(() => {
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  });

  function step(n: number) {
    zoom = false;
    index = (index + n + images.length) % images.length;
  }
</script>

<dialog
  class="lightbox"
  bind:this={dialog}
  aria-label={title}
  oncancel={(e) => {
    e.preventDefault();
    close();
  }}
  onkeydown={(e) => {
    e.stopPropagation();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  }}
>
  <div class="lightbox-tools">
    <span>{index + 1} / {images.length}</span>
    <button onclick={() => (zoom = !zoom)} aria-label={zoom ? 'Zoom out' : 'Zoom in'}>
      <Icon name={zoom ? 'zoom-out' : 'zoom-in'} />
    </button>
    <button onclick={close} aria-label="Close image">
      <Icon name="x" />
    </button>
  </div>

  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div
    class="lightbox-viewport"
    class:zoom
    onclick={(e) => {
      if (e.target === e.currentTarget) close();
    }}
    ontouchstart={(e) => {
      touchX = e.touches[0].clientX;
    }}
    ontouchend={(e) => {
      const delta = touchX - e.changedTouches[0].clientX;
      if (Math.abs(delta) > 50 && !zoom) step(Math.sign(delta));
    }}
  >
    {#key index}
      <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
      <img src={images[index]} alt={`${title}, image ${index + 1}`} onclick={() => (zoom = !zoom)} />
    {/key}
  </div>

  {#if images.length > 1}
    <button class="lightbox-prev" aria-label="Previous image" onclick={() => step(-1)}>
      <Icon name="chevron-left" />
    </button>
    <button class="lightbox-next" aria-label="Next image" onclick={() => step(1)}>
      <Icon name="chevron-right" />
    </button>
  {/if}
</dialog>
