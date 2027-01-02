import { Sun, Moon } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { useTheme } from '@/hooks/useTheme';
import { useTranslation } from 'react-i18next';
import { AnimatedIcon } from '@/components/AnimatedIcon';
import { DURATION_FAST, EASE_UI } from '@/lib/motion';

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="icon-button icon-scope relative overflow-hidden"
      aria-label={t('accessibility.toggleTheme')}
      aria-pressed={theme === 'dark'}
    >
      <AnimatePresence mode="wait" initial={false}>
        {theme === 'light' ? (
          <motion.div
            key="moon"
            initial={prefersReducedMotion ? false : { y: -16, opacity: 0, rotate: -60 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={prefersReducedMotion ? undefined : { y: 16, opacity: 0, rotate: 60 }}
            transition={{ duration: DURATION_FAST, ease: EASE_UI }}
            className="flex items-center justify-center"
          >
            <AnimatedIcon icon={Moon} size={18} drawOnMount />
          </motion.div>
        ) : (
          <motion.div
            key="sun"
            initial={prefersReducedMotion ? false : { y: -16, opacity: 0, rotate: -60 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={prefersReducedMotion ? undefined : { y: 16, opacity: 0, rotate: 60 }}
            transition={{ duration: DURATION_FAST, ease: EASE_UI }}
            className="flex items-center justify-center"
          >
            <AnimatedIcon icon={Sun} size={18} drawOnMount />
          </motion.div>
        )}
      </AnimatePresence>
    </button>
  );
}
