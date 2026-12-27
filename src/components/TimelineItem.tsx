import type { ReactNode } from 'react';
import { AnimatedItem } from '@/components/AnimatedSection';
import { cn } from '@/lib/utils';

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

  return (
    <AnimatedItem className="mb-12 last:mb-0" delay={delay}>
      <article
        className={cn('relative flex flex-col md:flex-row gap-4 md:gap-8', isRight && 'md:flex-row-reverse')}
        role="listitem"
      >
        {/* Timeline dot - decorative */}
        <div className="absolute left-0 md:left-1/2 w-4 h-4 rounded-full bg-primary border-4 border-background -translate-x-1/2 mt-2" aria-hidden="true" />

        {/* Content */}
        <div className={cn('flex-1 ml-8 md:ml-0', isRight ? 'md:pl-12' : 'md:pr-12')}>
          <div
            className={cn(
              'group card-elevated transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:border-primary/20',
              cardClassName
            )}
          >
            {children}
          </div>
        </div>

        {/* Spacer for alternating layout */}
        <div className="hidden md:block flex-1" aria-hidden="true" />
      </article>
    </AnimatedItem>
  );
}
