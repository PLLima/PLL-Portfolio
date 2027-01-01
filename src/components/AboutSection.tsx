import { useTranslation } from 'react-i18next';
import { AnimatedSection, AnimatedItem, MaskedReveal, HairlineRule } from '@/components/AnimatedSection';
import { SurfaceCard } from '@/components/SurfaceCard';
import DynamicIcon from './DynamicIcon';
import { usePortfolioData } from '@/hooks/usePortfolioData';
import { LanguageCode } from '@/types/database';
import { formatTextWithEmphasis } from '@/utils/formatText';
import { clampStagger } from '@/lib/motion';

export function AboutSection() {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language as LanguageCode;
  const { data: profile } = usePortfolioData();

  if (!profile) return null;

  const languages = [...profile.languages].sort(
    (a, b) => a.metadata.displayOrder - b.metadata.displayOrder
  );

  const focusAreas = [...profile.focusAreas]
    .filter((area) => area.metadata.isActive)
    .sort((a, b) => a.metadata.displayOrder - b.metadata.displayOrder);

  return (
    <section
      id="about"
      className="section-padding relative"
      aria-labelledby="about-heading"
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
            <h2 id="about-heading" className="font-display text-3xl sm:text-4xl font-bold text-foreground mb-4">
              {t('about.title')} <span className="text-gradient">{t('about.titleHighlight')}</span>
            </h2>
          </MaskedReveal>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Sticky Editorial Biography (Uncommon / VS Code rhythm) */}
          <AnimatedSection delay={0.08} className="lg:sticky lg:top-28">
            <SurfaceCard className="group p-6 sm:p-8">
              <p className="text-foreground leading-relaxed whitespace-pre-line">
                {formatTextWithEmphasis(profile.i18n_strings.about[currentLang])}
              </p>

              {/* Languages */}
              <div className="mt-8 pt-6">
                <HairlineRule className="mb-6" delay={0.15} />
                <h3 className="font-display text-lg font-semibold text-foreground mb-4 group-hover:text-primary-text transition-colors">
                  {t('about.languages')}
                </h3>
                <ul className="flex flex-wrap gap-3" role="list">
                  {languages.map((lang) => (
                    <li
                      key={lang._id}
                      className="group/lang pill inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary text-secondary-foreground border border-transparent hover:bg-primary hover:text-primary-foreground"
                    >
                      <span className="font-medium">{lang.language[currentLang]}</span>
                      <span className="pill-sub text-xs text-muted-foreground group-hover/lang:text-primary-foreground/80">
                        ({lang.level[currentLang]})
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </SurfaceCard>
          </AnimatedSection>

          {/* Scalable Architectural Focus Areas Bento (universal Lucide stroke-draw) */}
          <div className="grid sm:grid-cols-2 gap-4" role="list" aria-label={t('accessibility.focusAreas')}>
            {focusAreas.map((area, index) => (
              <AnimatedItem
                key={area._id}
                delay={clampStagger(index, 0.08, 0.32)}
              >
                <SurfaceCard
                  className="icon-scope p-6 group h-full flex flex-col"
                  role="listitem"
                >
                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div className="focus-icon-tile" aria-hidden="true">
                      <DynamicIcon
                        name={area.icon}
                        animateStroke
                        staggerIndex={index}
                        size={22}
                        className="text-accent-foreground group-hover:text-primary-foreground group-focus-within:text-primary-foreground transition-colors duration-200"
                      />
                    </div>
                    <span
                      className="font-mono text-xs tracking-wider text-muted-foreground/70 group-hover:text-primary-text transition-colors"
                      aria-hidden="true"
                    >
                      {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-foreground mb-2 group-hover:text-primary-text transition-colors">
                    {area.title[currentLang]}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {formatTextWithEmphasis(area.description[currentLang])}
                  </p>
                </SurfaceCard>
              </AnimatedItem>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
