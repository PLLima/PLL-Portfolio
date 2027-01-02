import { useState, useEffect, useRef } from 'react';
import { Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence, useScroll, useSpring, useReducedMotion } from 'framer-motion';
import { LanguageSelector } from '@/components/LanguageSelector';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AnimatedIcon } from '@/components/AnimatedIcon';
import { HairlineRule } from '@/components/AnimatedSection';
import { SurfaceCard } from '@/components/SurfaceCard';
import { cn } from '@/lib/utils';
import { DURATION_FAST, EASE_REVEAL, EASE_UI, SPRING_INDICATOR, clampStagger } from '@/lib/motion';
import { scrollToSection, scrollToTop, subscribeProgrammaticNavigation } from '@/utils/scroll';

const SECTION_IDS = ['about', 'skills', 'experience', 'education', 'projects', 'contact'] as const;
const SCROLL_SETTLE_MS = 150;
const BOTTOM_THRESHOLD_PX = 24;

function isAtPageBottom(): boolean {
  const scrollHeight = document.documentElement.scrollHeight;
  return scrollHeight > window.innerHeight && window.innerHeight + window.scrollY >= scrollHeight - BOTTOM_THRESHOLD_PX;
}

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const headerRef = useRef<HTMLElement>(null);
  const lockedTargetRef = useRef<string | null>(null);
  const lastObservedRef = useRef<string>('');
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { scrollYProgress } = useScroll();
  const springScaleX = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 32,
    restDelta: 0.001,
  });

  const navItems = [
    { id: 'about', label: t('nav.about'), href: '#about' },
    { id: 'skills', label: t('nav.skills'), href: '#skills' },
    { id: 'experience', label: t('nav.experience'), href: '#experience' },
    { id: 'education', label: t('nav.education'), href: '#education' },
    { id: 'projects', label: t('nav.projects'), href: '#projects' },
    { id: 'contact', label: t('nav.contact'), href: '#contact' },
  ];

  useEffect(() => {
    const scheduleLockRelease = () => {
      if (settleTimerRef.current !== null) {
        clearTimeout(settleTimerRef.current);
      }

      settleTimerRef.current = setTimeout(() => {
        settleTimerRef.current = null;
        lockedTargetRef.current = null;

        if (window.scrollY < 100) {
          lastObservedRef.current = '';
          setActiveSection('');
        } else if (isAtPageBottom()) {
          lastObservedRef.current = 'contact';
          setActiveSection('contact');
        } else if (lastObservedRef.current) {
          setActiveSection(lastObservedRef.current);
        }
      }, SCROLL_SETTLE_MS);
    };

    const unsubscribeNav = subscribeProgrammaticNavigation((targetId) => {
      lockedTargetRef.current = targetId;
      lastObservedRef.current = targetId;
      setActiveSection(targetId);
      scheduleLockRelease();
    });

    const handleScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 20);

      if (lockedTargetRef.current !== null) {
        scheduleLockRelease();
        return;
      }

      if (y < 100) {
        lastObservedRef.current = '';
        setActiveSection('');
        return;
      }

      if (isAtPageBottom()) {
        lastObservedRef.current = 'contact';
        setActiveSection('contact');
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      unsubscribeNav();
      window.removeEventListener('scroll', handleScroll);
      if (settleTimerRef.current !== null) {
        clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    const elements = SECTION_IDS.map((id) => document.getElementById(id)).filter(
      (el): el is HTMLElement => el !== null
    );

    if (elements.length === 0) {
      return;
    }

    // Watch a single viewport line (35% from top) so one section owns the line at a time
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            lastObservedRef.current = entry.target.id;
            if (lockedTargetRef.current === null && window.scrollY >= 100 && !isAtPageBottom()) {
              setActiveSection(entry.target.id);
            }
          }
        }
      },
      {
        rootMargin: '-35% 0px -65% 0px',
        threshold: 0,
      }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    const targetId = href.replace('#', '');
    scrollToSection(targetId);
    setIsMobileMenuOpen(false);
  };

  useEffect(() => {
    if (!isMobileMenuOpen) {
      return;
    }

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsMobileMenuOpen(false);
      }
    };

    const handlePointerDownOutside = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('keydown', handleEscape);
    document.addEventListener('pointerdown', handlePointerDownOutside);
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.removeEventListener('pointerdown', handlePointerDownOutside);
    };
  }, [isMobileMenuOpen]);

  return (
    <header
      ref={headerRef}
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-[background-color,box-shadow,backdrop-filter] duration-300',
        isScrolled
          ? 'bg-background/85 backdrop-blur-lg shadow-sm'
          : 'bg-transparent'
      )}
      role="banner"
    >
      {/* Architectural header bottom hairline (EPIC style) */}
      <div
        className={cn(
          'pointer-events-none absolute bottom-0 left-0 right-0 h-px bg-border origin-center transition-transform duration-500',
          isScrolled ? 'scale-x-100' : 'scale-x-0'
        )}
        aria-hidden="true"
      />

      {/* Scroll Progress Indicator */}
      <motion.div
        className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] bg-primary origin-left"
        style={{ scaleX: prefersReducedMotion ? scrollYProgress : springScaleX }}
        aria-hidden="true"
      />

      <nav className="section-container relative" aria-label={t('accessibility.mainNavigation')}>
        <div
          className={cn(
            'flex items-center justify-between transition-[height] duration-300',
            isScrolled ? 'h-16' : 'h-16 md:h-20'
          )}
        >
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              scrollToTop();
            }}
            className="logo-link btn-press inline-flex items-baseline font-display text-xl md:text-2xl font-semibold text-foreground hover:text-primary-text rounded-md"
            aria-label="Pedro Lubaszewski Lima - Home"
          >
            PLL<span className="logo-dot inline-block text-primary" aria-hidden="true">.</span>
          </a>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-6 xl:gap-8" role="navigation">
            {navItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href)}
                  className={cn(
                    'group relative py-1 text-sm font-medium transition-colors rounded-sm whitespace-nowrap',
                    isActive
                      ? 'text-primary-text'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <span className="sr-only">{item.label}</span>
                  <span className="slot-rollover h-[1.25em]" aria-hidden="true">
                    <span className="slot-rollover-track">
                      <span className="block leading-[1.25em]">{item.label}</span>
                      <span className="block leading-[1.25em] text-foreground">{item.label}</span>
                    </span>
                  </span>
                  {isActive && (
                    <motion.span
                      layoutId="header-active-indicator"
                      transition={prefersReducedMotion ? { duration: 0 } : SPRING_INDICATOR}
                      className="absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full bg-primary"
                      aria-hidden="true"
                    />
                  )}
                </a>
              );
            })}
            <LanguageSelector />
            <ThemeToggle />
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-3 lg:hidden">
            <LanguageSelector />
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className="icon-button icon-scope relative overflow-hidden"
              aria-label={t('accessibility.toggleMenu')}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-navigation"
            >
              <AnimatePresence mode="wait" initial={false}>
                {isMobileMenuOpen ? (
                  <motion.span
                    key="close"
                    initial={prefersReducedMotion ? false : { rotate: -90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={prefersReducedMotion ? undefined : { rotate: 90, opacity: 0 }}
                    transition={{ duration: DURATION_FAST, ease: EASE_UI }}
                    className="inline-flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <AnimatedIcon icon={X} size={20} drawOnMount />
                  </motion.span>
                ) : (
                  <motion.span
                    key="menu"
                    initial={prefersReducedMotion ? false : { rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={prefersReducedMotion ? undefined : { rotate: -90, opacity: 0 }}
                    transition={{ duration: DURATION_FAST, ease: EASE_UI }}
                    className="inline-flex items-center justify-center"
                    aria-hidden="true"
                  >
                    <AnimatedIcon icon={Menu} size={20} drawOnMount />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>

        {/* Mobile Floating Popover Menu Card */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.nav
              id="mobile-navigation"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: DURATION_FAST, ease: EASE_REVEAL }}
              className="lg:hidden absolute right-4 sm:right-6 top-full mt-2 w-64 origin-top-right"
              aria-label={t('accessibility.mainNavigation')}
            >
              <SurfaceCard as="div" lift={false} className="p-2.5 shadow-2xl">
                <ul className="flex flex-col" role="list">
                  {navItems.map((item, index) => {
                    const isActive = activeSection === item.id;
                    return (
                      <motion.li
                        key={item.href}
                        initial={prefersReducedMotion ? false : { opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          duration: DURATION_FAST,
                          delay: prefersReducedMotion ? 0 : clampStagger(index, 0.03, 0.18),
                          ease: EASE_REVEAL,
                        }}
                      >
                        {index > 0 && (
                          <HairlineRule immediate delay={clampStagger(index, 0.02, 0.12)} />
                        )}
                        <a
                          href={item.href}
                          onClick={(e) => handleNavClick(e, item.href)}
                          className={cn(
                            'btn-press flex items-center justify-between px-3.5 py-2.5 my-0.5 text-sm font-medium rounded-lg border-l-2 transition-colors duration-150',
                            isActive
                              ? 'text-primary-text bg-accent border-l-primary'
                              : 'text-muted-foreground border-l-transparent hover:text-foreground hover:bg-secondary/70'
                          )}
                          aria-current={isActive ? 'true' : undefined}
                        >
                          <span>{item.label}</span>
                          <span
                            className={cn(
                              'font-mono text-xs tabular-nums',
                              isActive ? 'text-primary-text' : 'text-muted-foreground'
                            )}
                            aria-hidden="true"
                          >
                            0{index + 1}
                          </span>
                        </a>
                      </motion.li>
                    );
                  })}
                </ul>
              </SurfaceCard>
            </motion.nav>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
