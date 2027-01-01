type NavigationListener = (targetSectionId: string) => void;

const navigationListeners = new Set<NavigationListener>();

export function prefersReducedMotionScroll(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function subscribeProgrammaticNavigation(listener: NavigationListener): () => void {
  navigationListeners.add(listener);
  return () => {
    navigationListeners.delete(listener);
  };
}

function notifyProgrammaticNavigation(targetSectionId: string): void {
  navigationListeners.forEach((listener) => listener(targetSectionId));
}

/**
 * Scrolls to a page section cleanly, honors `prefers-reduced-motion`, and locks
 * the header active-section indicator so it glides straight to the destination.
 */
export function scrollToSection(
  sectionId: string,
  options: { focus?: boolean } = {}
): boolean {
  if (typeof document === 'undefined') {
    return false;
  }

  const element = document.getElementById(sectionId);
  if (!element) {
    return false;
  }

  notifyProgrammaticNavigation(sectionId);
  element.scrollIntoView({ behavior: prefersReducedMotionScroll() ? 'auto' : 'smooth' });

  if (options.focus !== false) {
    element.focus({ preventScroll: true });
  }

  return true;
}

/**
 * Scrolls to the top of the document, honoring `prefers-reduced-motion` and
 * clearing the header active-section indicator without intermediate bounces.
 */
export function scrollToTop(): void {
  if (typeof window === 'undefined') {
    return;
  }

  notifyProgrammaticNavigation('');
  window.scrollTo({ top: 0, behavior: prefersReducedMotionScroll() ? 'auto' : 'smooth' });
}
