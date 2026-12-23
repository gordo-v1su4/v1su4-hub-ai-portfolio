<script lang="ts">
  import Letters from './Letters.svelte';
  import type { Configure, Preferences } from './preferences.svelte';
  import { bio, socials, type Mode, type Navigate } from './work';

  interface Props {
    home: boolean;
    about: boolean;
    mode: Mode;
    prefs: Preferences;
    configure: Configure;
    navigate: Navigate;
    reset: () => void;
  }

  let { home, about, mode, prefs, configure, navigate, reset }: Props = $props();

  let themeLocked = $state(false);
  let modeLocked = $state(false);

  const nextMode = $derived<Mode>(mode === 'gallery' ? 'portfolio' : 'gallery');
  const nextTheme = $derived<'light' | 'dark'>(prefs.theme === 'light' ? 'dark' : 'light');
  const wordmarkKey = $derived(home ? 'home' : about ? 'about' : 'post');
</script>

<nav class="corner-nav pointer-events-none fixed inset-0 z-40 select-none" aria-label="Main">
  <div class="edge nav-top flex items-center justify-between">
    {#key wordmarkKey}
      <a
        class="wordmark"
        aria-label="V1SU4 home"
        href="#gallery"
        onclick={(e) => {
          e.preventDefault();
          reset();
        }}
      >
        <Letters text="V1SU4." />
      </a>
    {/key}
    <div class="nav-stack text-right">
      <button class="nav-item" onclick={() => navigate(about ? '#gallery' : '#/about')}>
        {about ? 'Portico' : 'Terminal'}
      </button>
      <button
        class="nav-item roll"
        class:locked={themeLocked}
        aria-label={`Switch to ${nextTheme} mode`}
        onclick={() => {
          themeLocked = true;
          configure({ theme: nextTheme });
        }}
        onblur={() => (themeLocked = false)}
        onpointerleave={() => (themeLocked = false)}
      >
        <span class="roll-text"><span>{prefs.theme}</span><span>{nextTheme}</span></span>
      </button>
    </div>
  </div>
  <div class="edge nav-bottom flex items-end justify-between">
    {#if home}
      <button
        class="nav-item roll"
        class:locked={modeLocked}
        aria-label={`Switch to ${nextMode}`}
        onclick={() => {
          modeLocked = true;
          navigate(`#${nextMode}`, true);
        }}
        onblur={() => (modeLocked = false)}
        onpointerleave={() => (modeLocked = false)}
      >
        <span class="roll-text"><span>{mode}</span><span>{nextMode}</span></span>
      </button>
    {:else}
      <div class="nav-stack">
        <button class="nav-item" onclick={() => navigate('#portfolio')}>Portfolio</button>
        <button class="nav-item" onclick={() => navigate('#gallery')}>Gallery</button>
      </div>
    {/if}
    <div class="nav-stack text-right">
      <a
        href={bio.contactUrl}
        target="_blank"
        rel="noopener noreferrer"
        class="nav-item roll"
        aria-label="Contact Gordo Spaniolo"
      >
        <span class="roll-text"><span>Contact</span><span>{bio.shortName}</span></span>
      </a>
      <a class="nav-item" href={socials.LINKEDIN} target="_blank" rel="noopener noreferrer">LinkedIn</a>
    </div>
  </div>
</nav>
