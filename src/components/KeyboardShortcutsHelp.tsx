import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Keyboard, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatedIcon } from '@/components/AnimatedIcon';
import { HairlineRule } from '@/components/AnimatedSection';
import { SurfaceCard } from '@/components/SurfaceCard';
import { DURATION_FAST, EASE_REVEAL, clampStagger } from '@/lib/motion';

// Context to share the open state
interface KeyboardShortcutsContextType {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  toggle: () => void;
}

const KeyboardShortcutsContext = createContext<KeyboardShortcutsContextType | null>(null);

export function useKeyboardShortcuts() {
  const context = useContext(KeyboardShortcutsContext);
  if (!context) {
    throw new Error('useKeyboardShortcuts must be used within KeyboardShortcutsProvider');
  }
  return context;
}

const shortcuts = [
  { keys: ['Alt', '1'], action: 'about' },
  { keys: ['Alt', '2'], action: 'skills' },
  { keys: ['Alt', '3'], action: 'experience' },
  { keys: ['Alt', '4'], action: 'education' },
  { keys: ['Alt', '5'], action: 'projects' },
  { keys: ['Alt', '6'], action: 'contact' },
  { keys: ['Home'], action: 'top' },
  { keys: ['End'], action: 'bottom' },
  { keys: ['?'], action: 'help' },
];

export function KeyboardShortcutsProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const toggle = () => setIsOpen(prev => !prev);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        toggle();
      }

      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  return (
    <KeyboardShortcutsContext.Provider value={{ isOpen, setIsOpen, toggle }}>
      {children}
    </KeyboardShortcutsContext.Provider>
  );
}

export function KeyboardShortcutsModal() {
  const { isOpen, setIsOpen } = useKeyboardShortcuts();
  const { t } = useTranslation();
  const prefersReducedMotion = useReducedMotion();

  const getActionLabel = (action: string) => {
    const labels: Record<string, string> = {
      about: t('nav.about'),
      skills: t('nav.skills'),
      experience: t('nav.experience'),
      education: t('nav.education'),
      projects: t('nav.projects'),
      contact: t('nav.contact'),
      top: t('accessibility.backToTop'),
      bottom: t('nav.contact'),
      help: t('keyboard.toggleHelp'),
    };
    return labels[action] || action;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/80 backdrop-blur-sm z-[100]"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          {/* Modal */}
          <motion.div
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: DURATION_FAST, ease: EASE_REVEAL }}
            className="fixed inset-x-0 bottom-8 z-[101] w-full max-w-md mx-auto px-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="keyboard-shortcuts-title"
          >
            <SurfaceCard as="div" lift={false} className="shadow-2xl p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="group icon-scope flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary transition-colors duration-200"
                    aria-hidden="true"
                  >
                    <AnimatedIcon icon={Keyboard} size={20} drawOnMount className="text-primary group-hover:text-primary-foreground transition-colors" />
                  </div>
                  <h2 id="keyboard-shortcuts-title" className="font-display text-xl font-semibold text-foreground group-hover:text-primary-text transition-colors">
                    {t('keyboard.title')}
                  </h2>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="icon-button icon-scope w-8 h-8"
                  aria-label={t('keyboard.close')}
                >
                  <AnimatedIcon icon={X} size={16} />
                </button>
              </div>

              <ul className="flex flex-col" role="list">
                {shortcuts.map((shortcut, index) => (
                  <motion.li
                    key={index}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: DURATION_FAST,
                      delay: prefersReducedMotion ? 0 : clampStagger(index, 0.025, 0.2),
                      ease: EASE_REVEAL,
                    }}
                    className="group"
                  >
                    {index > 0 && (
                      <HairlineRule immediate delay={clampStagger(index, 0.02, 0.16)} />
                    )}
                    <div className="flex items-center justify-between py-2.5 px-3 -mx-1 rounded-lg hover:bg-secondary/50 transition-colors duration-150">
                      <span className="text-sm text-muted-foreground group-hover:text-foreground transition-colors duration-150">
                        {getActionLabel(shortcut.action)}
                      </span>
                      <div className="flex items-center gap-1">
                        {shortcut.keys.map((key, keyIndex) => (
                          <span key={keyIndex} className="inline-flex items-center">
                            <kbd className="kbd-cap inline-block px-2 py-1 text-xs font-mono font-medium bg-secondary text-secondary-foreground rounded border border-border shadow-sm group-hover:bg-primary group-hover:text-primary-foreground group-hover:border-primary">
                              {key}
                            </kbd>
                            {keyIndex < shortcut.keys.length - 1 && (
                              <span className="mx-1 text-muted-foreground">+</span>
                            )}
                          </span>
                        ))}
                      </div>
                    </div>
                  </motion.li>
                ))}
              </ul>

              <p className="mt-5 text-xs text-muted-foreground text-center">
                {t('keyboard.pressEsc')}
              </p>
            </SurfaceCard>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

export function KeyboardShortcutsTrigger() {
  const { toggle } = useKeyboardShortcuts();
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={toggle}
      className="group icon-scope pill btn-lift inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary/50 hover:bg-primary text-muted-foreground hover:text-primary-foreground text-sm"
      aria-label={t('keyboard.title')}
    >
      <AnimatedIcon icon={Keyboard} size={14} />
      <kbd className="kbd-cap text-xs font-mono">
        ?
      </kbd>
    </button>
  );
}
