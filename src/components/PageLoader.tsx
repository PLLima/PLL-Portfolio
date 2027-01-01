import { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { DURATION_FAST, EASE_REVEAL } from '@/lib/motion';

interface PageLoaderProps {
  isLoading?: boolean;
  /** Delay before showing loader so fast SSG loads paint with zero splash screen. */
  showDelayMs?: number;
}

export function PageLoader({ isLoading = false, showDelayMs = 150 }: PageLoaderProps) {
  const [delayElapsed, setDelayElapsed] = useState(showDelayMs <= 0);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isLoading) {
      setDelayElapsed(false);
      return;
    }

    if (showDelayMs <= 0) {
      setDelayElapsed(true);
      return;
    }

    const timer = setTimeout(() => {
      setDelayElapsed(true);
    }, showDelayMs);

    return () => clearTimeout(timer);
  }, [isLoading, showDelayMs]);

  const shouldRender = isLoading && delayElapsed;

  return (
    <AnimatePresence>
      {shouldRender && (
        <motion.div
          role="status"
          aria-live="polite"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURATION_FAST, ease: EASE_REVEAL }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-background"
        >
          <div className="flex flex-col items-center gap-5">
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE_REVEAL }}
              className="font-display text-4xl sm:text-5xl font-bold text-foreground tracking-tight"
            >
              PLL<span className="text-primary" aria-hidden="true">.</span>
            </motion.div>

            <div className="w-40 h-[2px] bg-border rounded-full overflow-hidden" aria-hidden="true">
              {prefersReducedMotion ? (
                <div className="w-full h-full bg-primary" />
              ) : (
                <motion.div
                  initial={{ x: '-100%' }}
                  animate={{ x: '100%' }}
                  transition={{
                    repeat: Infinity,
                    duration: 0.9,
                    ease: EASE_REVEAL,
                  }}
                  className="w-full h-full bg-primary"
                />
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
