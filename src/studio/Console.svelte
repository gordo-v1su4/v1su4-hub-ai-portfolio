<script lang="ts">
  import { CONSOLE_COMMANDS, type ConsoleState } from './telemetry.svelte';
  import Icon from './Icon.svelte';
  import './styles/about.css';

  interface Props {
    state: ConsoleState;
    floating?: boolean;
  }

  let { state: consoleState, floating = false }: Props = $props();

  let query = $state('');
  let highlight = $state(0);
  let focused = $state(false);
  let history = $state<string[]>([]);
  let position = $state(0);

  let outputEl: HTMLDivElement;
  let menuEl: HTMLDivElement | undefined = $state(undefined);
  let containerEl: HTMLDivElement;
  let inputEl: HTMLInputElement;
  let drag: { x: number; y: number } | null = null;

  const suggestions = $derived(
    focused && query.startsWith('/')
      ? CONSOLE_COMMANDS.filter(([name]) => name.startsWith(query.toLowerCase()))
      : [],
  );

  $effect(() => {
    // Scroll console log to bottom whenever new messages arrive.
    consoleState.messages;
    if (outputEl) outputEl.scrollTop = outputEl.scrollHeight;
  });

  $effect(() => {
    const idx = highlight;
    if (menuEl) {
      if (!idx) menuEl.scrollTop = 0;
      else menuEl.children[idx]?.scrollIntoView({ block: 'nearest' });
    }
  });

  function submit(value: string) {
    const command = value.trim().toLowerCase();
    consoleState.execute(command);
    if (command) {
      history = [command, ...history].slice(0, 20);
    }
    query = '';
    position = 0;
    highlight = 0;
    inputEl?.focus({ preventScroll: true });
  }
</script>

<div bind:this={containerEl} class="telemetry" class:floating>
  {#if !floating}
    <h2 class="terminal-path">/sys/telemetry/console</h2>
  {/if}
  <div class="console-panel">
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="console-heading"
      onpointerdown={(e) => {
        if (!floating || !containerEl || e.target !== e.currentTarget) return;
        const rect = containerEl.getBoundingClientRect();
        drag = { x: e.clientX - rect.left, y: e.clientY - rect.top };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onpointermove={(e) => {
        if (!drag || !containerEl) return;
        containerEl.style.left = `${Math.max(0, Math.min(window.innerWidth - containerEl.offsetWidth, e.clientX - drag.x))}px`;
        containerEl.style.top = `${Math.max(0, Math.min(window.innerHeight - containerEl.offsetHeight, e.clientY - drag.y))}px`;
      }}
      onlostpointercapture={() => {
        drag = null;
      }}
    >
      Console
      {#if floating}
        <button aria-label="Close console" onclick={() => consoleState.execute('/console-off')}>
          <Icon name="x" size={16} />
        </button>
      {/if}
    </div>

    <div role="log" class="console-output" bind:this={outputEl}>
      {#each consoleState.messages as message, i (i)}
        <p data-event={message.text.startsWith('Event:')}>[{message.time}] {message.text}</p>
      {/each}
    </div>

    <form
      onsubmit={(e) => {
        e.preventDefault();
        submit(suggestions[highlight]?.[0] ?? query);
      }}
    >
      {#if suggestions.length > 0}
        <div class="command-list" bind:this={menuEl}>
          {#each suggestions as [command, hint], i (command)}
            <button
              type="button"
              tabindex={-1}
              data-current={highlight === i}
              onpointerdown={(e) => e.preventDefault()}
              onclick={() => submit(command)}
            >
              <b>{command}</b>
              <span>{hint}</span>
            </button>
          {/each}
        </div>
      {/if}
      <label>
        <b aria-hidden="true">&gt;</b>
        <input
          bind:this={inputEl}
          spellcheck="false"
          autocapitalize="off"
          autocomplete="off"
          aria-label="Console command"
          placeholder="Type / for commands..."
          value={query}
          oninput={(e) => {
            query = e.currentTarget.value;
            highlight = 0;
            position = 0;
          }}
          onfocus={() => (focused = true)}
          onblur={() => (focused = false)}
          onkeydown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation();
              query = '';
              highlight = 0;
              inputEl?.blur();
            } else if (e.key === 'Tab' && suggestions.length && suggestions[highlight][0] !== query) {
              e.preventDefault();
              query = suggestions[highlight][0];
              highlight = 0;
            } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              const direction = e.key === 'ArrowDown' ? 1 : -1;
              if (suggestions.length && !position) {
                highlight = (highlight + direction + suggestions.length) % suggestions.length;
              } else {
                const next = Math.max(0, Math.min(history.length, position - direction));
                position = next;
                query = history[next - 1] ?? '';
              }
            }
          }}
        />
      </label>
    </form>
  </div>
</div>
