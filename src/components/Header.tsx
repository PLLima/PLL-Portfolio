import { useState, useEffect } from 'react';
import { Menu, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence, useScroll, useSpring, useReducedMotion } from 'framer-motion';
import { LanguageSelector } from '@/components/LanguageSelector';
import { ThemeToggle } from '@/components/ThemeToggle';
import { cn } from '@/lib/utils';
import { DURATION_FAST, EASE_REVEAL, EASE_UI, SPRING_INDICATOR, clampStagger } from '@/lib/motion';

const SECTION_IDS = ['about', 'skills', 'experience', 'education', 'projects', 'contact'] as const;

export function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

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
    const handleScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 20);
      if (y < 100) {
        setActiveSection('');
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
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

    const visibleRatios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            visibleRatios.set(entry.target.id, entry.intersectionRatio);
          } else {
            visibleRatios.delete(entry.target.id);
          }
        }

        if (window.scrollY < 100) {
          setActiveSection('');
          return;
        }

        let bestId = '';
        let bestRatio = -1;
        for (const id of SECTION_IDS) {
          const ratio = visibleRatios.get(id);
          if (ratio !== undefined && ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }

        if (bestId) {
          setActiveSection(bestId);
        }
      },
      {
        rootMargin: '-20% 0px -55% 0px',
        threshold: [0, 0.15, 0.35, 0.6],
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
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      element.focus({ preventScroll: true });
      setActiveSection(targetId);
    }
    setIsMobileMenuOpen(false);
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobileMenuOpen) {
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isMobileMenuOpen]);

  return (
    <header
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
              window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            }}
            className="font-display text-xl md:text-2xl font-semibold text-foreground hover:text-primary-text transition-colors rounded-md"
            aria-label="Pedro Lubaszewski Lima - Home"
          >
            PLL<span className="text-primary" aria-hidden="true">.</span>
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
              className="icon-button relative overflow-hidden"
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
                    aria-hidden="true"
                  >
                    <X size={20} aria-hidden="true" />
                  </motion.span>
                ) : (
                  <motion.span
                    key="menu"
                    initial={prefersReducedMotion ? false : { rotate: 90, opacity: 0 }}
                    animate={{ rotate: 0, opacity: 1 }}
                    exit={prefersReducedMotion ? undefined : { rotate: -90, opacity: 0 }}
                    transition={{ duration: DURATION_FAST, ease: EASE_UI }}
                    aria-hidden="true"
                  >
                    <Menu size={20} aria-hidden="true" />
                  </motion.span>
                )}
              </AnimatePresence>
            </button>
          </div>
        </div>

        {/* Mobile Floating Popover Menu Card (Eszter Bial style) */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.nav
              id="mobile-navigation"
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: DURATION_FAST, ease: EASE_REVEAL }}
              className="lg:hidden absolute right-4 sm:right-6 top-full mt-2 w-64 rounded-xl bg-card/95 backdrop-blur-lg border border-border p-3 shadow-xl origin-top-right"
              aria-label={t('accessibility.mainNavigation')}
            >
              <ul className="flex flex-col gap-1" role="list">
                {navItems.map((item, index) => {
                  const isActive = activeSection === item.id;
                  return (
                    <motion.li
                      key={item.href}
                      initial={prefersReducedMotion ? false : { opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{
                        duration: DURATION_FAST,
                        delay: prefersReducedMotion ? 0 : clampStagger(index, 0.035, 0.2),
                        ease: EASE_REVEAL,
                      }}
                    >
                      <a
                        href={item.href}
                        onClick={(e) => handleNavClick(e, item.href)}
                        className={cn(
                          'flex items-center justify-between px-4 py-2.5 text-sm font-medium rounded-lg transition-colors',
                          isActive
                            ? 'text-primary-text bg-accent'
                            : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                        )}
                        aria-current={isActive ? 'true' : undefined}
                      >
                        <span>{item.label}</span>
                        <span className="font-mono text-[11px] opacity-60" aria-hidden="true">
                          0{index + 1}
                        </span>
                      </a>
                    </motion.li>
                  );
                })}
              </ul>
            </motion.nav>
          )}
        </AnimatePresence>
      </nav>
    </header>
  );
}
