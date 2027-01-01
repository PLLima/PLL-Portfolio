import { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import { motion, AnimatePresence, useScroll, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { AnimatedIcon } from '@/components/AnimatedIcon';
import { DURATION_FAST, EASE_UI } from '@/lib/motion';

const RING_RADIUS = 20;

export function BackToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();

  useEffect(() => {
    const toggleVisibility = () => {
      setIsVisible(window.scrollY > 400);
    };

    toggleVisibility();
    window.addEventListener('scroll', toggleVisibility, { passive: true });
    return () => window.removeEventListener('scroll', toggleVisibility);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 12 }}
          transition={{ duration: DURATION_FAST, ease: EASE_UI }}
          className="fixed bottom-6 right-6 z-50"
        >
          <button
            type="button"
            onClick={scrollToTop}
            className="group icon-scope btn-lift relative w-12 h-12 rounded-full bg-card text-foreground border border-border shadow-lg flex items-center justify-center hover:bg-primary hover:text-primary-foreground hover:border-primary"
            style={{ boxShadow: 'var(--shadow-elevated)' }}
            aria-label={t('accessibility.backToTop')}
          >
            {/* Circular scroll-progress ring */}
            <svg
              className="pointer-events-none absolute inset-0 w-full h-full -rotate-90"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <circle
                cx="24"
                cy="24"
                r={RING_RADIUS}
                fill="none"
                stroke="currentColor"
                strokeOpacity="0.12"
                strokeWidth="2"
              />
              <motion.circle
                cx="24"
                cy="24"
                r={RING_RADIUS}
                fill="none"
                stroke="hsl(var(--primary))"
                strokeWidth="2"
                strokeLinecap="round"
                style={{ pathLength: prefersReducedMotion ? 1 : scrollYProgress }}
              />
            </svg>
            <AnimatedIcon
              icon={ArrowUp}
              size={18}
              wrapperClassName="relative z-10 transition-transform duration-200 group-hover:-translate-y-0.5"
            />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
