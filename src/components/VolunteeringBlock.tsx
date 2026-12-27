import { ExternalLink, HeartHandshake, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AnimatedSection, AnimatedItem } from '@/components/AnimatedSection';
import type { PublicVolunteering } from '@/types/database';
import { compareNewestFirst, formatDateRange } from '@/utils/date';
import { formatTextWithEmphasis } from '@/utils/formatText';
import { resolveLocalizedText } from '@/utils/localizedText';

interface VolunteeringBlockProps {
  entries?: PublicVolunteering[];
}

/** The smaller cards at the end of the experience section; nothing at all without a visible entry. */
export function VolunteeringBlock({ entries = [] }: VolunteeringBlockProps) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language;

  const visible = entries
    .filter(entry => entry.metadata?.showOnWebsite === true)
    .sort((a, b) => compareNewestFirst(a.timeline, b.timeline));

  if (visible.length === 0) return null;

  return (
    <div className="max-w-2xl mx-auto mt-16">
      <AnimatedSection className="text-center mb-6">
        <h3 id="volunteering-heading" className="font-display text-xl sm:text-2xl font-semibold text-foreground">
          {t('experience.volunteering')}
        </h3>
      </AnimatedSection>

      <ul className="flex flex-wrap justify-center gap-4" role="list" aria-labelledby="volunteering-heading">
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
            <li key={entry._id} className="w-full md:w-[calc(50%-0.5rem)]">
              <AnimatedItem className="h-full" delay={0.1 + index * 0.1}>
                <article className="group h-full card-elevated p-4 transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:border-primary/20">
                  <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 mb-2 text-xs">
                    {dates && (
                      <div className="flex items-center gap-1.5 font-medium text-primary dark:text-accent-foreground">
                        <HeartHandshake size={14} className="flex-shrink-0" aria-hidden="true" />
                        <span>{dates}</span>
                      </div>
                    )}
                    {location && (
                      <div className="flex items-center gap-1 text-muted-foreground">
                        <MapPin size={12} className="flex-shrink-0" aria-hidden="true" />
                        <span lang={location.lang}>{location.text}</span>
                      </div>
                    )}
                  </div>

                  {role && (
                    <h4
                      lang={role.lang}
                      className="font-display text-base font-semibold text-foreground mb-1 group-hover:text-primary dark:group-hover:text-accent-foreground transition-colors"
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
                          className="hover:text-primary dark:hover:text-accent-foreground transition-colors"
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
                    <p lang={description.lang} className="mt-2 text-sm text-muted-foreground whitespace-pre-line">
                      {formatTextWithEmphasis(description.text)}
                    </p>
                  )}
                </article>
              </AnimatedItem>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
