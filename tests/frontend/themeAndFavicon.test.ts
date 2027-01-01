import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const SAMPLE_FAVICON_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg"><style>.letters path { fill: #000; }</style><g class="letters"><path d="M0 0"/></g></svg>';

interface MockMediaQueryList {
  matches: boolean;
  media: string;
  addEventListener: ReturnType<typeof vi.fn>;
  removeEventListener: ReturnType<typeof vi.fn>;
  dispatchChange: (nextMatches: boolean) => void;
}

function createMatchMediaMock(initialDark: boolean): MockMediaQueryList {
  let matches = initialDark;
  const listeners = new Set<(event: MediaQueryListEvent) => void>();

  const mql: MockMediaQueryList = {
    get matches() {
      return matches;
    },
    media: '(prefers-color-scheme: dark)',
    addEventListener: vi.fn((event: string, listener: (e: MediaQueryListEvent) => void) => {
      if (event === 'change') listeners.add(listener);
    }),
    removeEventListener: vi.fn((event: string, listener: (e: MediaQueryListEvent) => void) => {
      if (event === 'change') listeners.delete(listener);
    }),
    dispatchChange(nextMatches: boolean) {
      matches = nextMatches;
      listeners.forEach((listener) =>
        listener({ matches: nextMatches } as MediaQueryListEvent)
      );
    },
  };

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn(() => mql),
  });

  return mql;
}

describe('syncFavicon', () => {
  beforeEach(() => {
    vi.resetModules();
    document.head.innerHTML = [
      '<link rel="icon" href="/favicon.ico" sizes="32x32" />',
      '<link rel="alternate icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />',
      '<link rel="icon" type="image/svg+xml" sizes="any" href="/favicon.svg" />',
    ].join('');
  });

  it('replaces only the SVG favicon link with explicit themed fills while preserving ICO/PNG fallbacks', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => SAMPLE_FAVICON_SVG,
    } as Response);

    const { syncFavicon } = await import('@/utils/favicon');
    await syncFavicon('dark');

    const svgLinks = document.head.querySelectorAll<HTMLLinkElement>(
      'link[rel="icon"][type="image/svg+xml"]'
    );
    expect(svgLinks).toHaveLength(1);
    expect(svgLinks[0].getAttribute('sizes')).toBe('any');
    expect(decodeURIComponent(svgLinks[0].href)).toContain('fill: #ffffff');

    expect(document.head.querySelector('link[href="/favicon.ico"]')).not.toBeNull();
    expect(document.head.querySelector('link[href="/favicon-48x48.png"]')).not.toBeNull();

    await syncFavicon('light');
    const updatedSvgLink = document.head.querySelector<HTMLLinkElement>(
      'link[rel="icon"][type="image/svg+xml"]'
    );
    expect(decodeURIComponent(updatedSvgLink!.href)).toContain('fill: #000000');
  });

  it('falls back to cache-busted /favicon.svg URL if fetching the SVG fails or returns non-OK', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new Error('offline'));

    const { syncFavicon } = await import('@/utils/favicon');
    await syncFavicon('dark');

    const svgLink = document.head.querySelector<HTMLLinkElement>(
      'link[rel="icon"][type="image/svg+xml"]'
    );
    expect(svgLink?.getAttribute('href')).toMatch(/^\/favicon\.svg\?theme=dark&v=\d+$/);

    vi.resetModules();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: false,
      status: 500,
      text: async () => '',
    } as Response);
    const { syncFavicon: syncAgain } = await import('@/utils/favicon');
    await syncAgain('light');
    const secondLink = document.head.querySelector<HTMLLinkElement>(
      'link[rel="icon"][type="image/svg+xml"]'
    );
    expect(secondLink?.getAttribute('href')).toMatch(/^\/favicon\.svg\?theme=light&v=\d+$/);
  });
});

describe('useTheme store', () => {
  beforeEach(() => {
    vi.resetModules();
    localStorage.clear();
    document.documentElement.className = '';
    document.documentElement.style.colorScheme = '';
    document.head.innerHTML = '<meta name="theme-color" content="#fafafa" />';
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      text: async () => SAMPLE_FAVICON_SVG,
    } as Response);
  });

  it('tracks OS color scheme, clears legacy theme key, and updates document & meta theme-color', async () => {
    localStorage.setItem('theme', 'dark');
    const mql = createMatchMediaMock(true);

    const { useTheme } = await import('@/hooks/useTheme');
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('dark');
    expect(localStorage.getItem('theme')).toBeNull();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(document.documentElement.style.colorScheme).toBe('dark');
    expect(
      document.querySelector('meta[name="theme-color"]')?.getAttribute('content')
    ).toBe('#101318');

    act(() => {
      mql.dispatchChange(false);
    });

    expect(result.current.theme).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(
      document.querySelector('meta[name="theme-color"]')?.getAttribute('content')
    ).toBe('#fafafa');
  });

  it('persists manual overrides in pll-theme-override and clears them when returning to OS theme', async () => {
    const mql = createMatchMediaMock(false);
    const { useTheme } = await import('@/hooks/useTheme');
    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('light');

    act(() => {
      result.current.toggleTheme();
    });
    expect(result.current.theme).toBe('dark');
    expect(localStorage.getItem('pll-theme-override')).toBe('dark');

    // When OS switches to dark, the now-redundant dark override is cleared
    act(() => {
      mql.dispatchChange(true);
    });
    expect(localStorage.getItem('pll-theme-override')).toBeNull();

    // Subsequent OS switch back to light tracks live again
    act(() => {
      mql.dispatchChange(false);
    });
    expect(result.current.theme).toBe('light');
  });

  it('syncs overrides across tabs via storage events and handles missing matchMedia safely', async () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: undefined,
    });

    const { useTheme } = await import('@/hooks/useTheme');
    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('light');

    localStorage.setItem('pll-theme-override', 'dark');
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'unrelated-key', newValue: 'x' })
      );
      window.dispatchEvent(
        new StorageEvent('storage', { key: 'pll-theme-override', newValue: 'dark' })
      );
    });

    expect(result.current.theme).toBe('dark');
  });
});
