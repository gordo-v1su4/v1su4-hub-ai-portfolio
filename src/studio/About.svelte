<script lang="ts">
  import { onMount } from 'svelte';
  import Console from './Console.svelte';
  import type { ConsoleState } from './telemetry.svelte';
  import Icon from './Icon.svelte';
  import { bio, focus, socials, tools, type Navigate } from './work';
  import './styles/about.css';

  interface Props {
    terminal: ConsoleState;
    back: () => void;
    navigate: Navigate;
  }

  let { terminal, back, navigate }: Props = $props();

  let expanded = $state(false);
  let now = $state(new Date());

  const formattedTime = $derived(
    now.toLocaleTimeString('en-US', {
      timeZone: 'America/New_York',
      timeZoneName: 'short',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  );

  onMount(() => {
    const clock = window.setInterval(() => {
      now = new Date();
    }, 1000);
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !e.defaultPrevented) back();
    }
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearInterval(clock);
      window.removeEventListener('keydown', onKey);
    };
  });
</script>

<main class="sheet about-page">
  <div class="about-content">
    <section class="profile">
      <img
        alt={bio.shortName}
        class="profile-image slide-in size-24 rounded-full object-cover"
        src="/gordo.png"
      />
      <div class="mt-6 slide-in" style:animation-delay="90ms">
        <h1 class="profile-name">{bio.name}<span class="profile-dot">.</span></h1>
        <p class="profile-role">{bio.role}</p>
        <div class="about-clock flex items-center gap-2.5 mt-3">
          <span class="signal"></span> Miami <Icon name="clock" size={12} />
          <time datetime={now.toISOString()}>{formattedTime}</time>
        </div>
      </div>

      <div class="mt-8 slide-in" style:animation-delay="160ms">
        <div id="profile-text" class="bio-text" class:collapsed={!expanded}>
          {#each bio.about as text, i (i)}
            <p>{text}</p>
          {/each}
        </div>
        {#if expanded}
          <div class="bio-more slide-in">
            <dl>
              <div><dt>Full name</dt><dd>{bio.fullName}</dd></div>
              <div><dt>Based in</dt><dd>{bio.base}</dd></div>
              <div><dt>Focus</dt><dd>{bio.focus}</dd></div>
            </dl>
            <h2>Capabilities</h2>
            {#each focus as item (item.title)}
              <p><strong>{item.title}.</strong> {item.items.join(' ')}</p>
            {/each}
            <h2>Software &amp; tools</h2>
            <dl>
              {#each tools as item (item.title)}
                <div><dt>{item.title}</dt><dd>{item.items.join(', ')}</dd></div>
              {/each}
            </dl>
            <h2>{bio.contactHeading}</h2>
            <p>{bio.contactBody}</p>
            <a class="text-link" href={bio.contactUrl} target="_blank" rel="noopener noreferrer">
              Get in touch
            </a>
          </div>
        {/if}
        <button
          class="text-link mt-2"
          aria-expanded={expanded}
          aria-controls="profile-text"
          onclick={() => (expanded = !expanded)}
        >
          Show {expanded ? 'Less' : 'More'}
        </button>
      </div>

      <div class="archive-links mt-8 slide-in" style:animation-delay="230ms">
        <div class="flex items-center flex-wrap gap-x-4 gap-y-1">
          <span>Archives:</span>
          <button class="underline" onclick={() => navigate('#/archives')}>VFX Reel</button>
          <button class="underline" onclick={() => navigate('#/lab')}>Lab</button>
          <a href={socials.IMDB} target="_blank" rel="noopener noreferrer" class="underline">IMDb</a>
          <a href={socials.MIDJOURNEY} target="_blank" rel="noopener noreferrer" class="underline">Midjourney</a>
        </div>
        <p class="font-mono mt-1">FX at ILM, DNEG, MPC, and The Mill.</p>
      </div>

      <div class="profile-links flex items-center gap-10 mt-8 slide-in" style:animation-delay="300ms">
        <button class="chip" onclick={back}><span></span>Back</button>
        <a href={socials.LINKEDIN} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn profile">
          <Icon name="linkedin" size={21} />
        </a>
        <a href={socials.GITHUB} target="_blank" rel="noopener noreferrer" aria-label="GitHub profile">
          <Icon name="github" size={24} />
        </a>
        <a href={socials.INSTAGRAM} target="_blank" rel="noopener noreferrer" aria-label="Instagram profile">
          <Icon name="instagram" size={22} />
        </a>
      </div>
    </section>

    <Console state={terminal} />
  </div>
</main>
