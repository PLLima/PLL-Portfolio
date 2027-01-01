import { useEffect, useRef } from 'react';
import type { ComponentType } from 'react';
import type { LucideProps } from 'lucide-react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

const STROKE_RESET_MS = 820;
const TOUCH_STAGGER_STEP_MS = 55;
const TOUCH_STAGGER_BATCH = 8;

/**
 * Prepares any stroke-based Lucide SVG for proportional `stroke-dashoffset` animations
 * by measuring each geometry child's exact path length once upon render.
 */
export function stampSvgStrokeLengths(container: HTMLElement): void {
  const shapes = container.querySelectorAll(
    'svg path, svg circle, svg rect, svg line, svg polyline, svg polygon, svg ellipse'
  );

  shapes.forEach((shape, index) => {
    const geom = shape as SVGGeometryElement;
    if (typeof geom.getTotalLength !== 'function') {
      return;
    }

    try {
      const length = geom.getTotalLength();
      if (Number.isFinite(length) && length > 0) {
        geom.style.setProperty('--path-len', `${Math.ceil(length)}`);
        geom.style.setProperty('--path-idx', `${index}`);
        geom.setAttribute('data-stroke-ready', 'true');
      }
    } catch {
      // Ignore detached or non-measurable SVG nodes
    }
  });
}

function isTouchDevice(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(hover: none), (pointer: coarse)').matches
  );
}

export interface UseIconStrokeDrawOptions {
  /** Trigger one draw animation when the icon mounts (e.g., icon swap, dialog, alert). */
  drawOnMount?: boolean;
  /** Trigger one draw animation when scrolling into view on all pointer types (not just touch). */
  drawOnInView?: boolean;
  /** Optional explicit delay (ms) for scroll-in draw animations. */
  initialDelayMs?: number;
  /** Optional index used to stagger touch scroll-in animations so ~8 run together. */
  staggerIndex?: number;
  /** Re-scan DOM mutations (needed for lazily loaded DynamicIcon). */
  observeMutations?: boolean;
  /** Re-run measurement when this key changes (e.g., DynamicIcon name). */
  depKey?: string;
}

export function useIconStrokeDraw(
  wrapperRef: React.RefObject<HTMLSpanElement | null>,
  options: UseIconStrokeDrawOptions = {}
): void {
  const {
    drawOnMount = false,
    drawOnInView = false,
    initialDelayMs,
    staggerIndex = 0,
    observeMutations = false,
    depKey,
  } = options;
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const node = wrapperRef.current;
    if (!node) {
      return;
    }

    stampSvgStrokeLengths(node);

    let mutationObserver: MutationObserver | null = null;
    if (observeMutations && typeof MutationObserver !== 'undefined') {
      mutationObserver = new MutationObserver(() => {
        stampSvgStrokeLengths(node);
      });
      mutationObserver.observe(node, { childList: true, subtree: true });
    }

    if (prefersReducedMotion) {
      node.removeAttribute('data-icon-draw');
      return () => {
        mutationObserver?.disconnect();
      };
    }

    let frameHandle: number | null = null;
    let resetTimer: ReturnType<typeof setTimeout> | null = null;
    const hasRaf = typeof requestAnimationFrame === 'function';

    const cancelFrame = () => {
      if (frameHandle === null) return;
      if (hasRaf && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(frameHandle);
      } else {
        clearTimeout(frameHandle);
      }
      frameHandle = null;
    };

    const triggerDraw = (delayMs = 0) => {
      cancelFrame();
      if (resetTimer !== null) {
        clearTimeout(resetTimer);
        resetTimer = null;
      }

      node.removeAttribute('data-icon-draw');
      node.style.setProperty('--icon-delay', `${delayMs}ms`);

      const activate = () => {
        frameHandle = null;
        node.setAttribute('data-icon-draw', 'active');
        resetTimer = setTimeout(() => {
          resetTimer = null;
          node.removeAttribute('data-icon-draw');
        }, STROKE_RESET_MS + delayMs);
      };

      frameHandle = hasRaf
        ? requestAnimationFrame(activate)
        : (setTimeout(activate, 0) as unknown as number);
    };

    if (drawOnMount) {
      triggerDraw(0);
    }

    let intersectionObserver: IntersectionObserver | null = null;
    const scopeEl = node.closest('.icon-scope');
    const handleTouchTap = (event: Event) => {
      const pointerEvent = event as PointerEvent;
      if (pointerEvent.pointerType === 'touch') {
        triggerDraw(0);
      }
    };

    const shouldObserveInView = !drawOnMount && (drawOnInView || isTouchDevice());
    if (shouldObserveInView && typeof IntersectionObserver !== 'undefined') {
      const delayMs =
        initialDelayMs ?? (Math.max(0, staggerIndex) % TOUCH_STAGGER_BATCH) * TOUCH_STAGGER_STEP_MS;
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            triggerDraw(delayMs);
            intersectionObserver?.disconnect();
            intersectionObserver = null;
          }
        },
        { threshold: 0.2 }
      );
      intersectionObserver.observe(node);
    }

    scopeEl?.addEventListener('pointerdown', handleTouchTap, { passive: true });

    return () => {
      mutationObserver?.disconnect();
      intersectionObserver?.disconnect();
      scopeEl?.removeEventListener('pointerdown', handleTouchTap);
      cancelFrame();
      if (resetTimer !== null) {
        clearTimeout(resetTimer);
      }
    };
  }, [
    wrapperRef,
    drawOnMount,
    drawOnInView,
    initialDelayMs,
    staggerIndex,
    observeMutations,
    depKey,
    prefersReducedMotion,
  ]);
}

export interface AnimatedIconProps extends Omit<LucideProps, 'ref'> {
  icon: ComponentType<LucideProps>;
  /** Plays one stroke-draw animation on mount (for swaps, dialogs, or alerts). */
  drawOnMount?: boolean;
  /** Index for staggered touch scroll-in animations. */
  staggerIndex?: number;
  wrapperClassName?: string;
}

/**
 * Renders any Lucide icon with proportional stroke-draw animation:
 * - Mouse / keyboard: draws on hover or focus-visible of the owning `.icon-scope`.
 * - Touch: draws once when scrolling into view (staggered) and again on tap.
 * - Reduced motion: renders statically.
 */
export function AnimatedIcon({
  icon: Icon,
  drawOnMount = false,
  staggerIndex = 0,
  wrapperClassName,
  ...props
}: AnimatedIconProps) {
  const wrapperRef = useRef<HTMLSpanElement>(null);

  useIconStrokeDraw(wrapperRef, { drawOnMount, staggerIndex });

  return (
    <span
      ref={wrapperRef}
      className={cn('animated-icon inline-flex items-center justify-center shrink-0', wrapperClassName)}
      aria-hidden="true"
    >
      <Icon aria-hidden="true" {...props} />
    </span>
  );
}
