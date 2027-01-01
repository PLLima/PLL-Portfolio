import { useRef } from 'react';
import { Briefcase, MapPin } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, useScroll, useReducedMotion } from 'framer-motion';
import { AnimatedSection, MaskedReveal } from '@/components/AnimatedSection';
import { AnimatedIcon } from '@/components/AnimatedIcon';
import { ExternalTextLink } from '@/components/ExternalTextLink';
import { TimelineItem } from '@/components/TimelineItem';
import { VolunteeringBlock } from '@/components/VolunteeringBlock';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { LanguageCode, PublicPortfolio } from '@/types/database';
import { compareNewestFirst, formatDateRange } from '@/utils/date';
import { formatTextWithEmphasis } from '@/utils/formatText';
import { clampStagger } from '@/lib/motion';

export function ExperienceSection() {
  const { data: profile } = usePortfolioData();
  if (!profile) return null;
  return <ExperienceSectionContent profile={profile} />;
}

function ExperienceSectionContent({ profile }: { profile: PublicPortfolio }) {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language as LanguageCode;
  const timelineRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: timelineRef,
    offset: ['start 75%', 'end 70%'],
  });

  const jobs = profile.experiences
    .filter((exp) => exp.metadata.showOnWebsite)
    .sort((a, b) => compareNewestFirst(a.timeline, b.timeline));

  return (
    <section
      id="experience"
      className="section-padding relative"
      aria-labelledby="experience-heading"
      tabIndex={-1}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{ background: 'var(--gradient-section)' }}
        aria-hidden="true"
      />

      <div className="section-container relative z-10">
        <div className="text-center mb-12">
          <MaskedReveal>
            <h2 id="experience-heading" className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
              {t('experience.title')} <span className="text-gradient">{t('experience.titleHighlight')}</span>
            </h2>
          </MaskedReveal>
          <AnimatedSection delay={0.08}>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('experience.subtitle')}
            </p>
          </AnimatedSection>
        </div>

        <div className="max-w-3xl mx-auto">
          {/* Timeline: static hairline track + scroll-drawn Mexican Red spine */}
          <div ref={timelineRef} className="relative">
            <div
              className="absolute left-0 md:left-1/2 top-0 bottom-0 w-px bg-border md:-translate-x-1/2"
              aria-hidden="true"
            />
            <motion.div
              className="pointer-events-none absolute left-0 md:left-1/2 top-0 bottom-0 w-[2px] bg-primary origin-top md:-translate-x-1/2"
              style={{ scaleY: prefersReducedMotion ? 1 : scrollYProgress }}
              aria-hidden="true"
            />

            <div role="list" aria-label={t('accessibility.experienceTimeline')}>
              {jobs.map((exp, index) => (
                <TimelineItem
                  key={exp._id}
                  position={index}
                  delay={clampStagger(index, 0.08, 0.32)}
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <div className="flex items-center gap-2">
                      <AnimatedIcon icon={Briefcase} size={16} staggerIndex={index * 2} className="text-primary-text" />
                      <time className="text-sm font-medium text-primary-text">
                        {formatDateRange({
                          startDate: exp.timeline.startDate,
                          endDate: exp.timeline.endDate,
                          lang: currentLang,
                        })}
                      </time>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-muted-foreground text-right">
                      <AnimatedIcon icon={MapPin} size={12} staggerIndex={index * 2 + 1} className="flex-shrink-0" />
                      <span>{exp.location[currentLang]}</span>
                    </div>
                  </div>

                  <h3 className="font-display text-lg font-semibold text-foreground mb-1 group-hover:text-primary-text transition-colors">
                    {exp.title[currentLang]}
                  </h3>
                  {exp.companyUrl ? (
                    <p className="mb-4">
                      <ExternalTextLink
                        href={exp.companyUrl}
                        label={exp.company[currentLang]}
                        arrowSize={14}
                        className="text-muted-foreground font-medium hover:text-primary-text transition-colors"
                      />
                    </p>
                  ) : (
                    <p className="text-muted-foreground font-medium mb-4">
                      {exp.company[currentLang]}
                    </p>
                  )}

                  <ul className="space-y-2" role="list">
                    {exp.detailedDescription[currentLang]?.map((item, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                        <span className="text-primary" aria-hidden="true">•</span>
                        <span>{formatTextWithEmphasis(item)}</span>
                      </li>
                    ))}
                  </ul>
                </TimelineItem>
              ))}
            </div>

            <VolunteeringBlock entries={profile.volunteering} cardsBefore={jobs.length} />
          </div>
        </div>
      </div>
    </section>
  );
}
