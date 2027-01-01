import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { DURATION_DRAW, DURATION_REVEAL, DURATION_UI, EASE_REVEAL, VIEWPORT_ONCE } from '@/lib/motion';

interface AnimatedSectionProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function AnimatedSection({ children, className = '', delay = 0 }: AnimatedSectionProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{
        duration: DURATION_REVEAL,
        delay,
        ease: EASE_REVEAL,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface AnimatedItemProps extends AnimatedSectionProps {
  direction?: 'up' | 'left' | 'right';
  distance?: number;
}

export function AnimatedItem({
  children,
  className = '',
  delay = 0,
  direction = 'up',
  distance = 18,
}: AnimatedItemProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const initialOffset =
    direction === 'left'
      ? { x: -distance, y: 0 }
      : direction === 'right'
        ? { x: distance, y: 0 }
        : { x: 0, y: distance };

  return (
    <motion.div
      initial={{ opacity: 0, ...initialOffset }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: DURATION_UI + 0.14,
        delay,
        ease: EASE_REVEAL,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface MaskedRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  immediate?: boolean;
}

/**
 * Editorial overflow-masked line reveal (Uncommon / Lusion style) that keeps
 * semantic text immediately in the DOM with zero character duplication.
 * Observes the non-transformed outer clip wrapper so tall wrapped multi-line
 * headings on mobile always trigger intersection reliably.
 */
export function MaskedReveal({
  children,
  className = '',
  delay = 0,
  immediate = false,
}: MaskedRevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const isInView = useInView(containerRef, { once: true, amount: 0.05 });

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const shouldReveal = immediate || isInView;

  return (
    <div ref={containerRef} className={`overflow-hidden ${className}`}>
      <motion.div
        initial={{ y: '105%', opacity: 0 }}
        animate={shouldReveal ? { y: '0%', opacity: 1 } : { y: '105%', opacity: 0 }}
        transition={{
          duration: DURATION_REVEAL,
          delay,
          ease: EASE_REVEAL,
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}

interface HairlineRuleProps {
  className?: string;
  delay?: number;
  origin?: 'left' | 'center';
  immediate?: boolean;
}

/**
 * 1px architectural hairline divider that draws smoothly along scaleX (Uncommon / Dropbox Brand).
 */
export function HairlineRule({
  className = '',
  delay = 0,
  origin = 'left',
  immediate = false,
}: HairlineRuleProps) {
  const prefersReducedMotion = useReducedMotion();
  const originClass = origin === 'center' ? 'origin-center' : 'origin-left';

  if (prefersReducedMotion) {
    return <div className={`h-px w-full bg-border ${className}`} aria-hidden="true" />;
  }

  const motionProps = immediate
    ? {
        initial: { scaleX: 0 },
        animate: { scaleX: 1 },
      }
    : {
        initial: { scaleX: 0 },
        whileInView: { scaleX: 1 },
        viewport: VIEWPORT_ONCE,
      };

  return (
    <motion.div
      {...motionProps}
      transition={{ duration: DURATION_DRAW, delay, ease: EASE_REVEAL }}
      className={`h-px w-full bg-border ${originClass} ${className}`}
      aria-hidden="true"
    />
  );
}
