import type { Theme } from '@/hooks/useTheme';

const FAVICON_PATH = '/favicon.svg';
const LETTER_FILL: Record<Theme, string> = {
  light: '#000000',
  dark: '#ffffff',
};

let rawSvgPromise: Promise<string | null> | null = null;
let latestRequestId = 0;

async function loadRawFaviconSvg(): Promise<string | null> {
  if (!rawSvgPromise) {
    rawSvgPromise = fetch(FAVICON_PATH)
      .then((response) => (response.ok ? response.text() : null))
      .catch(() => null);
  }

  const svg = await rawSvgPromise;
  if (!svg) {
    rawSvgPromise = null;
  }
  return svg;
}

function buildThemedSvgDataUrl(rawSvg: string, theme: Theme): string {
  const themedSvg = rawSvg.replace(
    /<style>[\s\S]*?<\/style>/i,
    `<style>.letters path { fill: ${LETTER_FILL[theme]}; }</style>`
  );
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(themedSvg)}`;
}

function replaceFaviconLink(href: string): void {
  const existingSvgLinks = document.head.querySelectorAll<HTMLLinkElement>(
    'link[rel="icon"][type="image/svg+xml"]'
  );
  existingSvgLinks.forEach((link) => link.remove());

  const nextLink = document.createElement('link');
  nextLink.rel = 'icon';
  nextLink.type = 'image/svg+xml';
  nextLink.setAttribute('sizes', 'any');
  nextLink.href = href;
  document.head.appendChild(nextLink);
}

/**
 * Forces browsers (notably Chromium and Firefox on Linux) to repaint the tab
 * favicon immediately on OS color-scheme changes without reloading the page.
 */
export async function syncFavicon(theme: Theme): Promise<void> {
  if (typeof document === 'undefined') return;

  const requestId = ++latestRequestId;
  const rawSvg = await loadRawFaviconSvg();

  if (requestId !== latestRequestId) return;

  if (rawSvg) {
    replaceFaviconLink(buildThemedSvgDataUrl(rawSvg, theme));
  } else {
    replaceFaviconLink(`${FAVICON_PATH}?theme=${theme}&v=${requestId}`);
  }
}
