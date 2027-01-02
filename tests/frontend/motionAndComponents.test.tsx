import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MotionConfig } from 'framer-motion';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '@/i18n';
import {
  DURATION_DRAW,
  DURATION_FAST,
  DURATION_REVEAL,
  DURATION_UI,
  EASE_MICRO,
  EASE_REVEAL,
  EASE_UI,
  SPRING_INDICATOR,
  VIEWPORT_ONCE,
  clampStagger,
} from '@/lib/motion';
import {
  AnimatedItem,
  AnimatedSection,
  HairlineRule,
  MaskedReveal,
} from '@/components/AnimatedSection';
import { PageLoader } from '@/components/PageLoader';
import { BackToTop } from '@/components/BackToTop';
import { Header } from '@/components/Header';
import { scrollToSection, scrollToTop } from '@/utils/scroll';
import { AnimatedIcon } from '@/components/AnimatedIcon';
import { Globe } from 'lucide-react';
import DynamicIcon, { stampSvgStrokeLengths } from '@/components/DynamicIcon';
import { AboutSection } from '@/components/AboutSection';
import { SkillsSection } from '@/components/SkillsSection';
import { EducationSection } from '@/components/EducationSection';
import { ExperienceSection } from '@/components/ExperienceSection';
import { ExternalTextLink } from '@/components/ExternalTextLink';
import { HeroSection } from '@/components/HeroSection';
import { ProjectsSection } from '@/components/ProjectsSection';
import { SurfaceCard } from '@/components/SurfaceCard';
import { ContactSection, formatParisTime } from '@/components/ContactSection';
import { CountryBridge } from '@/components/CountryBridge';
import { MemoryRouter } from 'react-router-dom';
import NotFound from '@/pages/NotFound';
import { Footer } from '@/components/Footer';
import { SkipToContent } from '@/components/SkipToContent';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LanguageSelector } from '@/components/LanguageSelector';
import {
  KeyboardShortcutsModal,
  KeyboardShortcutsProvider,
  KeyboardShortcutsTrigger,
  useKeyboardShortcuts,
} from '@/components/KeyboardShortcutsHelp';
import type { PublicPortfolio } from '@/types/database';

const loc = (text: string) => ({ en: text, fr: text, pt: text, 'pt-br': text });

const samplePortfolio: PublicPortfolio = {
  name: 'Pedro Lubaszewski Lima',
  contact: {
    email: 'contact@pllima.com',
    linkedin: 'linkedin.com/in/pedro-lubaszewski',
    github: 'github.com/PLLima',
  },
  location: loc('Paris Area, France'),
  i18n_strings: {
    tagline: loc('Building *scalable* **systems**'),
    about: loc('Experienced in *AI* and **C++**.'),
  },
  focusAreas: [
    {
      _id: 'fa-2',
      icon: 'code',
      title: loc('Software Engineering'),
      description: loc('Full-stack *APIs*'),
      metadata: { displayOrder: 2, isActive: true },
    },
    {
      _id: 'fa-1',
      icon: 'brain',
      title: loc('Machine Learning'),
      description: loc('Predictive modeling'),
      metadata: { displayOrder: 1, isActive: true },
    },
    {
      _id: 'fa-hidden',
      icon: 'cpu',
      title: loc('Hidden Area'),
      description: loc('Should not render'),
      metadata: { displayOrder: 3, isActive: false },
    },
  ],
  skills: [
    { _id: 'sk-py', name: loc('Python'), category: 'hard_skill' },
    { _id: 'sk-ts', name: loc('TypeScript'), category: 'hard_skill' },
    { _id: 'sk-cpp', name: loc('C++'), category: 'hard_skill' },
    { _id: 'sk-react', name: loc('React'), category: 'hard_skill' },
    { _id: 'sk-lead', name: loc('Leadership'), category: 'soft_skill' },
  ],
  languages: [
    { _id: 'l-2', language: loc('French'), level: loc('C1'), metadata: { displayOrder: 2 } },
    { _id: 'l-1', language: loc('English'), level: loc('C2'), metadata: { displayOrder: 1 } },
  ],
  experiences: [],
  education: [
    {
      _id: 'edu-1',
      degree: loc('M.Eng. Computer Science'),
      institution: loc('CentraleSupélec'),
      institutionUrl: 'https://www.centralesupelec.fr/',
      country: loc('France'),
      timeline: { startDate: '2024-09', endDate: '2026-09', courseworkEndDate: '2026-03' },
      briefDescription: loc('Focus on *ML*'),
      metadata: { ongoing: true, showOnWebsite: true },
    },
    {
      _id: 'edu-2',
      degree: loc('B.Sc. Computer Engineering'),
      institution: loc('UFRGS'),
      institutionUrl: '',
      country: loc('Brazil'),
      timeline: { startDate: '2021-01', endDate: null },
      briefDescription: loc(''),
      metadata: { ongoing: true, showOnWebsite: true },
    },
    {
      _id: 'edu-hidden',
      degree: loc('Hidden Degree'),
      institution: loc('Hidden School'),
      institutionUrl: '',
      country: loc('France'),
      timeline: { startDate: '2020-01', endDate: '2021-01' },
      briefDescription: loc('Hidden'),
      metadata: { ongoing: false, showOnWebsite: false },
    },
  ],
  projects: [
    {
      _id: 'p-1',
      name: loc('ML Forecasting Engine'),
      url: 'https://github.com/PLLima/ml-engine',
      briefDescription: loc('Time-series *forecasting*'),
      techStackRefs: ['sk-py', 'sk-lead'],
      metadata: { priorityScore: 10, showOnWebsite: true },
    },
    {
      _id: 'p-2',
      name: loc('Portfolio Site'),
      url: 'https://github.com/PLLima/PLL-Portfolio',
      briefDescription: loc('Static *React* portfolio'),
      techStackRefs: ['sk-ts', 'sk-react'],
      metadata: { priorityScore: 8, showOnWebsite: true },
    },
    {
      _id: 'p-3',
      name: loc('Embedded RTOS'),
      url: '',
      briefDescription: loc('Real-time scheduler'),
      techStackRefs: [{ $oid: 'sk-cpp' } as unknown as string, 'missing-skill'],
      metadata: { priorityScore: 7, showOnWebsite: true },
    },
    {
      _id: 'p-4',
      name: loc('Python CLI'),
      url: 'https://github.com/PLLima/cli',
      briefDescription: loc('Automation CLI'),
      techStackRefs: ['sk-py', 'sk-ts'],
      metadata: { priorityScore: 6, showOnWebsite: true },
    },
    {
      _id: 'p-5',
      name: loc('Compiler Lab'),
      url: 'https://github.com/PLLima/compiler',
      briefDescription: loc('C++ parser'),
      techStackRefs: ['sk-cpp'],
      metadata: { priorityScore: 5, showOnWebsite: true },
    },
    {
      _id: 'p-hidden',
      name: loc('Hidden Project'),
      url: '',
      briefDescription: loc('Hidden'),
      techStackRefs: [],
      metadata: { priorityScore: 99, showOnWebsite: false },
    },
  ],
  achievements: [
    {
      _id: 'ach-1',
      link: 'https://example.com/olympiad',
      dateIssued: ['2024-05'],
      metadata: {
        displayTitle: loc('Gold Medal at Math Olympiad'),
        linkText: loc('Math Olympiad'),
        showOnWebsite: true,
      },
    },
    {
      _id: 'ach-2',
      link: 'https://example.com/award',
      dateIssued: ['2023-06'],
      metadata: {
        displayTitle: loc('Dean Honor Roll'),
        linkText: loc('Certificate'),
        showOnWebsite: true,
      },
    },
    {
      _id: 'ach-hidden',
      link: 'https://example.com/hidden',
      dateIssued: ['2022-01'],
      metadata: {
        displayTitle: loc('Hidden Award'),
        linkText: loc('Hidden'),
        showOnWebsite: false,
      },
    },
  ],
};

let mockReducedMotion = false;
let mockTouchDevice = false;
const reducedMotionListeners = new Set<() => void>();

function installMatchMediaMock() {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
      get matches() {
        if (query.includes('prefers-reduced-motion')) return mockReducedMotion;
        if (query.includes('hover: none') || query.includes('pointer: coarse')) {
          return mockTouchDevice;
        }
        return false;
      },
      media: query,
      onchange: null,
      addEventListener: vi.fn((event: string, listener: () => void) => {
        if (event === 'change' && query.includes('prefers-reduced-motion')) {
          reducedMotionListeners.add(listener);
        }
      }),
      removeEventListener: vi.fn((event: string, listener: () => void) => {
        if (event === 'change') {
          reducedMotionListeners.delete(listener);
        }
      }),
      addListener: vi.fn((listener: () => void) => {
        if (query.includes('prefers-reduced-motion')) {
          reducedMotionListeners.add(listener);
        }
      }),
      removeListener: vi.fn((listener: () => void) => {
        reducedMotionListeners.delete(listener);
      }),
      dispatchEvent: vi.fn(),
    })),
  });
}

installMatchMediaMock();

function setReducedMotionPreference(enabled: boolean) {
  mockReducedMotion = enabled;
  act(() => {
    reducedMotionListeners.forEach((listener) => listener());
  });
}

function renderWithPortfolio(
  ui: React.ReactElement,
  portfolio: PublicPortfolio | null = samplePortfolio,
  reducedMotion: 'never' | 'always' = 'never'
) {
  setReducedMotionPreference(reducedMotion === 'always');
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  if (portfolio !== null) {
    queryClient.setQueryData(['portfolioData'], portfolio);
  }
  return render(
    <MotionConfig reducedMotion={reducedMotion}>
      <QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>
    </MotionConfig>
  );
}

let lastObserverCallback: IntersectionObserverCallback | null = null;

class MockIntersectionObserver implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = '';
  readonly thresholds = [];
  constructor(callback: IntersectionObserverCallback) {
    lastObserverCallback = callback;
  }
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

beforeEach(async () => {
  lastObserverCallback = null;
  mockTouchDevice = false;
  setReducedMotionPreference(false);
  vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);
  vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  await i18n.changeLanguage('en');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('motion tokens & helpers', () => {
  it('exports consistent tokens and clamps stagger delays', () => {
    expect(EASE_REVEAL).toHaveLength(4);
    expect(EASE_UI).toHaveLength(4);
    expect(EASE_MICRO).toHaveLength(4);
    expect(DURATION_FAST).toBeLessThan(DURATION_UI);
    expect(DURATION_UI).toBeLessThan(DURATION_REVEAL);
    expect(DURATION_REVEAL).toBeLessThan(DURATION_DRAW);
    expect(VIEWPORT_ONCE.once).toBe(true);
    expect(SPRING_INDICATOR.type).toBe('spring');

    expect(clampStagger(-1)).toBe(0);
    expect(clampStagger(0)).toBe(0);
    expect(clampStagger(2, 0.05, 0.3)).toBeCloseTo(0.1);
    expect(clampStagger(20, 0.05, 0.3)).toBe(0.3);
    expect(clampStagger(3, 0, 0.3)).toBe(0);
  });
});

describe('AnimatedSection primitives & PageLoader', () => {
  it('renders normal and reduced-motion variants of AnimatedSection, AnimatedItem, MaskedReveal, and HairlineRule', () => {
    const { unmount } = render(
      <MotionConfig reducedMotion="never">
        <AnimatedSection>Section body</AnimatedSection>
        <AnimatedItem direction="left">Left item</AnimatedItem>
        <AnimatedItem direction="right">Right item</AnimatedItem>
        <AnimatedItem direction="up">Up item</AnimatedItem>
        <MaskedReveal immediate>Hero Line</MaskedReveal>
        <MaskedReveal>Scroll Line</MaskedReveal>
        <HairlineRule immediate origin="center" />
        <HairlineRule origin="left" />
      </MotionConfig>
    );

    expect(screen.getByText('Section body')).toBeInTheDocument();
    expect(screen.getByText('Left item')).toBeInTheDocument();
    expect(screen.getByText('Right item')).toBeInTheDocument();
    expect(screen.getByText('Hero Line')).toBeInTheDocument();

    unmount();
    setReducedMotionPreference(true);
    render(
      <MotionConfig reducedMotion="always">
        <AnimatedSection>Reduced section</AnimatedSection>
        <AnimatedItem direction="left">Reduced item</AnimatedItem>
        <MaskedReveal>Reduced mask</MaskedReveal>
        <HairlineRule />
      </MotionConfig>
    );
    expect(screen.getByText('Reduced section')).toBeInTheDocument();
    expect(screen.getByText('Reduced item')).toBeInTheDocument();
    expect(screen.getByText('Reduced mask')).toBeInTheDocument();
  });

  it('defers PageLoader on fast loads, shows after showDelayMs, and honors reduced motion', () => {
    vi.useFakeTimers();

    const { unmount } = render(
      <MotionConfig reducedMotion="never">
        <PageLoader isLoading showDelayMs={150} />
      </MotionConfig>
    );
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(screen.getByRole('status')).toBeInTheDocument();
    unmount();

    setReducedMotionPreference(true);
    const reduced = render(
      <MotionConfig reducedMotion="always">
        <PageLoader isLoading showDelayMs={0} />
      </MotionConfig>
    );
    expect(screen.getByRole('status')).toBeInTheDocument();

    reduced.rerender(
      <MotionConfig reducedMotion="always">
        <PageLoader isLoading={false} />
      </MotionConfig>
    );
  });
});

describe('DynamicIcon & SVG stroke measurement', () => {
  it('renders fallback for unknown icon names and resolves valid Lucide icons lazily', async () => {
    const { container: fallback } = render(<DynamicIcon name="definitely-not-an-icon" />);
    expect(fallback.querySelector('svg')).not.toBeNull();

    const { container } = render(<DynamicIcon name="brain" animateStroke size={20} />);
    await waitFor(() => {
      expect(container.querySelector('svg')).not.toBeNull();
    });
  });

  it('stamps --path-len, --path-idx, and data-stroke-ready on measurable SVG shapes and handles errors', () => {
    const host = document.createElement('div');
    host.innerHTML = '<svg><path id="p1" d="M0 0 L10 10"/><path id="p2"/><path id="p3"/></svg>';
    const p1 = host.querySelector('#p1') as unknown as SVGGeometryElement;
    const p2 = host.querySelector('#p2') as unknown as SVGGeometryElement;
    const p3 = host.querySelector('#p3') as unknown as SVGGeometryElement;

    p1.getTotalLength = () => 24.2;
    p2.getTotalLength = () => {
      throw new Error('detached');
    };
    // p3 has no getTotalLength in jsdom

    stampSvgStrokeLengths(host);

    expect(p1.style.getPropertyValue('--path-len')).toBe('25');
    expect(p1.style.getPropertyValue('--path-idx')).toBe('0');
    expect(p1.getAttribute('data-stroke-ready')).toBe('true');
    expect(p2.getAttribute('data-stroke-ready')).toBeNull();
    expect(p3.getAttribute('data-stroke-ready')).toBeNull();
  });

  it('draws AnimatedIcon on mount, on touch scroll-in and tap, and stays static under reduced motion', () => {
    vi.useFakeTimers();
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    // drawOnMount triggers active draw on next frame and resets after completion
    const mounted = render(<AnimatedIcon icon={Globe} size={18} drawOnMount />);
    const iconSpan = mounted.container.querySelector('.animated-icon')!;
    act(() => {
      rafCallbacks.shift()?.(0);
    });
    expect(iconSpan).toHaveAttribute('data-icon-draw', 'active');
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(iconSpan).not.toHaveAttribute('data-icon-draw');
    mounted.unmount();

    // Touch device: scroll into view draws once with stagger; touch tap replays; mouse pointerdown ignored
    mockTouchDevice = true;
    const touched = render(
      <button type="button" className="icon-scope">
        <AnimatedIcon icon={Globe} size={18} staggerIndex={3} />
      </button>
    );
    const touchSpan = touched.container.querySelector('.animated-icon')!;
    const scopeBtn = touched.container.querySelector('button')!;

    act(() => {
      lastObserverCallback?.(
        [{ target: touchSpan, isIntersecting: true, intersectionRatio: 0.5 } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver
      );
      rafCallbacks.shift()?.(0);
    });
    expect(touchSpan).toHaveAttribute('data-icon-draw', 'active');

    // Non-touch pointerdown does not restart; touch pointerdown cancels pending timer and restarts
    const mouseEvent = new Event('pointerdown', { bubbles: true });
    Object.defineProperty(mouseEvent, 'pointerType', { value: 'mouse' });
    scopeBtn.dispatchEvent(mouseEvent);

    const touchEvent = new Event('pointerdown', { bubbles: true });
    Object.defineProperty(touchEvent, 'pointerType', { value: 'touch' });
    scopeBtn.dispatchEvent(touchEvent);

    // Triggering a second touch before rAF fires exercises cancelAnimationFrame cleanup
    scopeBtn.dispatchEvent(touchEvent);
    act(() => {
      rafCallbacks.pop()?.(0);
      vi.advanceTimersByTime(1100);
    });
    expect(touchSpan).not.toHaveAttribute('data-icon-draw');
    touched.unmount();

    // Reduced motion keeps icon static
    setReducedMotionPreference(true);
    const reduced = render(<AnimatedIcon icon={Globe} size={18} drawOnMount />);
    expect(reduced.container.querySelector('.animated-icon')).not.toHaveAttribute('data-icon-draw');
    reduced.unmount();
    mockTouchDevice = false;
    vi.useRealTimers();
  });

  it('moves SurfaceCard glow via transform throttled to 1 rAF on mouse, ignores touch/reduced motion, and cleans up on unmount', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    const cancelSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });

    const onEnter = vi.fn();
    const onMove = vi.fn();
    const { container, unmount } = render(
      <SurfaceCard accent="left" onPointerEnter={onEnter} onPointerMove={onMove}>
        Card body
      </SurfaceCard>
    );

    const card = container.querySelector('article')!;
    const glow = container.querySelector<HTMLSpanElement>('.surface-card-glow')!;
    expect(card.className).toContain('surface-card-accent-left');
    vi.spyOn(card, 'getBoundingClientRect').mockReturnValue({
      left: 10,
      top: 20,
      width: 200,
      height: 100,
      right: 210,
      bottom: 120,
      x: 10,
      y: 20,
      toJSON: () => {},
    });

    // Mouse enter (pointerover in React delegation) schedules 1 rAF; subsequent move before frame coalesces into latest coords
    const dispatchPointer = (type: string, clientX: number, clientY: number, pointerType: string) => {
      const ev = new Event(type, { bubbles: true });
      Object.defineProperty(ev, 'clientX', { value: clientX });
      Object.defineProperty(ev, 'clientY', { value: clientY });
      Object.defineProperty(ev, 'pointerType', { value: pointerType });
      card.dispatchEvent(ev);
    };

    dispatchPointer('pointerover', 50, 70, 'mouse');
    dispatchPointer('pointermove', 110, 95, 'mouse');
    expect(onEnter).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(rafCallbacks).toHaveLength(1);

    // Touch move is ignored
    dispatchPointer('pointermove', 15, 25, 'touch');
    expect(rafCallbacks).toHaveLength(1);

    act(() => {
      rafCallbacks.shift()?.(0);
    });
    expect(glow.style.transform).toBe('translate3d(100px, 75px, 0)');

    // Pending rAF is cancelled cleanly on unmount
    dispatchPointer('pointermove', 60, 40, 'mouse');
    unmount();
    expect(cancelSpy).toHaveBeenCalled();

    // Fallback when requestAnimationFrame is unavailable applies transform immediately
    rafSpy.mockRestore();
    cancelSpy.mockRestore();
    vi.stubGlobal('requestAnimationFrame', undefined);
    const noRaf = render(<SurfaceCard as="div">No rAF</SurfaceCard>);
    const divCard = noRaf.container.querySelector('div')!;
    const divGlow = noRaf.container.querySelector<HTMLSpanElement>('.surface-card-glow')!;
    vi.spyOn(divCard, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 100,
      height: 100,
      right: 100,
      bottom: 100,
      x: 0,
      y: 0,
      toJSON: () => {},
    });
    const immediateMove = new Event('pointermove', { bubbles: true });
    Object.defineProperty(immediateMove, 'clientX', { value: 30 });
    Object.defineProperty(immediateMove, 'clientY', { value: 45 });
    Object.defineProperty(immediateMove, 'pointerType', { value: 'mouse' });
    divCard.dispatchEvent(immediateMove);
    expect(divGlow.style.transform).toBe('translate3d(30px, 45px, 0)');
    noRaf.unmount();

    // Reduced motion never sets glow transform
    setReducedMotionPreference(true);
    const reduced = render(
      <MotionConfig reducedMotion="always">
        <SurfaceCard>Reduced</SurfaceCard>
      </MotionConfig>
    );
    const reducedCard = reduced.container.querySelector('article')!;
    const reducedGlow = reduced.container.querySelector<HTMLSpanElement>('.surface-card-glow')!;
    const mouseMove = new Event('pointermove', { bubbles: true });
    Object.defineProperty(mouseMove, 'clientX', { value: 40 });
    Object.defineProperty(mouseMove, 'clientY', { value: 50 });
    Object.defineProperty(mouseMove, 'pointerType', { value: 'mouse' });
    reducedCard.dispatchEvent(mouseMove);
    expect(reducedGlow.style.transform).toBe('');
    reduced.unmount();
  });

  it('draws CountryBridge curve and arrowhead on scroll-in and touch tap, staying static under reduced motion', () => {
    vi.useFakeTimers();
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const { container, unmount } = render(
      <div className="icon-scope">
        <CountryBridge initialDelayMs={100} />
      </div>
    );
    const bridgeSvgWrap = container.querySelector('.country-bridge-svg')!;
    expect(container.querySelector('.country-bridge-curve')).toHaveAttribute('d', 'M 2 11 Q 13 0 25 9.5');
    expect(container.querySelector('.country-bridge-head')).toHaveAttribute(
      'd',
      'M 19.6 9.9 L 25 9.5 L 24.3 4.1'
    );

    act(() => {
      lastObserverCallback?.(
        [{ target: bridgeSvgWrap, isIntersecting: true, intersectionRatio: 0.5 } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver
      );
      rafCallbacks.shift()?.(0);
    });
    expect(bridgeSvgWrap).toHaveAttribute('data-icon-draw', 'active');
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(bridgeSvgWrap).not.toHaveAttribute('data-icon-draw');

    const touchEv = new Event('pointerdown', { bubbles: true });
    Object.defineProperty(touchEv, 'pointerType', { value: 'touch' });
    container.querySelector('.icon-scope')!.dispatchEvent(touchEv);
    act(() => {
      rafCallbacks.shift()?.(0);
    });
    expect(bridgeSvgWrap).toHaveAttribute('data-icon-draw', 'active');
    unmount();

    setReducedMotionPreference(true);
    const reduced = render(<CountryBridge />);
    expect(reduced.container.querySelector('.country-bridge-svg')).not.toHaveAttribute('data-icon-draw');
    reduced.unmount();
    vi.useRealTimers();
  });
});

describe('Header, BackToTop, SkipToContent, ThemeToggle, LanguageSelector & Footer', () => {
  it('tracks active sections via IntersectionObserver, navigates cleanly, and toggles mobile popover', () => {
    document.body.innerHTML = `
      <section id="about" tabindex="-1"></section>
      <section id="skills" tabindex="-1"></section>
    `;
    const aboutEl = document.getElementById('about')!;
    aboutEl.scrollIntoView = vi.fn();
    aboutEl.focus = vi.fn();

    render(<Header />);

    // Trigger scroll > 20 and IntersectionObserver intersection
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 250 });
    fireEvent.scroll(window);
    act(() => {
      lastObserverCallback?.(
        [
          {
            target: aboutEl,
            isIntersecting: true,
            intersectionRatio: 0.5,
          } as unknown as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver
      );
    });

    // Click desktop nav link & logo
    fireEvent.click(screen.getAllByRole('link', { name: 'About' })[0]);
    expect(aboutEl.scrollIntoView).toHaveBeenCalled();

    fireEvent.click(screen.getByRole('link', { name: 'Pedro Lubaszewski Lima - Home' }));
    expect(window.scrollTo).toHaveBeenCalled();

    // Open mobile menu, navigate, and close via Escape and outside pointerdown
    const toggleBtn = screen.getByRole('button', { name: 'Toggle navigation menu' });
    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggleBtn);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    fireEvent.pointerDown(document.body);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    // Back at top resets active section
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    fireEvent.scroll(window);
    act(() => {
      lastObserverCallback?.(
        [
          {
            target: aboutEl,
            isIntersecting: false,
            intersectionRatio: 0,
          } as unknown as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver
      );
    });
  });

  it('locks header indicator during programmatic scroll, releases 150ms after scroll settles, and selects Contact at page bottom', () => {
    vi.useFakeTimers();
    document.body.innerHTML = `
      <section id="about" tabindex="-1"></section>
      <section id="skills" tabindex="-1"></section>
      <section id="contact" tabindex="-1"></section>
    `;
    const aboutEl = document.getElementById('about')!;
    const skillsEl = document.getElementById('skills')!;
    const contactEl = document.getElementById('contact')!;
    for (const el of [aboutEl, skillsEl, contactEl]) {
      el.scrollIntoView = vi.fn();
      el.focus = vi.fn();
    }

    Object.defineProperty(document.documentElement, 'scrollHeight', {
      configurable: true,
      value: 3000,
    });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 300 });

    render(<Header />);

    // Click Contact -> immediately marks Contact active, ignores intermediate Skills hit while scrolling
    const contactLink = screen.getAllByRole('link', { name: 'Contact' })[0];
    fireEvent.click(contactLink);
    expect(contactLink).toHaveAttribute('aria-current', 'true');

    fireEvent.scroll(window);
    act(() => {
      lastObserverCallback?.(
        [{ target: skillsEl, isIntersecting: true, intersectionRatio: 1 } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver
      );
    });
    // Still locked to Contact during scroll
    expect(contactLink).toHaveAttribute('aria-current', 'true');

    // User stops scrolling on Skills -> after 150ms lock clears and syncs to Skills
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(screen.getAllByRole('link', { name: 'Skills' })[0]).toHaveAttribute('aria-current', 'true');

    // Reaching page bottom selects Contact even in tall viewports
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 2200 });
    fireEvent.scroll(window);
    expect(contactLink).toHaveAttribute('aria-current', 'true');

    // Clicking logo locks to top, releases after 150ms at y=0
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    fireEvent.click(screen.getByRole('link', { name: 'Pedro Lubaszewski Lima - Home' }));
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(contactLink).not.toHaveAttribute('aria-current');

    // Releasing lock at page bottom selects Contact
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 2200 });
    scrollToSection('contact', { focus: false });
    act(() => {
      vi.advanceTimersByTime(150);
    });
    expect(contactLink).toHaveAttribute('aria-current', 'true');

    // Missing section returns false cleanly
    expect(scrollToSection('non-existent-section')).toBe(false);
    scrollToTop();
    vi.useRealTimers();
  });

  it('shows BackToTop after scrolling past 400px and scrolls back to top on click (normal and reduced motion)', () => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: 0 });
    const { unmount } = render(
      <MotionConfig reducedMotion="never">
        <BackToTop />
      </MotionConfig>
    );
    expect(screen.queryByRole('button', { name: 'Back to top' })).not.toBeInTheDocument();

    Object.defineProperty(window, 'scrollY', { configurable: true, value: 500 });
    fireEvent.scroll(window);
    fireEvent.click(screen.getByRole('button', { name: 'Back to top' }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });

    unmount();
    setReducedMotionPreference(true);
    render(
      <MotionConfig reducedMotion="always">
        <BackToTop />
      </MotionConfig>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Back to top' }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
  });

  it('renders Header under reduced motion, handles mobile navigation links, and handles missing sections safely', () => {
    document.body.innerHTML = '';
    setReducedMotionPreference(true);
    const { unmount } = render(
      <MotionConfig reducedMotion="always">
        <Header />
      </MotionConfig>
    );
    fireEvent.click(screen.getByRole('link', { name: 'Pedro Lubaszewski Lima - Home' }));
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' });
    fireEvent.keyDown(document, { key: 'Escape' });

    const toggleBtn = screen.getByRole('button', { name: 'Toggle navigation menu' });
    fireEvent.click(toggleBtn);
    const mobileLinks = screen.getAllByRole('link', { name: 'About' });
    fireEvent.click(mobileLinks[mobileLinks.length - 1]);
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');
    unmount();
  });

  it('renders SkipToContent, ThemeToggle (light/dark/reduced), LanguageSelector, Footer, and KeyboardShortcuts modal', async () => {
    const emptyFooter = renderWithPortfolio(
      <KeyboardShortcutsProvider>
        <Footer />
      </KeyboardShortcutsProvider>,
      null
    );
    expect(emptyFooter.container).toBeEmptyDOMElement();
    emptyFooter.unmount();

    const { unmount } = renderWithPortfolio(
      <KeyboardShortcutsProvider>
        <SkipToContent />
        <ThemeToggle />
        <LanguageSelector />
        <Footer />
        <KeyboardShortcutsModal />
        <input aria-label="search" />
      </KeyboardShortcutsProvider>
    );

    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute(
      'href',
      '#main-content'
    );

    // Toggle light -> dark -> light and verify reduced motion variant
    const themeBtn = screen.getByRole('button', { name: 'Toggle light and dark theme' });
    fireEvent.click(themeBtn);
    fireEvent.click(themeBtn);
    expect(themeBtn).toHaveAttribute('aria-pressed');

    // Open LanguageSelector dropdown and switch language
    const langTrigger = screen.getByRole('button', { name: /Change language/ });
    fireEvent.pointerDown(langTrigger);
    fireEvent.click(langTrigger);
    fireEvent.keyDown(langTrigger, { key: 'Enter' });
    const frenchItem = await screen.findByText('Français');
    fireEvent.click(frenchItem);
    expect(i18n.language).toBe('fr');

    await act(async () => {
      await i18n.changeLanguage('de');
    });
    await act(async () => {
      await i18n.changeLanguage('en');
    });

    // Pressing ? inside an input is ignored
    const input = screen.getByLabelText('search');
    fireEvent.keyDown(input, { key: '?' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Open modal via trigger button, close via backdrop click
    fireEvent.click(screen.getByRole('button', { name: 'Keyboard Shortcuts' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    const backdrop = document.querySelector('[aria-hidden="true"].fixed.inset-0')!;
    fireEvent.click(backdrop);

    // Open via Shift+/ and close via button
    fireEvent.keyDown(window, { key: '/', shiftKey: true });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));

    // Re-render under reduced motion to exercise reduced-motion branches
    unmount();
    setReducedMotionPreference(true);
    render(
      <MotionConfig reducedMotion="always">
        <QueryClientProvider client={new QueryClient()}>
          <KeyboardShortcutsProvider>
            <ThemeToggle />
            <LanguageSelector />
            <KeyboardShortcutsTrigger />
            <KeyboardShortcutsModal />
          </KeyboardShortcutsProvider>
        </QueryClientProvider>
      </MotionConfig>
    );
    fireEvent.keyDown(window, { key: '?' });
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'Escape' });
  });

  it('throws when useKeyboardShortcuts is invoked outside KeyboardShortcutsProvider', () => {
    function BrokenConsumer() {
      useKeyboardShortcuts();
      return null;
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<BrokenConsumer />)).toThrow(
      'useKeyboardShortcuts must be used within KeyboardShortcutsProvider'
    );
    spy.mockRestore();
  });
});

describe('Portfolio sections: About, Skills, Education, Projects & Contact', () => {
  it('renders AboutSection with sorted active focus areas and returns null without data', () => {
    const { container } = renderWithPortfolio(<AboutSection />, null);
    expect(container).toBeEmptyDOMElement();

    renderWithPortfolio(<AboutSection />);
    expect(screen.getByText('Machine Learning')).toBeInTheDocument();
    expect(screen.getByText('Software Engineering')).toBeInTheDocument();
    expect(screen.queryByText('Hidden Area')).not.toBeInTheDocument();
    expect(screen.getByText('English')).toBeInTheDocument();
  });

  it('renders SkillsSection technical/soft lists and achievements ledger with split & fallback links', () => {
    const { container } = renderWithPortfolio(<SkillsSection />, null);
    expect(container).toBeEmptyDOMElement();

    renderWithPortfolio(<SkillsSection />);
    expect(screen.getByText('Python')).toBeInTheDocument();
    expect(screen.getByText('Leadership')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Math Olympiad/ })).toHaveAttribute(
      'href',
      'https://example.com/olympiad'
    );
    expect(screen.getByRole('link', { name: /Certificate/ })).toHaveAttribute(
      'href',
      'https://example.com/award'
    );
    expect(screen.queryByText('Hidden Award')).not.toBeInTheDocument();
  });

  it('renders EducationSection banner links and degree cards with optional courseworkEndDate & null endDate', () => {
    const { container } = renderWithPortfolio(<EducationSection />, null);
    expect(container).toBeEmptyDOMElement();

    renderWithPortfolio(<EducationSection />);
    const csLink = screen.getAllByRole('link', { name: /CentraleSupélec \(Opens in a new tab\)/ })[0];
    expect(csLink).toHaveAttribute('href', 'https://www.centralesupelec.fr/');
    const ufrgsLink = screen.getByRole('link', { name: /UFRGS \(Opens in a new tab\)/ });
    expect(ufrgsLink).toHaveAttribute('href', 'https://www.ufrgs.br/');
    expect(screen.getByText('B.Sc. Computer Engineering')).toBeInTheDocument();
    expect(screen.queryByText('Hidden Degree')).not.toBeInTheDocument();
    const degreeArticle = screen.getByText('M.Eng. Computer Science').closest('article')!;
    expect(degreeArticle.className).toContain('md:grid-rows-subgrid');
    expect(degreeArticle.closest('li')?.className).toContain('md:grid-rows-subgrid');

    const { unmount } = render(
      <ExternalTextLink href="https://example.org" label="SingleWord" textLang="fr" />
    );
    expect(screen.getByRole('link', { name: 'SingleWord (Opens in a new tab)' })).toHaveAttribute(
      'href',
      'https://example.org'
    );
    unmount();
  });

  it('renders ProjectsSection with derived tech filters, spotlight pointerMove, and optional GitHub CTA', () => {
    const { container } = renderWithPortfolio(<ProjectsSection />, null);
    expect(container).toBeEmptyDOMElement();

    const { unmount } = renderWithPortfolio(<ProjectsSection />);
    expect(screen.getByText('ML Forecasting Engine')).toBeInTheDocument();
    expect(screen.queryByText('Hidden Project')).not.toBeInTheDocument();
    expect(screen.getByText('05 of 05')).toBeInTheDocument();

    // Filter by Python -> only Python projects remain
    fireEvent.click(screen.getByRole('button', { name: 'Python' }));
    expect(screen.getByText('02 of 05')).toBeInTheDocument();

    // Reset filter to All
    fireEvent.click(screen.getByRole('button', { name: 'All' }));
    expect(screen.getByText('05 of 05')).toBeInTheDocument();

    // Pointer move updates spotlight variables on mouse only
    const firstCard = screen.getByText('ML Forecasting Engine').closest('article')!;
    expect(firstCard.className).toContain('md:grid-rows-subgrid');
    expect(firstCard.closest('li')?.className).toContain('md:grid-rows-subgrid');
    fireEvent.pointerMove(firstCard, { clientX: 50, clientY: 60, pointerType: 'mouse' });
    fireEvent.pointerMove(firstCard, { clientX: 10, clientY: 10, pointerType: 'touch' });

    expect(screen.getByRole('link', { name: /View More on GitHub/ })).toHaveAttribute(
      'href',
      'https://github.com/PLLima'
    );
    unmount();

    // Omit github -> View More on GitHub button is not rendered
    renderWithPortfolio(<ProjectsSection />, {
      ...samplePortfolio,
      contact: { email: 'only@example.com' },
    });
    expect(screen.queryByRole('link', { name: /View More on GitHub/ })).not.toBeInTheDocument();
  });

  it('renders ContactSection with full, single-social, and minimal email-only profiles plus Paris local time', () => {
    expect(formatParisTime('en', new Date('2026-01-15T12:00:00Z'))).toContain('13:00');
    expect(formatParisTime('fr', new Date('2026-01-15T12:00:00Z'))).toMatch(/13:00/);

    const { container } = renderWithPortfolio(<ContactSection />, null);
    expect(container).toBeEmptyDOMElement();

    const { unmount } = renderWithPortfolio(<ContactSection />);
    expect(screen.getByRole('link', { name: /Send me an email/ })).toHaveAttribute(
      'href',
      'mailto:contact@pllima.com'
    );
    expect(screen.getByRole('link', { name: /LinkedIn/ })).toHaveAttribute(
      'href',
      'https://linkedin.com/in/pedro-lubaszewski'
    );
    expect(screen.getByRole('link', { name: /GitHub/ })).toHaveAttribute(
      'href',
      'https://github.com/PLLima'
    );
    unmount();

    // Single social link (LinkedIn only)
    const single = renderWithPortfolio(<ContactSection />, {
      ...samplePortfolio,
      contact: { email: 'only@example.com', linkedin: 'linkedin.com/in/solo' },
    });
    expect(screen.getByRole('link', { name: /LinkedIn/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /GitHub/ })).not.toBeInTheDocument();
    single.unmount();

    // Minimal email-only profile: hides "Find me online" and both social links
    renderWithPortfolio(<ContactSection />, {
      ...samplePortfolio,
      contact: { email: 'only@example.com' },
    });
    expect(screen.getByRole('link', { name: /Send me an email/ })).toBeInTheDocument();
    expect(screen.queryByText('Find me online')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /LinkedIn/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /GitHub/ })).not.toBeInTheDocument();
  });

  it('covers HeroSection, ExperienceSection, SkillsSection, EducationSection, ProjectsSection & ContactSection reduced-motion and edge branches', () => {
    vi.useFakeTimers();

    const emptyHero = renderWithPortfolio(<HeroSection />, null);
    expect(emptyHero.container).toBeEmptyDOMElement();
    emptyHero.unmount();

    const normalHero = renderWithPortfolio(<HeroSection />);
    const heading = screen.getByRole('heading', { level: 1, name: 'Pedro Lubaszewski Lima' });
    const surnameSpan = heading.querySelector('span');
    expect(surnameSpan).toHaveTextContent('Lubaszewski Lima');
    expect(surnameSpan?.className).toContain('whitespace-nowrap');
    expect(surnameSpan?.className).toContain('block');
    const scrollCueLink = screen.getByRole('link', { name: /Scroll to explore/ });
    expect(scrollCueLink.querySelector('svg')).not.toBeNull();
    normalHero.unmount();

    const emptyExp = renderWithPortfolio(<ExperienceSection />, null);
    expect(emptyExp.container).toBeEmptyDOMElement();
    emptyExp.unmount();

    const richPortfolio: PublicPortfolio = {
      ...samplePortfolio,
      experiences: [
        {
          _id: 'exp-url',
          title: loc('Software Engineer'),
          company: loc('Example Corp'),
          companyUrl: 'https://example.com',
          location: loc('Paris'),
          timeline: { startDate: '2025-01', endDate: null },
          detailedDescription: { en: ['Built distributed services'], fr: ['Services'], pt: ['Serviços'], 'pt-br': ['Serviços'] },
          metadata: { showOnWebsite: true },
        },
        {
          _id: 'exp-hidden',
          title: loc('Hidden Job'),
          company: loc('Hidden Co'),
          companyUrl: '',
          location: loc('Nowhere'),
          timeline: { startDate: '2020-01', endDate: '2020-06' },
          detailedDescription: { en: ['Hidden'], fr: ['Caché'], pt: ['Oculto'], 'pt-br': ['Oculto'] },
          metadata: { showOnWebsite: false },
        },
      ],
    };

    renderWithPortfolio(
      <>
        <HeroSection />
        <SkillsSection />
        <ExperienceSection />
        <EducationSection />
        <ProjectsSection />
        <ContactSection />
      </>,
      richPortfolio,
      'always'
    );

    expect(screen.getByRole('link', { name: /Example Corp/ })).toHaveAttribute(
      'href',
      'https://example.com'
    );
    expect(screen.queryByText('Hidden Job')).not.toBeInTheDocument();

    // Hero anchor links delegate to scrollToSection cleanly
    const aboutTarget = document.createElement('section');
    aboutTarget.id = 'about';
    aboutTarget.scrollIntoView = vi.fn();
    aboutTarget.focus = vi.fn();
    document.body.appendChild(aboutTarget);
    const contactSection = document.getElementById('contact')!;
    contactSection.scrollIntoView = vi.fn();
    contactSection.focus = vi.fn();
    fireEvent.click(screen.getByRole('link', { name: /Get in Touch/ }));
    expect(contactSection.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto' });
    fireEvent.click(screen.getByRole('link', { name: /Scroll to explore/ }));
    expect(aboutTarget.scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto' });

    // Advance clock timer in ContactSection & check unknown language fallback
    act(() => {
      vi.advanceTimersByTime(60_000);
    });
    expect(formatParisTime('de', new Date('2026-01-15T12:00:00Z'))).toContain('13:00');

    vi.useRealTimers();
  });

  it('renders localized NotFound page in English, French, and Portuguese', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    const { rerender, unmount } = render(
      <MemoryRouter initialEntries={['/missing-page']}>
        <NotFound />
      </MemoryRouter>
    );
    expect(screen.getByRole('heading', { level: 1, name: '404' })).toBeInTheDocument();
    expect(screen.getByText('Page not found')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Return to Home' })).toHaveAttribute('href', '/');
    expect(errorSpy).toHaveBeenCalled();

    await act(async () => {
      await i18n.changeLanguage('fr');
    });
    rerender(
      <MemoryRouter initialEntries={['/missing-page']}>
        <NotFound />
      </MemoryRouter>
    );
    expect(screen.getByText('Page introuvable')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: "Retour à l'accueil" })).toHaveAttribute('href', '/');

    await act(async () => {
      await i18n.changeLanguage('pt');
    });
    rerender(
      <MemoryRouter initialEntries={['/missing-page']}>
        <NotFound />
      </MemoryRouter>
    );
    expect(screen.getByText('Página não encontrada')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Voltar ao início' })).toHaveAttribute('href', '/');

    unmount();
    errorSpy.mockRestore();
  });
});
