import { GraduationCap, Globe, ArrowUpRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { motion, useReducedMotion } from 'framer-motion';
import { AnimatedSection, AnimatedItem, MaskedReveal } from '@/components/AnimatedSection';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { LanguageCode } from '@/types/database';
import { compareNewestFirst, formatEducationYear, resolveEducationDisplayDate } from '@/utils/date';
import { formatTextWithEmphasis } from '@/utils/formatText';
import { CountryFlag, getCountryFlagCode } from '@/components/CountryFlag';
import { DURATION_DRAW, EASE_REVEAL, VIEWPORT_ONCE, clampStagger } from '@/lib/motion';

export function EducationSection() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language as LanguageCode;
  const { data: profile } = usePortfolioData();
  const prefersReducedMotion = useReducedMotion();

  if (!profile) return null;

  const degrees = profile.education
    .filter((edu) => edu.metadata.showOnWebsite)
    .sort((a, b) => compareNewestFirst(a.timeline, b.timeline));

  const statusTexts = {
    completed: t('education.completed'),
    expected: t('education.expected'),
  };

  return (
    <section
      id="education"
      className="section-padding bg-card"
      aria-labelledby="education-heading"
      tabIndex={-1}
    >
      <div className="section-container">
        <div className="text-center mb-12">
          <MaskedReveal>
            <h2 id="education-heading" className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
              {t('education.title')} <span className="text-gradient">{t('education.titleHighlight')}</span>
            </h2>
          </MaskedReveal>
          <AnimatedSection delay={0.08}>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              {t('education.subtitle')}
            </p>
          </AnimatedSection>
        </div>

        {/* International Double Degree Banner with drawn SVG bridge arc */}
        <AnimatedSection delay={0.1} className="max-w-3xl mx-auto mb-12">
          <article className="group card-elevated card-hairline p-6 sm:p-8 border-l-4 border-l-primary hover:border-l-primary">
            <div className="flex flex-col sm:flex-row sm:items-start gap-4">
              <div
                className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:bg-primary transition-colors duration-200"
                aria-hidden="true"
              >
                <Globe size={24} className="text-primary group-hover:text-primary-foreground transition-colors" />
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                  <h3 className="font-display text-xl font-semibold text-foreground group-hover:text-primary-text transition-colors">
                    {t('education.doubleDegree')}
                  </h3>
                  <div className="inline-flex items-center gap-2" aria-hidden="true">
                    <CountryFlag code="br" className="w-5 h-[15px]" />
                    <svg className="w-12 h-4 overflow-visible" viewBox="0 0 48 16">
                      <motion.path
                        d="M 2 12 Q 24 -2 46 12"
                        fill="none"
                        stroke="hsl(var(--primary))"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        initial={prefersReducedMotion ? false : { pathLength: 0, opacity: 0.4 }}
                        whileInView={{ pathLength: 1, opacity: 1 }}
                        viewport={VIEWPORT_ONCE}
                        transition={{ duration: DURATION_DRAW, ease: EASE_REVEAL }}
                      />
                    </svg>
                    <CountryFlag code="fr" className="w-5 h-[15px]" />
                  </div>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  {t('education.doubleDegreeDesc', { returnObjects: false })
                    .split(/(\{centralesupelec\}|\{ufrgs\})/)
                    .map((part, index) => {
                      if (part === '{centralesupelec}') {
                        return (
                          <a
                            key={index}
                            href="https://www.centralesupelec.fr/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="link-underline text-primary-text font-medium inline-flex items-center gap-1"
                          >
                            <span>CentraleSupélec</span>
                            <ArrowUpRight size={12} aria-hidden="true" />
                          </a>
                        );
                      }
                      if (part === '{ufrgs}') {
                        return (
                          <a
                            key={index}
                            href="https://www.ufrgs.br/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="link-underline text-primary-text font-medium inline-flex items-center gap-1"
                          >
                            <span>UFRGS</span>
                            <ArrowUpRight size={12} aria-hidden="true" />
                          </a>
                        );
                      }
                      return <span key={index}>{part}</span>;
                    })}
                </p>
              </div>
            </div>
          </article>
        </AnimatedSection>

        {/* Responsive CSS Grid (no JS column resize remount flicker) */}
        <ul
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto items-start"
          role="list"
          aria-label={t('accessibility.educationSection')}
        >
          {degrees.map((edu, index) => {
            const isOngoing = Boolean(edu.metadata.ongoing);
            const dateToDisplay = resolveEducationDisplayDate(edu.timeline, isOngoing);

            return (
              <li key={edu._id} className="w-full h-full">
                <AnimatedItem delay={clampStagger(index, 0.08, 0.32)} className="h-full">
                  <article className="card-elevated card-hairline p-6 group h-full flex flex-col">
                    <div className="flex items-center justify-between mb-4">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors duration-200" aria-hidden="true">
                        <GraduationCap size={20} />
                      </div>
                      <CountryFlag
                        code={getCountryFlagCode(edu.country[currentLang])}
                        label={edu.country[currentLang]}
                        className="w-7 h-[21px]"
                      />
                    </div>

                    <h3 className="font-display text-lg font-semibold text-foreground mb-1 line-clamp-2 group-hover:text-primary-text transition-colors">
                      {edu.degree[currentLang]}
                    </h3>
                    {edu.institutionUrl ? (
                      <a
                        href={edu.institutionUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-muted-foreground hover:text-primary-text transition-colors inline"
                      >
                        {edu.institution[currentLang]}
                        <ArrowUpRight size={13} className="inline-block ml-1 align-middle shrink-0" aria-hidden="true" />
                        <span className="sr-only">({t('accessibility.externalLink')})</span>
                      </a>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {edu.institution[currentLang]}
                      </p>
                    )}

                    <time className="text-xs text-primary-text font-medium mt-3 block">
                      {formatEducationYear(dateToDisplay, isOngoing, currentLang, statusTexts)}
                    </time>

                    {edu.briefDescription?.[currentLang] && (
                      <div className="mt-4 text-sm text-muted-foreground whitespace-pre-line leading-relaxed">
                        {formatTextWithEmphasis(edu.briefDescription[currentLang])}
                      </div>
                    )}
                  </article>
                </AnimatedItem>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
