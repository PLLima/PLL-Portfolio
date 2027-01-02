import { useEffect, useRef } from 'react';
import type { HTMLAttributes, ReactNode } from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface SurfaceCardProps extends HTMLAttributes<HTMLElement> {
  as?: 'article' | 'div';
  accent?: 'none' | 'left';
  /** Set false for fixed dialogs/modals that want glow and hairline without vertical hover lift. */
  lift?: boolean;
  children: ReactNode;
}

/**
 * Shared card surface providing hover elevation, top red hairline sweep,
 * optional solid left accent bar, and a compositor-only radial glow that
 * follows the pointer via `transform: translate3d(...)` throttled to 1 rAF.
 */
export function SurfaceCard({
  as = 'article',
  accent = 'none',
  lift = true,
  className,
  children,
  onPointerEnter,
  onPointerMove,
  ...rest
}: SurfaceCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const glowRef = useRef<HTMLSpanElement>(null);
  const rafRef = useRef<number | null>(null);
  const latestCoordsRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  useEffect(() => {
    return () => {
      if (rafRef.current !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const scheduleGlowUpdate = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion || e.pointerType !== 'mouse' || !glowRef.current) {
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    latestCoordsRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };

    if (rafRef.current !== null) {
      return;
    }

    const applyTransform = () => {
      rafRef.current = null;
      if (glowRef.current) {
        const { x, y } = latestCoordsRef.current;
        glowRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
    };

    if (typeof requestAnimationFrame === 'function') {
      rafRef.current = requestAnimationFrame(applyTransform);
    } else {
      applyTransform();
    }
  };

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    onPointerEnter?.(e);
    scheduleGlowUpdate(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    onPointerMove?.(e);
    scheduleGlowUpdate(e);
  };

  const Component = as;

  return (
    <Component
      onPointerEnter={handlePointerEnter}
      onPointerMove={handlePointerMove}
      className={cn(
        'card-elevated card-hairline surface-card',
        !lift && 'surface-card-static',
        accent === 'left' && 'surface-card-accent-left border-l-4 border-l-primary',
        className
      )}
      {...rest}
    >
      <span ref={glowRef} className="surface-card-glow" aria-hidden="true" />
      {children}
    </Component>
  );
}
