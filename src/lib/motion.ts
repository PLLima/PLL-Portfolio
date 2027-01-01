export const EASE_REVEAL = [0.16, 1, 0.3, 1] as const;
export const EASE_UI = [0.4, 0, 0.1, 1] as const;
export const EASE_MICRO = [0.34, 1.56, 0.64, 1] as const;

export const DURATION_FAST = 0.22;
export const DURATION_UI = 0.32;
export const DURATION_REVEAL = 0.6;
export const DURATION_DRAW = 0.85;

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.18,
} as const;

export const SPRING_INDICATOR = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 34,
  mass: 0.8,
};

/**
 * Computes a bounded stagger delay in seconds so large collections
 * (e.g., 25+ skills or projects) settle briskly instead of dragging on.
 */
export function clampStagger(index: number, step = 0.04, cap = 0.36): number {
  if (index <= 0 || step <= 0 || cap <= 0) {
    return 0;
  }
  return Math.min(index * step, cap);
}
