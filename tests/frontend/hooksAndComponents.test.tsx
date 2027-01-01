import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CountryFlag, getCountryFlagCode } from '@/components/CountryFlag';
import { HeroSection } from '@/components/HeroSection';
import { ResumeDownloadAlert } from '@/components/ResumeDownloadAlert';
import { clearResumeError, showResumeError } from '@/config/assets';
import { useColumns } from '@/hooks/useColumns';
import { useDocumentLang } from '@/hooks/useDocumentLang';
import { useKeyboardNavigation } from '@/hooks/useKeyboardNavigation';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { cn } from '@/lib/utils';

const mockLanguage = { current: 'en' };

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: {
      get language() {
        return mockLanguage.current;
      },
    },
  }),
}));

function createQueryWrapper(options?: {
  withAlert?: boolean;
  initialPortfolioData?: unknown;
}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  if (options?.initialPortfolioData !== undefined) {
    queryClient.setQueryData(['portfolioData'], options.initialPortfolioData);
  }

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {options?.withAlert && <ResumeDownloadAlert />}
        {children}
      </QueryClientProvider>
    );
  };
}

describe('cn utility', () => {
  it('merges conditional classes and resolves conflicting Tailwind utilities', () => {
    const isHidden = false;
    expect(cn('px-2 py-1', isHidden && 'hidden', 'px-4')).toBe('py-1 px-4');
  });
});

describe('CountryFlag & getCountryFlagCode', () => {
  it('maps English, Portuguese, and French country names to ISO flag codes', () => {
    expect(getCountryFlagCode('France')).toBe('fr');
    expect(getCountryFlagCode('França')).toBe('fr');
    expect(getCountryFlagCode('Brazil')).toBe('br');
    expect(getCountryFlagCode('Brasil')).toBe('br');
    expect(getCountryFlagCode('Brésil')).toBe('br');
    expect(getCountryFlagCode('United States')).toBe('us');
    expect(getCountryFlagCode('Estados Unidos')).toBe('us');
    expect(getCountryFlagCode('États-Unis')).toBe('us');
    expect(getCountryFlagCode('USA')).toBe('us');
    expect(getCountryFlagCode('Germany')).toBeNull();
    expect(getCountryFlagCode(undefined)).toBeNull();
  });

  it('renders inline SVG flags with accessible labels and a Globe fallback when code is null', () => {
    const { container: frContainer } = render(
      <CountryFlag code="fr" label="France" />
    );
    const frSvg = frContainer.querySelector('svg');
    expect(frSvg).toHaveAttribute('role', 'img');
    expect(frSvg).toHaveAttribute('aria-label', 'France');
    expect(frSvg?.querySelector('title')?.textContent).toBe('France');

    const { container: brContainer } = render(<CountryFlag code="br" />);
    expect(brContainer.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(brContainer.querySelector('clipPath')).not.toBeNull();

    const { container: usContainer } = render(<CountryFlag code="us" />);
    expect(usContainer.querySelectorAll('circle').length).toBe(14);

    const { container: fallbackContainer } = render(
      <CountryFlag code={null} label="International" />
    );
    expect(fallbackContainer.querySelector('svg')).toHaveAttribute(
      'aria-label',
      'International'
    );
  });
});

describe('useColumns', () => {
  it('computes 1, 2, or 3 columns based on viewport width and reacts to resize events', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, value: 1280 });
    const { result } = renderHook(() => useColumns());
    expect(result.current).toBe(3);

    act(() => {
      window.innerWidth = 800;
      window.dispatchEvent(new Event('resize'));
    });
    expect(result.current).toBe(2);

    act(() => {
      window.innerWidth = 480;
      window.dispatchEvent(new Event('resize'));
    });
    expect(result.current).toBe(1);
  });
});

describe('useDocumentLang', () => {
  it('syncs document.documentElement.lang with active i18n language', () => {
    mockLanguage.current = 'pt';
    const { rerender } = renderHook(() => useDocumentLang());
    expect(document.documentElement.lang).toBe('pt-BR');

    mockLanguage.current = 'fr';
    rerender();
    expect(document.documentElement.lang).toBe('fr');

    mockLanguage.current = 'unknown';
    rerender();
    expect(document.documentElement.lang).toBe('en');
  });
});

describe('usePortfolioData', () => {
  it('fetches portfolio JSON and recursively maps pt-br keys onto pt, pt-BR, and pt-br', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        name: 'Pedro Lubaszewski Lima',
        location: { en: 'Paris', 'pt-br': 'Paris (BR)' },
        projects: [{ name: { en: 'Demo', 'pt-BR': 'Demo BR' } }],
        publicResumes: {
          en: 'https://cdn.example.com/en.pdf',
          'pt-br': 'https://cdn.example.com/pt.pdf',
        },
      }),
    } as Response);

    const { result } = renderHook(() => usePortfolioData(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.location['pt']).toBe('Paris (BR)');
    expect(result.current.data?.location['pt-br']).toBe('Paris (BR)');
    expect(result.current.data?.location['pt-BR']).toBe('Paris (BR)');
    expect(result.current.data?.projects[0].name['pt']).toBe('Demo BR');
    expect(result.current.data?.publicResumes?.['pt']).toBe(
      'https://cdn.example.com/pt.pdf'
    );
  });

  it('surfaces an error when the portfolio endpoint responds with a non-OK status', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
    } as Response);

    const { result } = renderHook(() => usePortfolioData(), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('Network response was not ok');
  });
});

describe('useKeyboardNavigation', () => {
  beforeEach(() => {
    clearResumeError();
    mockLanguage.current = 'fr';
    document.body.innerHTML = `
      <section id="about" tabindex="-1"></section>
      <section id="contact" tabindex="-1"></section>
      <input id="text-input" />
    `;
    document.title = 'Original Title';
  });

  afterEach(() => {
    clearResumeError();
  });

  it('handles Alt+1, Home, End, ignores input targets, and swaps title on native print events', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        name: 'Pedro',
        publicResumes: { fr: 'https://cdn.example.com/cv-fr.pdf' },
      }),
    } as Response);

    const aboutEl = document.getElementById('about')!;
    const contactEl = document.getElementById('contact')!;
    aboutEl.scrollIntoView = vi.fn();
    aboutEl.focus = vi.fn();
    contactEl.scrollIntoView = vi.fn();
    contactEl.focus = vi.fn();
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    renderHook(() => useKeyboardNavigation(), {
      wrapper: createQueryWrapper(),
    });

    // Alt+1 jumps to #about
    window.dispatchEvent(new KeyboardEvent('keydown', { key: '1', altKey: true }));
    expect(aboutEl.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });
    expect(aboutEl.focus).toHaveBeenCalledWith({ preventScroll: true });

    // Home scrolls to top
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });

    // End jumps to #contact
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    expect(contactEl.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth' });

    // Keydowns inside form inputs are ignored
    const input = document.getElementById('text-input')!;
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Home', bubbles: true })
    );
    expect(scrollToSpy).toHaveBeenCalledTimes(1);

    // Native print events swap and restore document.title
    window.dispatchEvent(new Event('beforeprint'));
    expect(document.title).toBe('CV_FR');
    window.dispatchEvent(new Event('afterprint'));
    expect(document.title).toBe('Original Title');
  });

  it('intercepts Ctrl+P to fetch the localized PDF and mount a hidden print iframe', async () => {
    const pdfBytes = new TextEncoder().encode('%PDF-1.7\ncontent').buffer;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/portfolio') || url.includes('/data/portfolio.json')) {
        return {
          ok: true,
          json: async () => ({
            name: 'Pedro',
            publicResumes: { fr: 'https://cdn.example.com/cv-fr.pdf' },
          }),
        } as Response;
      }
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () => pdfBytes,
      } as Response;
    });

    const createObjectUrlSpy = vi.fn(() => 'blob:mock-pdf');
    const revokeObjectUrlSpy = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      writable: true,
      value: createObjectUrlSpy,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      writable: true,
      value: revokeObjectUrlSpy,
    });

    renderHook(() => useKeyboardNavigation(), {
      wrapper: createQueryWrapper(),
    });

    const event = new KeyboardEvent('keydown', {
      key: 'p',
      ctrlKey: true,
      cancelable: true,
    });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);

    await waitFor(() => {
      const iframe = document.querySelector('iframe[aria-hidden="true"]');
      expect(iframe).not.toBeNull();
      expect(iframe?.getAttribute('src')).toBe('blob:mock-pdf');
    });
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);

    // Verify iframe.onload prints, restores title, and cleans up the iframe & blob URL
    vi.useFakeTimers();
    const iframe = document.querySelector<HTMLIFrameElement>('iframe[aria-hidden="true"]')!;
    const focusMock = vi.fn();
    const printMock = vi.fn();
    Object.defineProperty(iframe, 'contentWindow', {
      configurable: true,
      value: { focus: focusMock, print: printMock },
    });

    iframe.onload?.(new Event('load'));
    vi.advanceTimersByTime(500);
    expect(document.title).toBe('CV_FR');
    expect(focusMock).toHaveBeenCalledTimes(1);
    expect(printMock).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(2000);
    expect(document.title).toBe('Original Title');

    vi.advanceTimersByTime(60000);
    expect(document.querySelector('iframe[aria-hidden="true"]')).toBeNull();
    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:mock-pdf');
    vi.useRealTimers();
  });

  it('refreshes /data/portfolio.json on Ctrl+P when the initial resume link fails and prints the fresh PDF', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const staleUrl = 'https://res.cloudinary.com/demo/raw/upload/v1/stale-fr.pdf';
    const freshUrl =
      'https://res.cloudinary.com/demo/raw/upload/v2/portfolio/resumes/fr/generalist-online-resume_fr_resume.pdf';
    const pdfBytes = new TextEncoder().encode('%PDF-1.7\nfresh fr').buffer;

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/api/portfolio')) {
        return {
          ok: true,
          json: async () => ({
            name: 'Pedro',
            publicResumes: { fr: staleUrl },
          }),
        } as Response;
      }
      if (url === '/data/portfolio.json' && init?.cache === 'no-store') {
        return {
          ok: true,
          json: async () => ({
            name: 'Pedro',
            publicResumes: { fr: freshUrl },
          }),
        } as Response;
      }
      if (url === freshUrl) {
        return {
          ok: true,
          status: 200,
          arrayBuffer: async () => pdfBytes,
        } as Response;
      }
      return {
        ok: false,
        status: 404,
        arrayBuffer: async () => new TextEncoder().encode('Not Found').buffer,
      } as Response;
    });

    Object.defineProperty(URL, 'createObjectURL', {
      writable: true,
      value: vi.fn(() => 'blob:fresh-fr'),
    });

    renderHook(() => useKeyboardNavigation(), {
      wrapper: createQueryWrapper({ withAlert: true }),
    });

    await waitFor(() => expect(fetchSpy).toHaveBeenCalledWith('/api/portfolio'));

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, cancelable: true })
    );

    await waitFor(() => {
      const iframe = document.querySelector('iframe[aria-hidden="true"]');
      expect(iframe?.getAttribute('src')).toBe('blob:fresh-fr');
    });

    expect(fetchSpy).toHaveBeenCalledWith('/data/portfolio.json', { cache: 'no-store' });
    expect(openSpy).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(warnSpy).toHaveBeenCalled();
  });

  it('shows an accessible role="alert" message and never opens a tab when Ctrl+P fails across all fallbacks', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const staleUrl = 'https://res.cloudinary.com/demo/raw/upload/v1/broken-fr.pdf';

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/portfolio')) {
        return {
          ok: true,
          json: async () => ({
            name: 'Pedro',
            publicResumes: { fr: staleUrl },
          }),
        } as Response;
      }
      if (url === '/data/portfolio.json') {
        return {
          ok: true,
          json: async () => ({
            name: 'Pedro',
            publicResumes: { fr: staleUrl },
          }),
        } as Response;
      }
      return {
        ok: false,
        status: 404,
        arrayBuffer: async () => new TextEncoder().encode('Not Found').buffer,
      } as Response;
    });

    renderHook(() => useKeyboardNavigation(), {
      wrapper: createQueryWrapper({ withAlert: true }),
    });

    await waitFor(() => expect(fetchSpy).toHaveBeenCalledWith('/api/portfolio'));

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'p', ctrlKey: true, cancelable: true })
    );

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('resume.downloadError');
    expect(openSpy).not.toHaveBeenCalled();
    expect(document.querySelector('iframe[aria-hidden="true"]')).toBeNull();
    expect(warnSpy).toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalled();
  });
});

describe('ResumeDownloadAlert & HeroSection resume download', () => {
  const mockProfile = {
    name: 'Pedro Lubaszewski Lima',
    location: { en: 'Paris, France', fr: 'Paris, France', pt: 'Paris, França' },
    contact: {
      email: 'contact@pllima.com',
      linkedin: 'linkedin.com/in/pedro-lubaszewski',
      github: 'github.com/PLLima',
    },
    i18n_strings: {
      tagline: { en: 'Software & ML Engineer', fr: 'Ingénieur', pt: 'Engenheiro' },
    },
    publicResumes: {
      en: 'https://res.cloudinary.com/demo/raw/upload/v100/portfolio/resumes/en/generalist-online-resume_en_resume.pdf',
    },
  };

  beforeEach(() => {
    clearResumeError();
    mockLanguage.current = 'en';
  });

  afterEach(() => {
    clearResumeError();
  });

  it('renders ResumeDownloadAlert with role="alert" and supports close button and Escape key dismissal', () => {
    render(<ResumeDownloadAlert />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    act(() => {
      showResumeError('Download failed message');
    });

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Download failed message');

    fireEvent.click(screen.getByRole('button', { name: 'keyboard.close' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    act(() => {
      showResumeError('Dismiss via Escape');
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Dismiss via Escape');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('downloads the resume directly when the first link works in HeroSection', async () => {
    const pdfBytes = new TextEncoder().encode('%PDF-1.7\nhero ok').buffer;
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const createObjectUrlSpy = vi.fn(() => 'blob:hero-en');
    const revokeObjectUrlSpy = vi.fn();

    Object.defineProperty(URL, 'createObjectURL', {
      writable: true,
      value: createObjectUrlSpy,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      writable: true,
      value: revokeObjectUrlSpy,
    });

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/portfolio')) {
        return { ok: true, json: async () => mockProfile } as Response;
      }
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () => pdfBytes,
      } as Response;
    });

    render(<HeroSection />, {
      wrapper: createQueryWrapper({
        withAlert: true,
        initialPortfolioData: mockProfile,
      }),
    });

    const downloadLink = await screen.findByRole('link', {
      name: 'accessibility.downloadResume',
    });
    fireEvent.click(downloadLink);

    await waitFor(() => expect(createObjectUrlSpy).toHaveBeenCalledTimes(1));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).not.toHaveBeenCalledWith('/data/portfolio.json', { cache: 'no-store' });
    expect(openSpy).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('retries with fresh /data/portfolio.json when the first link fails in HeroSection', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const createObjectUrlSpy = vi.fn(() => 'blob:hero-fresh-en');
    const freshUrl =
      'https://res.cloudinary.com/demo/raw/upload/v200/portfolio/resumes/en/generalist-online-resume_en_resume.pdf';
    const pdfBytes = new TextEncoder().encode('%PDF-1.7\nfresh hero').buffer;

    Object.defineProperty(URL, 'createObjectURL', {
      writable: true,
      value: createObjectUrlSpy,
    });

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = String(input);
      if (url.includes('/api/portfolio')) {
        return { ok: true, json: async () => mockProfile } as Response;
      }
      if (url === '/data/portfolio.json' && init?.cache === 'no-store') {
        return {
          ok: true,
          json: async () => ({ ...mockProfile, publicResumes: { en: freshUrl } }),
        } as Response;
      }
      if (url === freshUrl) {
        return {
          ok: true,
          status: 200,
          arrayBuffer: async () => pdfBytes,
        } as Response;
      }
      return {
        ok: false,
        status: 404,
        arrayBuffer: async () => new TextEncoder().encode('Not Found').buffer,
      } as Response;
    });

    render(<HeroSection />, {
      wrapper: createQueryWrapper({
        withAlert: true,
        initialPortfolioData: mockProfile,
      }),
    });

    const downloadLink = await screen.findByRole('link', {
      name: 'accessibility.downloadResume',
    });
    fireEvent.click(downloadLink);

    await waitFor(() => expect(createObjectUrlSpy).toHaveBeenCalledTimes(1));
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith('/data/portfolio.json', { cache: 'no-store' });
    expect(fetchSpy).toHaveBeenCalledWith(freshUrl);
    expect(openSpy).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(warnSpy).toHaveBeenCalled();
  });

  it('displays role="alert" and never opens a new tab when all resume links fail in HeroSection', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);

    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('/api/portfolio') || url === '/data/portfolio.json') {
        return { ok: true, json: async () => mockProfile } as Response;
      }
      return {
        ok: false,
        status: 404,
        arrayBuffer: async () => new TextEncoder().encode('Not Found').buffer,
      } as Response;
    });

    render(<HeroSection />, {
      wrapper: createQueryWrapper({
        withAlert: true,
        initialPortfolioData: mockProfile,
      }),
    });

    const downloadLink = await screen.findByRole('link', {
      name: 'accessibility.downloadResume',
    });
    fireEvent.click(downloadLink);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('resume.downloadError');
    expect(openSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalled();
  });

  it('hides optional LinkedIn/GitHub buttons cleanly for minimal email-only profiles and omits social group when contact is empty', () => {
    const emailOnlyProfile = {
      ...mockProfile,
      name: 'Ada',
      contact: { email: 'ada@example.com' },
    };

    const { unmount } = render(<HeroSection />, {
      wrapper: createQueryWrapper({ initialPortfolioData: emailOnlyProfile }),
    });

    expect(screen.queryByRole('link', { name: /LinkedIn/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /GitHub/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'contact.email' })).toHaveAttribute(
      'href',
      'mailto:ada@example.com'
    );
    unmount();

    render(<HeroSection />, {
      wrapper: createQueryWrapper({
        initialPortfolioData: {
          ...mockProfile,
          contact: { email: '   ', linkedin: null, github: '' },
        },
      }),
    });
    expect(screen.queryByRole('group', { name: 'accessibility.socialLinks' })).not.toBeInTheDocument();
  });
});
