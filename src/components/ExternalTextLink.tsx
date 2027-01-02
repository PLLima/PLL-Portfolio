import { ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';

interface ExternalTextLinkProps {
  href: string;
  label: string;
  className?: string;
  arrowSize?: number;
  /** Optional `lang` attribute when the text falls back to another language. */
  textLang?: string;
}

/**
 * Shared inline external text link with a constant 1 px wrapping underline
 * (sole `background-size` animation exception) and a diagonally gliding arrow
 * glued to the final word with a Unicode word joiner outside the underline.
 */
export function ExternalTextLink({
  href,
  label,
  className,
  arrowSize = 13,
  textLang,
}: ExternalTextLinkProps) {
  const { t } = useTranslation();

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn('ext-link inline', className)}
    >
      <span lang={textLang} className="text-link-underline">
        {label.trim()}
      </span>
      <span aria-hidden="true">
        {'\u2060'}
        <ArrowUpRight
          size={arrowSize}
          className="ext-link-arrow inline-block align-[-0.1em] shrink-0"
        />
      </span>
      <span className="sr-only"> ({t('accessibility.externalLink')})</span>
    </a>
  );
}
