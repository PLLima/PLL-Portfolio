import { useRef } from 'react';
import { CountryFlag } from '@/components/CountryFlag';
import { useIconStrokeDraw } from '@/components/AnimatedIcon';
import { cn } from '@/lib/utils';

export interface CountryBridgeProps {
  className?: string;
  /** Optional delay (ms) before the initial scroll-in draw animation starts. */
  initialDelayMs?: number;
}

/**
 * Shared Brazil -> France flag bridge with a 28x14 curved arrow.
 * Draws once when scrolled into view (curve first, then arrowhead) and replays
 * on hover/focus (mouse/keyboard) or tap (touch) of the owning `.icon-scope`.
 */
export function CountryBridge({ className, initialDelayMs = 0 }: CountryBridgeProps) {
  const svgWrapperRef = useRef<HTMLSpanElement>(null);

  useIconStrokeDraw(svgWrapperRef, {
    drawOnInView: true,
    initialDelayMs,
  });

  return (
    <span className={cn('inline-flex items-center gap-2', className)} aria-hidden="true">
      <CountryFlag code="br" className="w-5 h-[15px]" />
      <span
        ref={svgWrapperRef}
        className="country-bridge-svg inline-flex items-center justify-center shrink-0"
      >
        <svg
          width="28"
          height="14"
          viewBox="0 0 28 14"
          fill="none"
          className="overflow-visible"
          aria-hidden="true"
        >
          <path
            className="country-bridge-curve"
            d="M 2 11 Q 13 0 25 9.5"
            stroke="hsl(var(--primary))"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            className="country-bridge-head"
            d="M 19.6 9.9 L 25 9.5 L 24.3 4.1"
            stroke="hsl(var(--primary))"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <CountryFlag code="fr" className="w-5 h-[15px]" />
    </span>
  );
}
