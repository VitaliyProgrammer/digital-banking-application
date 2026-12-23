import { useSyncExternalStore } from 'react';

export const THEMES = ['light', 'dark', 'system'] as const;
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

function systemPrefersDark(): MediaQueryList | undefined {
  return typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-color-scheme: dark)')
    : undefined;
}

/** The palette itself is in tokens.css, under [data-theme='dark']. */
function apply(theme: Theme) {
  const dark = theme === 'dark' || (theme === 'system' && systemPrefersDark()?.matches === true);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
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

/** What the client chose: "system" stays "system", whatever it looks like now. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, () => current);
}

apply(current);
// The computer turns dark in the evening: a bank that follows it does too, without a reload.
systemPrefersDark()?.addEventListener('change', () => apply(current));
