import { ExternalLink, HeartHandshake, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatedSection } from '@/components/AnimatedSection';
import { TimelineItem } from '@/components/TimelineItem';
import type { PublicVolunteering } from '@/types/database';
import { compareNewestFirst, formatDateRange } from '@/utils/date';
import { formatTextWithEmphasis } from '@/utils/formatText';
import { resolveLocalizedText } from '@/utils/localizedText';

interface VolunteeringBlockProps {
  entries?: PublicVolunteering[];
  /** How many cards stand on the timeline before these, so that the sides go on changing. */
  cardsBefore?: number;
}

/** The end of the experience timeline, with smaller cards; nothing at all without a visible entry. */
export function VolunteeringBlock({ entries = [], cardsBefore = 0 }: VolunteeringBlockProps) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language;

  const visible = entries
    .filter(entry => entry.metadata?.showOnWebsite === true)
    .sort((a, b) => compareNewestFirst(a.timeline, b.timeline));

  if (visible.length === 0) return null;

  return (
    <div className="mt-12">
      {/* A stop on the line: its background covers the line behind it. */}
      <AnimatedSection className="relative mb-8 ml-8 md:ml-0 md:text-center">
        <h3
          id="volunteering-heading"
          className="badge-primary px-4 py-1.5 font-display text-base font-semibold ring-4 ring-background"
        >
          {t('experience.volunteering')}
        </h3>
      </AnimatedSection>

      <div role="list" aria-labelledby="volunteering-heading">
        {visible.map((entry, index) => {
          const role = resolveLocalizedText(entry.roleTitle, currentLang);
          const organization = resolveLocalizedText(entry.organization, currentLang);
          const location = resolveLocalizedText(entry.location, currentLang);
          const description = resolveLocalizedText(entry.briefDescription, currentLang);
          const dates = formatDateRange({
            startDate: entry.timeline?.startDate,
            endDate: entry.timeline?.endDate,
            lang: currentLang,
          });

          return (
            <TimelineItem
              key={entry._id}
              position={cardsBefore + index}
              delay={0.1 + index * 0.1}
              cardClassName="p-5"
            >
              <div className="flex items-start justify-between gap-4 mb-2">
                {dates && (
                  <div className="flex items-center gap-2">
                    <HeartHandshake size={16} className="text-primary-text" aria-hidden="true" />
                    <time className="text-sm font-medium text-primary-text">{dates}</time>
                  </div>
                )}
                {location && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground text-right">
                    <MapPin size={12} className="flex-shrink-0" aria-hidden="true" />
                    <span lang={location.lang}>{location.text}</span>
                  </div>
                )}
              </div>

              {role && (
                <h4
                  lang={role.lang}
                  className="font-display text-base font-semibold text-foreground mb-1 group-hover:text-primary-text transition-colors"
                >
                  {role.text}
                </h4>
              )}
              {organization && (
                <p className="text-sm font-medium text-muted-foreground">
                  {entry.organizationUrl ? (
                    <a
                      href={entry.organizationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-primary-text transition-colors"
                    >
                      <span lang={organization.lang}>{organization.text}</span>
                      <ExternalLink size={12} className="inline-block ml-1 align-middle shrink-0" aria-hidden="true" />
                      <span className="sr-only"> ({t('accessibility.externalLink')})</span>
                    </a>
                  ) : (
                    <span lang={organization.lang}>{organization.text}</span>
                  )}
                </p>
              )}
              {description && (
                <p lang={description.lang} className="mt-3 text-sm text-muted-foreground whitespace-pre-line">
                  {formatTextWithEmphasis(description.text)}
                </p>
              )}
            </TimelineItem>
          );
        })}
      </div>
    </div>
  );
}
