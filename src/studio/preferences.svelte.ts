export interface Preferences {
  theme: 'light' | 'dark';
  fullColor: boolean;
  consoleOpen: boolean;
}

export type Configure = (patch: Partial<Preferences>) => void;

const STORAGE_KEY = 'v1su4:settings';

function daytime(): 'light' | 'dark' {
  const hour = new Date().getHours();
  return hour >= 7 && hour < 19 ? 'light' : 'dark';
}

function initialPreferences(): Preferences {
  const theme = daytime();
  const defaults: Preferences = { theme, fullColor: false, consoleOpen: false };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      ...defaults,
      ...saved.options,
      theme: saved.period === theme && saved.options?.theme ? saved.options.theme : theme,
    };
  } catch {
    return defaults;
  }
}

export function createPreferences() {
  const state = $state<Preferences>(initialPreferences());

  const configure: Configure = (patch) => {
    if (patch.theme !== undefined) state.theme = patch.theme;
    if (patch.fullColor !== undefined) state.fullColor = patch.fullColor;
    if (patch.consoleOpen !== undefined) state.consoleOpen = patch.consoleOpen;
  };

  function persistAndWatch() {
    const period = daytime();
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          period,
          options: {
            theme: state.theme,
            fullColor: state.fullColor,
            consoleOpen: state.consoleOpen,
          },
        }),
      );
    } catch {
      /* Private browsing can disable storage. */
    }
    const timer = window.setInterval(() => {
      if (daytime() !== period) configure({ theme: daytime() });
    }, 60000);
    return () => window.clearInterval(timer);
  }

  return {
    state,
    configure,
    persistAndWatch,
  };
}

export function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
