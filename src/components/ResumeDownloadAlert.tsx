import { useEffect, useSyncExternalStore } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatedIcon } from '@/components/AnimatedIcon';
import {
  clearResumeError,
  getResumeErrorSnapshot,
  subscribeResumeError,
} from '@/config/assets';

export function ResumeDownloadAlert() {
  const { t } = useTranslation();
  const errorMessage = useSyncExternalStore(
    subscribeResumeError,
    getResumeErrorSnapshot,
    () => null
  );

  useEffect(() => {
    if (!errorMessage) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        clearResumeError();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [errorMessage]);

  if (!errorMessage) {
    return null;
  }

  return (
    <div
      role="alert"
      aria-atomic="true"
      className="fixed bottom-6 right-4 sm:right-6 z-[110] max-w-md rounded-xl border border-destructive/50 bg-card text-foreground shadow-2xl px-4 py-3 flex items-start gap-3 print:hidden"
    >
      <AnimatedIcon
        icon={AlertCircle}
        size={18}
        drawOnMount
        className="text-destructive shrink-0 mt-0.5"
      />
      <p className="text-sm font-medium leading-snug">{errorMessage}</p>
      <button
        type="button"
        onClick={clearResumeError}
        className="icon-scope ml-auto -mr-1 -mt-1 inline-flex items-center justify-center rounded-md p-1 text-muted-foreground hover:text-foreground transition-colors"
        aria-label={t('keyboard.close')}
      >
        <AnimatedIcon icon={X} size={16} />
      </button>
    </div>
  );
}
