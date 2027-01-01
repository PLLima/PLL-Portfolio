import { useSyncExternalStore } from 'react';
import { syncFavicon } from '@/utils/favicon';

export type Theme = 'light' | 'dark';

const OVERRIDE_STORAGE_KEY = 'pll-theme-override';
const LEGACY_STORAGE_KEY = 'theme';
const DARK_MEDIA_QUERY = '(prefers-color-scheme: dark)';
const THEME_COLORS: Record<Theme, string> = {
  light: '#fafafa',
  dark: '#101318',
};

type Listener = () => void;

const listeners = new Set<Listener>();
let initialized = false;
let systemTheme: Theme = 'light';
let manualOverride: Theme | null = null;
let currentTheme: Theme = 'light';

function readStoredOverride(): Theme | null {
  try {
    const value = localStorage.getItem(OVERRIDE_STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

function writeStoredOverride(value: Theme | null): void {
  try {
    if (value === null) {
      localStorage.removeItem(OVERRIDE_STORAGE_KEY);
    } else {
      localStorage.setItem(OVERRIDE_STORAGE_KEY, value);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function clearLegacyThemeKey(): void {
  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted environments
  }
}

function applyThemeToDocument(theme: Theme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', theme === 'dark');
  root.style.colorScheme = theme;

  const themeColorMeta = document.querySelector('meta[name="theme-color"]');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', THEME_COLORS[theme]);
  }
}

function emitChange(): void {
  listeners.forEach((listener) => listener());
}

function reconcileTheme(shouldSyncFavicon: boolean): void {
  // Clear redundant overrides so subsequent OS theme changes resume live tracking
  if (manualOverride !== null && manualOverride === systemTheme) {
    manualOverride = null;
    writeStoredOverride(null);
  }

  const nextTheme: Theme = manualOverride ?? systemTheme;
  const changed = nextTheme !== currentTheme;
  currentTheme = nextTheme;

  applyThemeToDocument(currentTheme);

  if (shouldSyncFavicon) {
    void syncFavicon(systemTheme);
  }

  if (changed) {
    emitChange();
  }
}

function readSystemTheme(event?: MediaQueryListEvent): Theme {
  if (event && typeof event.matches === 'boolean') {
    return event.matches ? 'dark' : 'light';
  }
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return 'light';
  }
  return window.matchMedia(DARK_MEDIA_QUERY).matches ? 'dark' : 'light';
}

function handleSystemThemeChange(event?: MediaQueryListEvent): void {
  const nextSystemTheme = readSystemTheme(event);
  if (nextSystemTheme === systemTheme) return;

  systemTheme = nextSystemTheme;
  reconcileTheme(true);
}

function handleVisibilityOrFocus(): void {
  if (document.visibilityState === 'hidden') return;
  handleSystemThemeChange();
}

function handleStorageChange(event: StorageEvent): void {
  if (event.key !== OVERRIDE_STORAGE_KEY && event.key !== null) return;
  manualOverride = readStoredOverride();
  reconcileTheme(false);
}

export function initTheme(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  clearLegacyThemeKey();
  const mediaQuery =
    typeof window.matchMedia === 'function' ? window.matchMedia(DARK_MEDIA_QUERY) : null;
  systemTheme = readSystemTheme();
  manualOverride = readStoredOverride();

  reconcileTheme(true);

  if (mediaQuery) {
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', handleSystemThemeChange);
    } else if (typeof mediaQuery.addListener === 'function') {
      mediaQuery.addListener(handleSystemThemeChange);
    }
  }

  window.addEventListener('storage', handleStorageChange);
  window.addEventListener('focus', handleVisibilityOrFocus);
  document.addEventListener('visibilitychange', handleVisibilityOrFocus);
}

function subscribe(listener: Listener): () => void {
  initTheme();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): Theme {
  initTheme();
  return currentTheme;
}

function getServerSnapshot(): Theme {
  return 'light';
}

const THEME_TRANSITION_CLASS = 'theme-transitioning';
const THEME_TRANSITION_MS = 260;
let themeTransitionTimer: ReturnType<typeof setTimeout> | null = null;

function triggerThemeTransition(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const reducedMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  const root = document.documentElement;
  root.classList.add(THEME_TRANSITION_CLASS);

  if (themeTransitionTimer !== null) {
    clearTimeout(themeTransitionTimer);
  }

  themeTransitionTimer = setTimeout(() => {
    root.classList.remove(THEME_TRANSITION_CLASS);
    themeTransitionTimer = null;
  }, THEME_TRANSITION_MS);
}

export function setTheme(nextTheme: Theme): void {
  initTheme();
  if (nextTheme !== currentTheme) {
    triggerThemeTransition();
  }
  if (nextTheme === systemTheme) {
    manualOverride = null;
    writeStoredOverride(null);
  } else {
    manualOverride = nextTheme;
    writeStoredOverride(nextTheme);
  }
  reconcileTheme(false);
}

export function toggleTheme(): void {
  initTheme();
  setTheme(currentTheme === 'light' ? 'dark' : 'light');
}

export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return { theme, setTheme, toggleTheme };
}
