import { useId } from 'react';
import { Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

export type FlagCode = 'br' | 'fr' | 'us';

const COUNTRY_NAME_TO_FLAG: Record<string, FlagCode> = {
  france: 'fr',
  frança: 'fr',
  brazil: 'br',
  brasil: 'br',
  brésil: 'br',
  'united states': 'us',
  'estados unidos': 'us',
  'états-unis': 'us',
  usa: 'us',
};

export function getCountryFlagCode(countryName?: string): FlagCode | null {
  if (!countryName) return null;
  return COUNTRY_NAME_TO_FLAG[countryName.trim().toLowerCase()] ?? null;
}

interface CountryFlagProps {
  code: FlagCode | null;
  label?: string;
  className?: string;
}

/**
 * Renders crisp inline SVG country flags across all OS/browser combinations,
 * avoiding missing country flag glyphs in Windows Segoe UI Emoji (Chrome/Edge/Opera).
 */
export function CountryFlag({ code, label, className }: CountryFlagProps) {
  const uniqueId = useId();
  const a11yProps = label
    ? ({ role: 'img', 'aria-label': label } as const)
    : ({ 'aria-hidden': true } as const);

  if (!code) {
    return (
      <Globe
        className={cn('w-5 h-5 text-muted-foreground shrink-0', className)}
        {...a11yProps}
      />
    );
  }

  const baseClasses = cn(
    'inline-block rounded-[3px] overflow-hidden ring-1 ring-black/10 dark:ring-white/15 shrink-0 select-none',
    className ?? 'w-5 h-[15px]'
  );

  if (code === 'fr') {
    return (
      <svg viewBox="0 0 24 18" className={baseClasses} {...a11yProps}>
        {label && <title>{label}</title>}
        <rect width="8" height="18" x="0" fill="#002395" />
        <rect width="8" height="18" x="8" fill="#FFFFFF" />
        <rect width="8" height="18" x="16" fill="#ED2939" />
      </svg>
    );
  }

  if (code === 'br') {
    const clipId = `br-globe-${uniqueId.replace(/:/g, '')}`;
    return (
      <svg viewBox="0 0 24 18" className={baseClasses} {...a11yProps}>
        {label && <title>{label}</title>}
        <defs>
          <clipPath id={clipId}>
            <circle cx="12" cy="9" r="3.6" />
          </clipPath>
        </defs>
        <rect width="24" height="18" fill="#009C3B" />
        <polygon points="12,2.1 21.8,9 12,15.9 2.2,9" fill="#FFDF00" />
        <circle cx="12" cy="9" r="3.6" fill="#002776" />
        <path
          d="M 8 8.3 A 6.2 6.2 0 0 1 16 10.2"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="1.05"
          clipPath={`url(#${clipId})`}
        />
      </svg>
    );
  }

  // code === 'us'
  return (
    <svg viewBox="0 0 24 18" className={baseClasses} {...a11yProps}>
      {label && <title>{label}</title>}
      <rect width="24" height="18" fill="#FFFFFF" />
      <rect y="0" width="24" height="1.385" fill="#B22234" />
      <rect y="2.769" width="24" height="1.385" fill="#B22234" />
      <rect y="5.538" width="24" height="1.385" fill="#B22234" />
      <rect y="8.308" width="24" height="1.385" fill="#B22234" />
      <rect y="11.077" width="24" height="1.385" fill="#B22234" />
      <rect y="13.846" width="24" height="1.385" fill="#B22234" />
      <rect y="16.615" width="24" height="1.385" fill="#B22234" />
      <rect width="10.4" height="9.692" fill="#3C3B6E" />
      <g fill="#FFFFFF">
        <circle cx="1.7" cy="1.8" r="0.55" />
        <circle cx="4.0" cy="1.8" r="0.55" />
        <circle cx="6.3" cy="1.8" r="0.55" />
        <circle cx="8.6" cy="1.8" r="0.55" />
        <circle cx="2.85" cy="3.8" r="0.55" />
        <circle cx="5.15" cy="3.8" r="0.55" />
        <circle cx="7.45" cy="3.8" r="0.55" />
        <circle cx="1.7" cy="5.8" r="0.55" />
        <circle cx="4.0" cy="5.8" r="0.55" />
        <circle cx="6.3" cy="5.8" r="0.55" />
        <circle cx="8.6" cy="5.8" r="0.55" />
        <circle cx="2.85" cy="7.8" r="0.55" />
        <circle cx="5.15" cy="7.8" r="0.55" />
        <circle cx="7.45" cy="7.8" r="0.55" />
      </g>
    </svg>
  );
}
