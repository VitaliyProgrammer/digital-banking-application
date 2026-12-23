import { useSyncExternalStore } from 'react';

export const THEMES = [
  'light',
  'dark',
  'sunrise',
  'lavender',
  'sunflower',
  'sakura',
  'matcha',
  'reef',
] as const;
export type Theme = (typeof THEMES)[number];

/** Also read by public/theme.js, before the first paint. */
const STORAGE_KEY = 'taborovets.theme';
const DEFAULT_THEME: Theme = 'light';

const listeners = new Set<() => void>();
let current: Theme = savedTheme();

function savedTheme(): Theme {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return THEMES.find((theme) => theme === saved) ?? DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

/** The palettes themselves are in tokens.css, under [data-theme='…']. */
function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

export function setTheme(theme: Theme) {
  current = theme;
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Private mode or blocked storage: the theme still works until the tab is closed.
  }
  apply(theme);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, () => current);
}

apply(current);
