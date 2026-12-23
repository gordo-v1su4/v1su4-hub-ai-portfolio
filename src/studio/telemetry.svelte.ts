import type { Configure } from './preferences.svelte';

export interface ConsoleEntry {
  time: string;
  text: string;
}

export const CONSOLE_COMMANDS: ReadonlyArray<readonly [string, string]> = [
  ['/light-mode', 'Switch to light mode'],
  ['/dark-mode', 'Switch to dark mode'],
  ['/full-color-on', 'Keep gallery frames in full color'],
  ['/full-color-off', 'Restore the gallery color effects'],
  ['/clear', 'Clear console logs'],
  ['/console-on', 'Open floating console'],
  ['/console-off', 'Close floating console'],
];

function entry(text: string): ConsoleEntry {
  const time = new Date().toLocaleTimeString('en-GB', { hour12: false });
  return { time, text };
}

export function createConsole(configure: Configure) {
  let messages = $state<ConsoleEntry[]>([
    entry(`Page Load: ${location.pathname}${location.hash}`),
    entry('Event: grid:ready'),
  ]);
  let previousScene = '';

  function report(text: string) {
    messages = [...messages.slice(-99), entry(text)];
  }

  function trackScene(scene: string) {
    if (previousScene !== scene) {
      previousScene = scene;
      report(`Event: grid:mode {"mode":"${scene}"}`);
    }
  }

  function execute(command: string) {
    if (!command) return;
    if (command === '/clear') {
      messages = [];
      return;
    }
    const match = CONSOLE_COMMANDS.find(([name]) => name === command);
    if (!match) {
      const names = CONSOLE_COMMANDS.map(([name]) => name).join(', ');
      report(command === '/help' ? names : `Unknown command: ${command}. Try ${names}`);
      return;
    }
    switch (command) {
      case '/light-mode':
        configure({ theme: 'light' });
        break;
      case '/dark-mode':
        configure({ theme: 'dark' });
        break;
      case '/full-color-on':
      case '/full-color-off':
        configure({ fullColor: command.endsWith('-on') });
        break;
      case '/console-on':
      case '/console-off':
        configure({ consoleOpen: command.endsWith('-on') });
        break;
    }
    report(`Command: ${match[1]}`);
  }

  return {
    get messages() {
      return messages;
    },
    report,
    trackScene,
    execute,
  };
}

export type ConsoleState = ReturnType<typeof createConsole>;
