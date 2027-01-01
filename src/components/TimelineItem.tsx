import type { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AnimatedItem } from '@/components/AnimatedSection';
import { SurfaceCard } from '@/components/SurfaceCard';
import { cn } from '@/lib/utils';
import { DURATION_UI, EASE_REVEAL, VIEWPORT_ONCE } from '@/lib/motion';

interface TimelineItemProps {
  /** Its place on the line: the cards change sides from one to the next on wide screens. */
  position: number;
  delay?: number;
  /** For the padding of the card. */
  cardClassName?: string;
  children: ReactNode;
}

/** A card of the experience timeline with its dot; a direct child of an element with `role="list"`. */
export function TimelineItem({ position, delay, cardClassName = 'p-6', children }: TimelineItemProps) {
  const isRight = position % 2 === 0;
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatedItem
      className="mb-12 last:mb-0"
      delay={delay}
      direction={isRight ? 'right' : 'left'}
      distance={16}
    >
      <article
        className={cn('relative flex flex-col md:flex-row gap-4 md:gap-8', isRight && 'md:flex-row-reverse')}
        role="listitem"
      >
        {/* Progressive milestone dot + single-shot activation ring */}
        <div
          className="absolute left-0 md:left-1/2 -translate-x-1/2 mt-2 flex items-center justify-center"
          aria-hidden="true"
        >
          {!prefersReducedMotion && (
            <motion.span
              initial={{ scale: 0.7, opacity: 0.55 }}
              whileInView={{ scale: 2.1, opacity: 0 }}
              viewport={VIEWPORT_ONCE}
              transition={{ duration: 0.7, delay: delay ?? 0, ease: EASE_REVEAL }}
              className="pointer-events-none absolute w-4 h-4 rounded-full bg-primary/40"
            />
          )}
          <motion.span
            initial={prefersReducedMotion ? false : { scale: 0.6, opacity: 0.4 }}
            whileInView={{ scale: 1, opacity: 1 }}
            viewport={VIEWPORT_ONCE}
            transition={{ duration: DURATION_UI, delay: delay ?? 0, ease: EASE_REVEAL }}
            className="relative w-4 h-4 rounded-full bg-primary border-4 border-background"
          />
        </div>

        {/* Desktop horizontal hairline connector from spine to card */}
        <span
          className={cn(
            'pointer-events-none hidden md:block absolute top-4 h-px w-8 bg-border',
            isRight ? 'left-1/2 ml-2' : 'right-1/2 mr-2'
          )}
          aria-hidden="true"
        />

        {/* Content */}
        <div className={cn('flex-1 ml-8 md:ml-0', isRight ? 'md:pl-12' : 'md:pr-12')}>
          <SurfaceCard as="div" className={cn('group icon-scope', cardClassName)}>
            {children}
          </SurfaceCard>
        </div>

        {/* Spacer for alternating layout */}
        <div className="hidden md:block flex-1" aria-hidden="true" />
      </article>
    </AnimatedItem>
  );
}
